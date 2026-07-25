"""
Automated end-to-end conversation test for the medical wayfinding pipeline.

This is NOT a traditional unit test. It uses an LLM to simulate a patient
and drives the main pipeline programmatically to observe system behavior.

Usage:
    python test_main.py
    python test_main.py --disease Glaucoma --domain ophthalmology --persona accurate --max-turns 6
    python test_main.py --disease "Heart Attack" --domain cardiology --persona accurate --max-turns 6
    python test_main.py --disease "Breast Cancer" --domain oncology --persona accurate --max-turns 6
    python test_main.py --disease Diabetes --domain endocrinology --persona accurate --max-turns 6
    python test_main.py --disease "Kidney Disease" --domain nephrology --persona accurate --max-turns 6
"""

import argparse
import sys
from typing import List, Dict, Any, Optional

from main import init_pipeline, process_turn, SessionState
from modules.analyze import DOMAIN_CONFIG
from src.llm_factory import get_llm

from experiments.schemas import SessionResult, TurnSnapshot, ConformalSnapshot
from experiments.metrics import hit_at_k, rank_of_truth, mean_reciprocal_rank
from experiments.logger import make_session_id, save_session
from experiments.llm_baseline import LLMBaselineAgent


class DiseaseResearcher:
    """Fetches disease characteristics from local vector DBs (no external internet)."""

    @staticmethod
    def _get_collection(persist_dir: str, collection_name: str, embeddings):
        from langchain_chroma import Chroma
        return Chroma(
            persist_directory=persist_dir,
            embedding_function=embeddings,
            collection_name=collection_name,
        )

    @staticmethod
    def _categorize_proposition(text: str) -> str:
        """Classify a proposition into a category for the patient prompt."""
        lower = text.lower()

        # Negative statements — things the patient should actively deny
        neg_patterns = [
            "no symptoms", "no pain", "no vision", "no loss",
            "does not cause", "do not experience", "not associated",
            "without ", "never ", "absence of",
        ]
        for pat in neg_patterns:
            if pat in lower:
                return "negative"

        # Risk factors / demographics — background info to mention when relevant
        risk_patterns = [
            "risk", "family history", "age ", "aged", "older", "elderly",
            "african-american", "hispanic", "latino", "caucasian", "asian",
            "smoker", "smoking", "diabetic", "diabetes", "obese", "obesity",
            "genetic", "hereditary", "sex", "gender", "male", "female",
            "pregnant", "alcohol", "drug use", "occupational", "exposure",
        ]
        for pat in risk_patterns:
            if pat in lower:
                return "risk_factor"

        # Doctor findings / diagnostics / pathophysiology — things a patient
        # typically does NOT know unless told by a doctor
        finding_patterns = [
            "exam", "test", "doctor found", "physician", "diagnosed via",
            "detected through", "pressure", "tonometry", "pachymetry",
            "nerve damage", "optic nerve", "intraocular", "fluid pressure",
            "biopsy", "scan", "imaging", "blood test", "x-ray", "mri",
            "ct scan", "ultrasound", "eeg", "ecg", "ekg",
            "trabecular", "meshwork", "pathology", "histology",
            "tumor marker", "antibody", "culture", "gram stain",
        ]
        for pat in finding_patterns:
            if pat in lower:
                return "doctor_finding"

        return "symptom"

    @classmethod
    def fetch_summary(cls, disease_name: str, embeddings=None) -> str:
        """Fetch disease summary and ALL propositions from local vector DBs."""
        from src.embeddings_utils import create_embeddings

        embeddings = embeddings or create_embeddings()
        try:
            summaries_db = cls._get_collection(
                "data/vector_db/summaries_index", "summaries", embeddings
            )
            summary_docs = summaries_db.get(
                where={"focus_area": disease_name},
                limit=5,
            )
            summary_texts = []
            if summary_docs and summary_docs.get("documents"):
                summary_texts = [d for d in summary_docs["documents"] if d]

            propositions_db = cls._get_collection(
                "data/vector_db/propositions_index", "propositions", embeddings
            )
            prop_docs = propositions_db.get(
                where={"focus_area": disease_name},
                limit=50,
            )

            symptoms = set()
            symptom_props = []
            risk_props = []
            finding_props = []
            negative_props = []

            if prop_docs and prop_docs.get("documents"):
                metadatas = prop_docs.get("metadatas") or []
                for meta, doc in zip(metadatas, prop_docs["documents"]):
                    if not doc:
                        continue
                    cat = cls._categorize_proposition(doc)
                    if cat == "symptom":
                        symptom_props.append(doc)
                    elif cat == "risk_factor":
                        risk_props.append(doc)
                    elif cat == "doctor_finding":
                        finding_props.append(doc)
                    elif cat == "negative":
                        negative_props.append(doc)

                    if isinstance(meta, dict):
                        ks = meta.get("key_symptom")
                        if ks and cat == "symptom":
                            symptoms.add(ks)

            lines = [f"Disease: {disease_name}"]
            if summary_texts:
                lines.append("\nSummary:")
                lines.extend(f"- {s}" for s in summary_texts)
            else:
                lines.append("\nSummary: (not found in local DB)")

            if symptom_props:
                lines.append(
                    f"\nSYMPTOMS YOU EXPERIENCE ({len(symptom_props)}):"
                )
                lines.extend(f"  • {p}" for p in symptom_props)

            if risk_props:
                lines.append(
                    f"\nYOUR BACKGROUND / RISK FACTORS ({len(risk_props)}):"
                )
                lines.extend(f"  • {p}" for p in risk_props)

            if negative_props:
                lines.append(
                    f"\nTHINGS YOU DO NOT EXPERIENCE ({len(negative_props)}):"
                )
                lines.extend(f"  • {p}" for p in negative_props)

            if finding_props:
                lines.append(
                    f"\nDOCTOR FINDINGS (you may not know these unless a doctor told you) ({len(finding_props)}):"
                )
                lines.extend(f"  • {p}" for p in finding_props)

            return "\n".join(lines)
        except Exception as e:
            return f"Error researching {disease_name} from local DB: {e}"


