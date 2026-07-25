"""
Main pipeline for medical wayfinding agent.

Pipeline flow:
1. process.py - Update PatientProfile from conversation
2. retrieve.py - Query vector DBs based on PatientProfile
3. analyze.py - Analyze documents, get candidate diseases and inquiries
4. doctor.py - Generate response using inquiries
"""

from modules.schemas import PatientProfile
from modules.process import ProfileProcessor
from modules.retrieve import Retriever
from modules.analyze import Analyzer, DOMAIN_CONFIG
from modules.doctor import DoctorAgent
from src.embeddings_utils import create_embeddings, get_best_device
from langchain_core.documents import Document
from pydantic import BaseModel, Field
from typing import List, Dict, Any, NamedTuple, Optional
import sys
import io
import time

from experiments.schemas import TurnSnapshot, ConformalSnapshot

# Force UTF-8 output on Windows to avoid codec errors with LLM-generated text
if sys.platform == "win32":
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding="utf-8")

import warnings

# Suppress warnings
warnings.filterwarnings("ignore", category=DeprecationWarning)


class SessionState(BaseModel):
    """Session state for the medical wayfinding agent."""

    # Patient data
    patient_profile: PatientProfile = Field(default_factory=PatientProfile)

    # Retrieved documents
    db_a_documents: List[Document] = Field(default_factory=list)
    db_b_documents: List[Document] = Field(default_factory=list)

    # Analysis results
    candidate_diseases: List[str] = Field(default_factory=list)
    inquiries: List[str] = Field(default_factory=list)
    scored_diseases: List[Any] = Field(
        default_factory=list
    )  # List[ScoredDisease] from analyze.py

    # Conversation
    dialogue_history: List[Dict[str, str]] = Field(default_factory=list)
    turn: int = 0

    # Metrics
    uncertainty_history: List[float] = Field(default_factory=list)

    # DB-B stability tracking for convergence
    db_b_history: List[List[str]] = Field(default_factory=list)
    db_b_stable_turns: int = 0

    # Leader & gap stability tracking for DB-A-aware convergence
    leader_history: List[str] = Field(default_factory=list)
    leader_stable_turns: int = 0
    gap_history: List[float] = Field(default_factory=list)
    gap_stable_turns: int = 0

    # Token tracking for the doctor agent (the talking LLM)
    doctor_tokens_input: int = 0
    doctor_tokens_output: int = 0
    doctor_tokens_total: int = 0

    # Experiment logging (Table 2, Table 4)
    turn_snapshots: List[TurnSnapshot] = Field(default_factory=list)
    conformal_snapshots: List[ConformalSnapshot] = Field(default_factory=list)
    ground_truth_disease: Optional[str] = None


class Pipeline(NamedTuple):
    """Container for initialized pipeline components."""

    processor: ProfileProcessor
    retriever: Retriever
    analyzer: Analyzer
    doctor: DoctorAgent
    embeddings: Any
    confidence_input: str
    domain: Optional[str]
    apply_conformal_filter: bool = True


def format_banner(turn: int, width: int = 60) -> str:
    """Format a turn banner."""
    banner = f" TURN {turn} ".center(width, "-")
    return f"\n{banner}\n"


def format_section(title: str, content: str, width: int = 60) -> str:
    """Format a section header."""
    return f"[{title}] {content}"


def init_pipeline(
    confidence_input: str = "95%",
    domain: Optional[str] = None,
    apply_conformal_filter: bool = True,
    analyzer_config: Optional[Dict[str, Any]] = None,
) -> Pipeline:
    """Initialize all pipeline components with shared embeddings."""
    print("Initializing Medical Wayfinding Agent...")
    if domain:
        print(f"• Domain: {domain}")

    device = get_best_device()
    print(f"• Loading embeddings on {device.upper()}...", end="")
    embeddings = create_embeddings()
    print(" done.")

    print("• Initializing pipeline components...", end="")
    processor = ProfileProcessor()
    retriever = Retriever(embeddings=embeddings)
    analyzer_kwargs = {"retriever": retriever, "domain": domain, "embeddings": embeddings}
    if analyzer_config:
        analyzer_kwargs.update(analyzer_config)
    analyzer = Analyzer(**analyzer_kwargs)
    doctor = DoctorAgent(confidence_input=confidence_input, domain=domain)
    print(" done.")

    return Pipeline(
        processor=processor,
        retriever=retriever,
        analyzer=analyzer,
        doctor=doctor,
        embeddings=embeddings,
        confidence_input=confidence_input,
        domain=domain,
        apply_conformal_filter=apply_conformal_filter,
    )