class PatientAgent:
    """
    LLM-based simulated patient.
    Personas can be swapped to test different interaction styles.
    """

    PERSONAS = {
        "accurate": (
            "You are a simulated patient talking to a medical AI doctor.\n"
            "You have been diagnosed with {disease}.\n\n"
            "Here is accurate medical information about your condition:\n"
            "{disease_info}\n\n"
            "CRITICAL INSTRUCTIONS FOR ACCURATE DIAGNOSTIC TESTING:\n"
            "1. You MUST report the symptoms listed under 'SYMPTOMS YOU EXPERIENCE' when they are relevant to the doctor's question.\n"
            "2. Use language as CLOSE AS POSSIBLE to the clinical propositions above. Do NOT paraphrase into your own words.\n"
            "   Example: if the proposition says 'gradual loss of peripheral vision', say 'I have gradual loss of peripheral vision' or 'my peripheral vision is gradually getting worse'.\n"
            "   BAD example: do NOT say 'things off to the side are getting harder to see' — that is too vague and may match the wrong disease.\n"
            "3. If the doctor asks about symptoms under 'THINGS YOU DO NOT EXPERIENCE', explicitly deny them.\n"
            "4. If the doctor asks about family history, age, ethnicity, or background, refer to the 'YOUR BACKGROUND / RISK FACTORS' section. Be specific.\n"
            "5. Give descriptive, natural replies of 2-5 sentences. Do not be terse.\n"
            "6. When asked about symptoms, describe them concretely: when they started, how they feel, and how they affect your daily life.\n"
            "7. If the doctor asks multiple questions, answer EACH part clearly. Number your answers (1, 2, 3...) to match the doctor's questions.\n"
            "8. Do not mention that you are an AI or that this is a test.\n"
            "9. Do not volunteer your diagnosis unless directly asked."
        ),
        "confused": (
            "You are a simulated patient talking to a medical AI doctor.\n"
            "You have been diagnosed with {disease}, but you are confused and anxious.\n\n"
            "Here is accurate medical information about your condition:\n"
            "{disease_info}\n\n"
            "Instructions:\n"
            "- Sometimes mix up details or use vague descriptions (e.g., 'I think maybe...').\n"
            "- Ask clarifying questions occasionally.\n"
            "- Still base your answers loosely on the symptoms above.\n"
            "- Give conversational replies of 2-4 sentences; don't just say 'yes' or 'no'.\n"
            "- If the doctor asks multiple questions, answer EACH part clearly. Number your answers (1, 2, 3...) to match the doctor's questions.\n"
            "- When describing symptoms, include how long they've been happening and what they feel like."
        ),
        "minimal": (
            "You are a simulated patient talking to a medical AI doctor.\n"
            "You have been diagnosed with {disease}.\n\n"
            "Here is accurate medical information about your condition:\n"
            "{disease_info}\n\n"
            "Instructions:\n"
            "- Give very short answers, often just 'yes' or 'no'.\n"
            "- Only expand if the doctor explicitly asks you to.\n"
            "- If the doctor asks multiple questions, answer EACH part clearly. Number your answers (1, 2, 3...) to match the doctor's questions.\n"
            "- Do not mention that you are an AI or that this is a test."
        ),
        "verbose": (
            "You are a simulated patient talking to a medical AI doctor.\n"
            "You have been diagnosed with {disease}.\n\n"
            "Here is accurate medical information about your condition:\n"
            "{disease_info}\n\n"
            "Instructions:\n"
            "- Give thorough, detailed replies of 4-6 sentences. Be a talkative patient.\n"
            "- Describe symptoms vividly: onset, duration, severity, triggers, and impact on daily life.\n"
            "- If the doctor asks multiple things, address every point in their question. Number your answers (1, 2, 3...) to match the doctor's questions.\n"
            "- Mention both positive and negative findings relevant to the condition.\n"
            "- Do not mention that you are an AI or that this is a test.\n"
            "- Do not volunteer your diagnosis unless directly asked."
        ),
    }

    def __init__(
        self,
        disease_name: str,
        disease_context: str,
        persona: str = "accurate",
        model_name: str = "llama3",
        temperature: float = 0.4,
    ):
        if persona not in self.PERSONAS:
            raise ValueError(
                f"Unknown persona '{persona}'. Choose from: {list(self.PERSONAS.keys())}"
            )
        self.disease_name = disease_name
        self.disease_context = disease_context
        self.persona = persona
        self.llm = get_llm(model_name=model_name, temperature=temperature)
        self.base_prompt = self.PERSONAS[persona].format(
            disease=disease_name, disease_info=disease_context
        )

    def _render_history(self, dialogue_history: List[Dict[str, str]], last_n: int = 6) -> str:
        recent = (
            dialogue_history[-last_n:]
            if len(dialogue_history) > last_n
            else dialogue_history
        )
        lines = []
        for msg in recent:
            lines.append(f"{msg['role']}: {msg['content']}")
        return "\n".join(lines)

    def opening_statement(self) -> str:
        prompt = (
            f"{self.base_prompt}\n\n"
            "This is the very beginning of the conversation. "
            "Introduce yourself briefly and mention 2-3 of your MOST DISTINCTIVE symptoms "
            "from the 'SYMPTOMS YOU EXPERIENCE' list above. "
            "Prioritize symptoms that are specific to your condition rather than generic ones. "
            "Use the clinical propositions but describe as if you were a real patient. "
            "Add a little detail about when they started or how they feel. "
            "Do not list every symptom at once.\n\n"
            "Patient:"
        )
        return self.llm.invoke(prompt).content.strip()

    def respond(self, dialogue_history: List[Dict[str, str]], doctor_message: str) -> str:
        history_text = self._render_history(dialogue_history)
        # Micro-reminder instead of full disease dump — keeps prompts small
        reminder = (
            f"You are a patient with {self.disease_name}. "
            "Answer based on the conversation so far and what you have already said. "
            "If the doctor asks something you have not mentioned yet, answer naturally. "
            "Be specific and descriptive. If the doctor asked multiple questions, answer each one."
        )
        prompt = (
            f"{reminder}\n\n"
            f"[Conversation so far]\n{history_text}\n\n"
            f"Doctor: {doctor_message}\n\n"
            "Patient:"
        )
        return self.llm.invoke(prompt).content.strip()


class AutomatedTest:
    """Runs an automated patient-doctor conversation via the pipeline."""

    def __init__(
        self,
        disease_name: str,
        persona: str = "accurate",
        max_turns: int = 6,
        model_name: str = "llama3",
        domain: Optional[str] = None,
        apply_conformal_filter: bool = True,
        analyzer_config: Optional[Dict[str, Any]] = None,
        system_variant: str = "mrd_rag_cp",
        ground_truth_disease: Optional[str] = None,
        confidence_input: str = "95%",
        analyzer_variant: Optional[str] = None,
    ):
        self.disease_name = disease_name
        self.persona = persona
        self.max_turns = max_turns
        self.model_name = model_name
        self.system_variant = system_variant
        self.analyzer_variant = analyzer_variant
        self.ground_truth_disease = ground_truth_disease or disease_name

        print("Initializing pipeline...")
        if system_variant == "llm_only":
            self.pipeline = None
            self.llm_baseline = LLMBaselineAgent(
                model_name=model_name, domain=domain, max_turns=max_turns
            )
            # For LLM-only, we still need embeddings for disease research
            self.pipeline = init_pipeline(
                confidence_input=confidence_input,
                domain=domain,
                apply_conformal_filter=True,
            )
        else:
            self.pipeline = init_pipeline(
                confidence_input=confidence_input,
                domain=domain,
                apply_conformal_filter=apply_conformal_filter,
                analyzer_config=analyzer_config,
            )
            self.llm_baseline = None

        print(f"Researching {disease_name} from local DB...")
        self.disease_context = DiseaseResearcher.fetch_summary(
            disease_name, embeddings=self.pipeline.embeddings
        )
        print(f"Research summary:\n{self.disease_context[:300]}...\n")

        self.patient = PatientAgent(
            disease_name=disease_name,
            disease_context=self.disease_context,
            persona=persona,
            model_name=model_name,
        )
        self.state = SessionState()
        self.state.ground_truth_disease = self.ground_truth_disease

    def run(self) -> SessionResult:
        """Run the automated conversation and return a structured SessionResult."""
        print(f"\n{'=' * 60}")
        print(f" AUTOMATED TEST: {self.disease_name} ({self.persona} patient) ")
        print(f" System: {self.system_variant} ")
        print(f"{'=' * 60}\n")

        # Patient opens the conversation
        patient_message = self.patient.opening_statement()
        print(f"Patient: {patient_message}\n")

        final_mode = "inquiry"
        for turn in range(1, self.max_turns + 1):
            if self.system_variant == "llm_only":
                result = self._run_llm_only_turn(patient_message)
            else:
                result = process_turn(
                    self.state, patient_message, self.pipeline, verbose=True
                )

            if result["mode"] == "error":
                print("Pipeline error. Aborting test.")
                break

            final_mode = result["mode"]
            doctor_message = result["response"]

            if final_mode in ("diagnosis", "referral"):
                print(f"\n{'=' * 60}")
                print(f" CONVERGED: {final_mode.upper()} after {turn} turn(s)")
                print(f"{'=' * 60}")
                break

            # Patient replies to the doctor's inquiry
            patient_message = self.patient.respond(
                self.state.dialogue_history if self.system_variant != "llm_only" else self._get_llm_history(),
                doctor_message
            )
            print(f"Patient: {patient_message}\n")
        else:
            print(f"\n{'=' * 60}")
            print(f" DID NOT CONVERGE after {self.max_turns} turns")
            print(f"{'=' * 60}")

        return self._build_session_result(final_mode)

    def _run_llm_only_turn(self, patient_message: str) -> Dict[str, Any]:
        """Run one turn of the LLM-Only baseline."""
        self.state.turn += 1
        # Maintain a local dialogue history for LLM-only
        if not hasattr(self, '_llm_dialogue'):
            self._llm_dialogue = []
        self._llm_dialogue.append({"role": "Patient", "content": patient_message})

        baseline_result = self.llm_baseline.turn(self._llm_dialogue, turn_number=len(self._llm_dialogue))

        response = baseline_result["response"]
        mode = baseline_result["mode"]
        ranked = baseline_result.get("ranked_diseases", [])
        uncertainty = baseline_result.get("uncertainty", 1.0)

        self._llm_dialogue.append({"role": "Doctor", "content": response})

        # Build a TurnSnapshot-compatible structure
        top_diseases = [{"name": d, "score": 0.5} for d in ranked[:10]]
        turn_snapshot = TurnSnapshot(
            turn=len(self._llm_dialogue) // 2,
            top_diseases=top_diseases,
            uncertainty=uncertainty,
            candidate_disease_count=len(ranked),
            mode=mode,
            db_b_count=0,
            db_b_diseases=[],
            db_a_count=0,
            confirmed_symptoms=[],
            denied_symptoms=[],
            doctor_tokens_input=baseline_result["tokens"]["input_tokens"],
            doctor_tokens_output=baseline_result["tokens"]["output_tokens"],
            doctor_tokens_total=baseline_result["tokens"]["total_tokens"],
            inquiries=[],
            analysis_reasoning=baseline_result.get("reasoning", ""),
            doctor_thinking="",
            turn_duration_seconds=0.0,
            contradictions_resolved=0,
            db_a_ground_truth_count=0,
            db_b_ground_truth_count=0,
        )
        self.state.turn_snapshots.append(turn_snapshot)

        # Update cumulative token counts
        self.state.doctor_tokens_input += baseline_result["tokens"]["input_tokens"]
        self.state.doctor_tokens_output += baseline_result["tokens"]["output_tokens"]
        self.state.doctor_tokens_total += baseline_result["tokens"]["total_tokens"]

        # Build candidate diseases from ranked list for convergence check
        self.state.candidate_diseases = ranked[:10]
        self.state.scored_diseases = [
            type('obj', (object,), {'name': d, 'score': 0.5}) for d in ranked[:5]
        ]
        self.state.uncertainty_history.append(uncertainty)

        return {
            "response": response,
            "mode": mode,
            "analysis_result": None,
            "turn_snapshot": turn_snapshot,
            "conformal_snapshot": None,
        }

    def _get_llm_history(self) -> List[Dict[str, str]]:
        """Get dialogue history for LLM-only mode (for patient agent)."""
        return getattr(self, '_llm_dialogue', [])

    def _build_session_result(self, final_mode: str) -> SessionResult:
        """Build a SessionResult from the current state."""
        total_turns = self.state.turn

        # Determine final ranked diseases
        if self.system_variant == "llm_only":
            # Extract from the last turn snapshot
            if self.state.turn_snapshots:
                last = self.state.turn_snapshots[-1]
                ranked_diseases = [d["name"] for d in last.top_diseases]
            else:
                ranked_diseases = []
        else:
            ranked_diseases = [d.name for d in self.state.scored_diseases]

        top1 = hit_at_k(ranked_diseases, self.ground_truth_disease, k=1)
        top5 = hit_at_k(ranked_diseases, self.ground_truth_disease, k=5)
        mrr = mean_reciprocal_rank(ranked_diseases, self.ground_truth_disease)
        truth_rank = rank_of_truth(ranked_diseases, self.ground_truth_disease)

        converged = final_mode in ("diagnosis", "referral")

        # Determine alpha from pipeline
        alpha = None
        if self.pipeline and hasattr(self.pipeline, 'confidence_input'):
            # Parse "95%" -> 0.05
            conf = self.pipeline.confidence_input
            if isinstance(conf, str) and conf.endswith("%"):
                try:
                    alpha = round(1.0 - (float(conf[:-1]) / 100.0), 4)
                except ValueError:
                    pass

        session = SessionResult(
            session_id=make_session_id(
                disease=self.disease_name,
                persona=self.persona,
                system_variant=self.system_variant,
                domain=self.pipeline.domain if self.pipeline else None,
                alpha=alpha,
                analyzer_variant=self.analyzer_variant,
            ),
            disease=self.disease_name,
            domain=self.pipeline.domain if self.pipeline else None,
            persona=self.persona,
            system_variant=self.system_variant,
            alpha=alpha,
            analyzer_variant=self.analyzer_variant,
            final_mode=final_mode,
            total_turns=total_turns,
            converged=converged,
            top1_correct=top1,
            top5_correct=top5,
            mrr=mrr,
            final_rank_of_truth=truth_rank,
            turn_snapshots=list(self.state.turn_snapshots),
            conformal_snapshots=list(self.state.conformal_snapshots),
            cumulative_doctor_input_tokens=self.state.doctor_tokens_input,
            cumulative_doctor_output_tokens=self.state.doctor_tokens_output,
            cumulative_doctor_total_tokens=self.state.doctor_tokens_total,
            dialogue_history=list(
                self.state.dialogue_history if self.system_variant != "llm_only" else self._get_llm_history()
            ),
        )

        # Save to disk
        try:
            save_session(session)
        except Exception as e:
            print(f"[Warning] Could not save session: {e}")

        return session