def process_turn(
    state: SessionState,
    user_input: str,
    pipeline: Pipeline,
    verbose: bool = True,
) -> Dict[str, Any]:
    """
    Process a single turn of the conversation.

    Args:
        state: Current session state (mutated in place).
        user_input: The patient's message for this turn.
        pipeline: Initialized pipeline components.
        verbose: Whether to print progress to stdout.

    Returns:
        Dict with keys: 'response' (str), 'mode' (str),
        and 'analysis_result' (AnalysisResult or None).
    """
    state.turn += 1
    state.dialogue_history.append({"role": "Patient", "content": user_input})

    if verbose:
        print(format_banner(state.turn))

    try:
        turn_start_time = time.time()

        # ── 1. PROCESS: Update PatientProfile ─────────────────────────────
        if verbose:
            print(format_section("Process", "Updating patient profile..."))
        state.patient_profile, contradictions_resolved = pipeline.processor.process_conversation(
            state.dialogue_history, state.patient_profile
        )
        if verbose:
            print(
                f"  • Symptoms: {len(state.patient_profile.confirmed_propositional_symptoms)} confirmed"
            )
            if state.patient_profile.confirmed_propositional_symptoms:
                print(
                    f"    Propositional: {', '.join(state.patient_profile.confirmed_propositional_symptoms)}"
                )
            if state.patient_profile.denied_propositional_symptoms:
                print(
                    f"    Denied: {', '.join(state.patient_profile.denied_propositional_symptoms)}"
                )
            print(
                f"  • Summary: {state.patient_profile.summary[:80]}..."
                if state.patient_profile.summary
                else "  • Summary: (none)"
            )

        # ── 2. RETRIEVE: Query vector databases ───────────────────────────
        if verbose:
            print(format_section("Retrieve", "Querying medical databases..."))
        state.db_a_documents = pipeline.retriever.retrieve_from_db_a(
            state.patient_profile, k=20, use_metadata_filter=True
        )
        db_b_stats = pipeline.retriever.retrieve_from_db_b_with_stats(
            state.patient_profile,
            k=10,
            q=pipeline.confidence_input,
            apply_conformal_filter=pipeline.apply_conformal_filter,
        )
        state.db_b_documents = db_b_stats["documents"]

        if verbose:
            print(f"  • DB-A (propositions): {len(state.db_a_documents)} documents")
            print(f"  • DB-B (summaries): {len(state.db_b_documents)} documents")

        # ── 3. ANALYZE: Process documents ─────────────────────────────────
        if verbose:
            print(format_section("Analyze", "Identifying candidate diseases..."))
        analysis_result = pipeline.analyzer.analyze(
            state.db_a_documents, state.db_b_documents, state.patient_profile
        )

        # Update state with analysis results
        state.candidate_diseases = [
            d.name
            for d in pipeline.analyzer.get_top_diseases(analysis_result, max_diseases=10)
        ]
        state.patient_profile.candidate_diseases = state.candidate_diseases
        state.inquiries = pipeline.analyzer.get_top_inquiries(
            analysis_result
        )

        # Store scored diseases for doctor agent
        state.scored_diseases = pipeline.analyzer.get_top_diseases(
            analysis_result, max_diseases=5
        )

        if verbose:
            print(f"  • Candidate diseases: {len(state.candidate_diseases)}")
            if state.scored_diseases:
                print(f"  • Top candidates with scores:")
                display_limit = min(10, len(state.scored_diseases))
                for i, disease in enumerate(state.scored_diseases[:display_limit]):
                    print(
                        f"    {i + 1}. {disease.name}: {disease.score:.3f} ({disease.evidence_summary})"
                    )
            print(f"  • Questions prepared: {len(state.inquiries)}")

        # ── 4. DOCTOR: Generate response ──────────────────────────────────
        if verbose:
            print(format_section("Doctor", "Generating response..."))

        # Determine response mode using DB-B-aware stability thresholds
        uncertainty = analysis_result.uncertainty
        current_db_b = sorted(
            {
                doc.metadata.get("focus_area")
                for doc in state.db_b_documents
                if doc.metadata.get("focus_area")
            }
        )

        if state.db_b_history and state.db_b_history[-1] == current_db_b:
            state.db_b_stable_turns += 1
        else:
            state.db_b_stable_turns = 0
        state.db_b_history.append(current_db_b)

        db_b_count = len(current_db_b)
        top_score = state.scored_diseases[0].score if state.scored_diseases else 0.0
        second_score = state.scored_diseases[1].score if len(state.scored_diseases) > 1 else 0.0
        score_gap = top_score - second_score

        total_evidence = (
            len(state.patient_profile.confirmed_propositional_symptoms)
            + len(state.patient_profile.denied_propositional_symptoms)
        )

        # Leader stability tracking (DB-A-aware convergence)
        current_leader = state.scored_diseases[0].name if state.scored_diseases else ""
        if state.leader_history and state.leader_history[-1] == current_leader and current_leader:
            state.leader_stable_turns += 1
        else:
            state.leader_stable_turns = 0
        state.leader_history.append(current_leader)

        # Gap stability tracking
        SIGNIFICANT_GAP = 0.15
        if score_gap >= SIGNIFICANT_GAP:
            if state.gap_history and state.gap_history[-1] >= SIGNIFICANT_GAP:
                state.gap_stable_turns += 1
            else:
                state.gap_stable_turns = 1
        else:
            state.gap_stable_turns = 0
        state.gap_history.append(score_gap)

        # ── Convergence logic ─────────────────────────────────────────────
        # 1. DIAGNOSIS: extremely conservative, requires DB-B validation
        if (
            db_b_count == 1
            and state.db_b_stable_turns >= 3
            and state.turn >= 4
            and uncertainty < 0.20
        ):
            mode = "diagnosis"

        # 2. STANDARD REFERRAL: DB-B backed
        elif db_b_count >= 1 and state.db_b_stable_turns >= 2 and state.turn >= 3:
            mode = "referral"

        # 3. FAST-TRACK: DB-B single candidate with strong score
        elif (
            db_b_count == 1
            and state.turn >= 3
            and top_score > 0.75
            and uncertainty < 0.35
        ):
            mode = "referral"

        # 4. DB-A STRONG LEAD: stable leader + stable gap + rich evidence
        elif (
            state.turn >= 4
            and state.leader_stable_turns >= 3
            and state.gap_stable_turns >= 3
            and top_score > 0.70
            and total_evidence >= 15
        ):
            mode = "referral"

        # 5. DB-A FAST-TRACK: overwhelming dominance without DB-B
        elif (
            state.turn >= 3
            and state.leader_stable_turns >= 2
            and score_gap > 0.20
            and top_score > 0.72
            and total_evidence >= 12
        ):
            mode = "referral"

        # 6. FALLBACK: low uncertainty after many turns
        elif (
            len(state.scored_diseases) >= 1
            and uncertainty < 0.15
            and state.turn >= 5
        ):
            mode = "referral"

        # 7. HARD BACKSTOP
        elif state.turn >= 6:
            mode = "referral"

        else:
            mode = "inquiry"

        # Generate doctor's response
        doctor_output = pipeline.doctor.generate_response(
            inquiries=state.inquiries,
            scored_diseases=state.scored_diseases,
            user_input=user_input,
            dialogue_history=state.dialogue_history,
            patient_profile=state.patient_profile,
            mode=mode,
            uncertainty=uncertainty,
            db_b_count=db_b_count,
        )
        response = doctor_output["response"]
        turn_input = doctor_output["tokens"]["input_tokens"]
        turn_output = doctor_output["tokens"]["output_tokens"]
        turn_total = doctor_output["tokens"]["total_tokens"]
        state.doctor_tokens_input += turn_input
        state.doctor_tokens_output += turn_output
        state.doctor_tokens_total += turn_total

        if verbose:
            if doctor_output.get("thinking"):
                print("\n  +-- Doctor's Thinking -----------------------------------+")
                for line in doctor_output["thinking"].splitlines():
                    print(f"  | {line[:54]:54} |")
                print("  +--------------------------------------------------------+")
            print(f"Doctor: {response}\n")
            print(
                f"  • Tokens (this turn): {turn_total:,} "
                f"(in: {turn_input:,}, out: {turn_output:,})"
            )
            print(
                f"  • Tokens (cumulative): {state.doctor_tokens_total:,} "
                f"(in: {state.doctor_tokens_input:,}, out: {state.doctor_tokens_output:,})"
            )

        # Add doctor's response to dialogue history
        state.dialogue_history.append({"role": "Doctor", "content": response, "thinking": doctor_output.get("thinking", "")})

        # ── 5. METRICS: Track progress ────────────────────────────────────
        if state.candidate_diseases:
            state.uncertainty_history.append(analysis_result.uncertainty)

            if verbose:
                print(
                    format_section(
                        "Metrics",
                        f"Uncertainty: {analysis_result.uncertainty:.2f} | "
                        f"Candidates: {len(state.candidate_diseases)} | "
                        f"Turn: {state.turn}",
                    )
                )

        # ── 6. EXPERIMENT LOGGING: Per-turn snapshots ─────────────────────
        db_b_disease_names = sorted(
            {
                doc.metadata.get("focus_area")
                for doc in state.db_b_documents
                if doc.metadata.get("focus_area")
            }
        )

        top_diseases_snapshot = [
            {"name": d.name, "score": d.score}
            for d in state.scored_diseases[:10]
        ]

        # Retrieval precision: how many retrieved docs match ground truth
        gt = (state.ground_truth_disease or "").lower().strip()
        db_a_gt_count = sum(
            1 for doc in state.db_a_documents
            if doc.metadata.get("focus_area", "").lower().strip() == gt
        )
        db_b_gt_count = sum(
            1 for doc in state.db_b_documents
            if doc.metadata.get("focus_area", "").lower().strip() == gt
        )

        turn_duration = time.time() - turn_start_time

        turn_snapshot = TurnSnapshot(
            turn=state.turn,
            top_diseases=top_diseases_snapshot,
            uncertainty=uncertainty,
            candidate_disease_count=len(state.candidate_diseases),
            mode=mode,
            db_b_count=len(db_b_disease_names),
            db_b_diseases=db_b_disease_names,
            db_a_count=len(state.db_a_documents),
            confirmed_symptoms=list(state.patient_profile.confirmed_propositional_symptoms),
            denied_symptoms=list(state.patient_profile.denied_propositional_symptoms),
            doctor_tokens_input=turn_input,
            doctor_tokens_output=turn_output,
            doctor_tokens_total=turn_total,
            inquiries=list(state.inquiries),
            analysis_reasoning=analysis_result.reasoning if analysis_result else "",
            doctor_thinking=doctor_output.get("thinking", ""),
            turn_duration_seconds=round(turn_duration, 2),
            contradictions_resolved=contradictions_resolved,
            db_a_ground_truth_count=db_a_gt_count,
            db_b_ground_truth_count=db_b_gt_count,
        )
        state.turn_snapshots.append(turn_snapshot)

        # Conformal snapshot for Table 2
        conformal_snapshot = ConformalSnapshot(
            turn=state.turn,
            alpha=db_b_stats.get("alpha", 0.05),
            nominal_coverage=(1 - db_b_stats.get("alpha", 0.05)) * 100,
            q_hat=db_b_stats.get("q_float", 0.0),
            db_b_raw_count=db_b_stats.get("raw_count", 0),
            db_b_filtered_count=db_b_stats.get("filtered_count", 0),
            db_b_diseases=db_b_disease_names,
            ground_truth_in_set=(
                state.ground_truth_disease is not None
                and state.ground_truth_disease in db_b_disease_names
            ),
            empty_set=(db_b_stats.get("filtered_count", 0) == 0),
        )
        state.conformal_snapshots.append(conformal_snapshot)

        if verbose:
            print("─" * 60 + "\n")

        return {
            "response": response,
            "thinking": doctor_output.get("thinking", ""),
            "mode": mode,
            "analysis_result": analysis_result,
            "turn_snapshot": turn_snapshot,
            "conformal_snapshot": conformal_snapshot,
        }

    except Exception as e:
        if verbose:
            print(f"\nError in pipeline: {e}")
            print("Doctor: I apologize, I'm having trouble processing that right now.")
            print("Could you try rephrasing your question?\n")
        return {
            "response": "I apologize, I'm having trouble processing that right now. Could you try rephrasing your question?",
            "mode": "error",
            "analysis_result": None,
        }