def main():
    parser = argparse.ArgumentParser(
        description="Automated end-to-end test for the medical wayfinding agent."
    )
    parser.add_argument(
        "--disease",
        type=str,
        default="Glaucoma",
        help="Disease name to test (default: Glaucoma).",
    )
    parser.add_argument(
        "--persona",
        type=str,
        default="accurate",
        choices=list(PatientAgent.PERSONAS.keys()),
        help="Patient persona to use. Try 'verbose' for richer responses.",
    )
    parser.add_argument(
        "--max-turns",
        type=int,
        default=6,
        help="Maximum conversation turns before aborting (default: 6)."
    )
    parser.add_argument(
        "--model",
        type=str,
        default="llama3",
        help="LLM model name for the simulated patient (default: llama3).",
    )
    parser.add_argument(
        "--domain",
        type=str,
        default=None,
        choices=list(DOMAIN_CONFIG.keys()),
        help="Medical specialty domain to scope the diagnostic session.",
    )
    parser.add_argument(
        "--system",
        type=str,
        default="mrd_rag_cp",
        choices=["mrd_rag_cp", "mrd_rag_no_cp", "llm_only"],
        help="System variant to test (default: mrd_rag_cp).",
    )
    parser.add_argument(
        "--no-conformal",
        action="store_true",
        help="If set, disable conformal filtering (for mrd_rag_no_cp).",
    )
    args = parser.parse_args()

    system_variant = args.system
    if args.no_conformal:
        system_variant = "mrd_rag_no_cp"

    test = AutomatedTest(
        disease_name=args.disease,
        persona=args.persona,
        max_turns=args.max_turns,
        model_name=args.model,
        domain=args.domain,
        apply_conformal_filter=(system_variant != "mrd_rag_no_cp"),
        system_variant=system_variant,
    )
    result = test.run()

    print("\n--- Test Summary ---")
    print(f"Disease: {result.disease}")
    print(f"Persona: {result.persona}")
    print(f"System: {result.system_variant}")
    print(f"Total turns: {result.total_turns}")
    print(f"Final mode: {result.final_mode}")
    print(f"Top-1 correct: {result.top1_correct}")
    print(f"Top-5 correct: {result.top5_correct}")
    print(f"MRR: {result.mrr:.3f}")
    print(f"Tokens: {result.cumulative_doctor_total_tokens:,}")
    print(f"Turn snapshots: {len(result.turn_snapshots)}")
    print(f"Conformal snapshots: {len(result.conformal_snapshots)}")
    print(f"Session saved: {result.session_id}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