def _select_domain_interactive() -> Optional[str]:
    """Present domain selection menu and return chosen domain key."""
    print("\n" + "─" * 60)
    print(" Select a medical specialty domain ".center(60, "─"))
    print("─" * 60)
    domains = list(DOMAIN_CONFIG.keys())
    for i, key in enumerate(domains, 1):
        print(f"  {i}. {DOMAIN_CONFIG[key]['display_name']}")
    print(f"  {len(domains) + 1}. General (no specific domain)")
    print("─" * 60)
    while True:
        choice = input("Enter choice (1-{}): ".format(len(domains) + 1)).strip()
        if choice.lower() == "exit":
            return None
        try:
            idx = int(choice)
            if 1 <= idx <= len(domains):
                return domains[idx - 1]
            elif idx == len(domains) + 1:
                return None
        except ValueError:
            pass
        print("Invalid choice. Please enter a number.")


def main():
    """Main pipeline execution (interactive CLI)."""
    domain = _select_domain_interactive()
    if domain is None and input("Use general mode? (y/n): ").strip().lower() != "y":
        print("Goodbye!")
        return

    pipeline = init_pipeline(confidence_input="95%", domain=domain)
    print("\nSystem ready. Type 'exit' to quit.\n")
    print(f"Using conformal prediction accuracy: {pipeline.confidence_input}")
    if pipeline.domain:
        print(f"Domain: {DOMAIN_CONFIG[pipeline.domain]['display_name']}\n")
    else:
        print("Domain: General (auto-detect from symptoms)\n")

    state = SessionState()

    while True:
        # Get user input
        user_input = input("Patient: ").strip()

        if user_input.lower() == "exit":
            print("\nGoodbye!")
            break

        process_turn(state, user_input, pipeline, verbose=True)


if __name__ == "__main__":
    main()
