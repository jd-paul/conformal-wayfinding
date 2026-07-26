"""
Batch experiment runner for MRD-RAG dissertation.

Orchestrates running multiple sessions across diseases, personas, and system variants.
Crash-resilient: saves JSON after each session and can resume partial batches.
"""

import os
from typing import List, Dict, Any, Optional
from datetime import datetime

from experiments.schemas import SessionResult, ExperimentBatch
from experiments.logger import save_session, make_session_id, _ensure_dir, find_existing_session
from experiments.config import DOMAIN_DISEASES, PERSONAS, ALPHA_CONFIG, ANALYZER_ABLATIONS
from experiments.metrics import hit_at_k, mean_reciprocal_rank, rank_of_truth

from test_main import AutomatedTest


class ExperimentRunner:
    """Runs batches of experiments and manages results."""

    def __init__(
        self,
        output_dir: str = "experiments/results",
        max_turns: int = 6,
        model_name: str = "llama3",
        resume: bool = False,
    ):
        self.output_dir = output_dir
        self.max_turns = max_turns
        self.model_name = model_name
        self.resume = resume
        _ensure_dir(output_dir)

    def run_single(
        self,
        disease: str,
        domain: str,
        persona: str = "accurate",
        system_variant: str = "mrd_rag_cp",
        alpha: Optional[float] = None,
        analyzer_variant: Optional[str] = None,
        ground_truth_disease: Optional[str] = None,
    ) -> SessionResult:
        """
        Run a single experimental session.

        Args:
            disease: Disease name to test.
            domain: Medical domain.
            persona: Patient persona.
            system_variant: One of "mrd_rag_cp", "mrd_rag_no_cp", "llm_only".
            alpha: CP alpha level (if None, uses 0.05).
            analyzer_variant: Ablation variant key (if None, uses full system).
            ground_truth_disease: Override ground truth (defaults to disease).

        Returns:
            SessionResult with all logged data.
        """
        if alpha is None:
            alpha = 0.05
        apply_conformal_filter = (system_variant != "mrd_rag_no_cp")
        analyzer_config = None
        if analyzer_variant and analyzer_variant in ANALYZER_ABLATIONS:
            analyzer_config = ANALYZER_ABLATIONS[analyzer_variant]

        confidence_input = "95%"
        if alpha is not None and alpha in ALPHA_CONFIG:
            confidence_input = ALPHA_CONFIG[alpha]["label"]

        test = AutomatedTest(
            disease_name=disease,
            persona=persona,
            max_turns=self.max_turns,
            model_name=self.model_name,
            domain=domain,
            apply_conformal_filter=apply_conformal_filter,
            analyzer_config=analyzer_config,
            system_variant=system_variant,
            ground_truth_disease=ground_truth_disease or disease,
            confidence_input=confidence_input,
            analyzer_variant=analyzer_variant,
        )
        result = test.run()
        return result

    def run_batch(
        self,
        diseases: List[str],
        domain: str,
        persona: str = "accurate",
        system_variant: str = "mrd_rag_cp",
        alpha: Optional[float] = None,
        analyzer_variant: Optional[str] = None,
        description: str = "",
    ) -> ExperimentBatch:
        """
        Run a batch of sessions for a single experimental condition.

        Args:
            diseases: List of disease names.
            domain: Medical domain.
            persona: Patient persona.
            system_variant: System variant.
            alpha: CP alpha level.
            analyzer_variant: Ablation variant.
            description: Human-readable description.

        Returns:
            ExperimentBatch with all sessions and computed aggregates.
        """
        if alpha is None:
            alpha = 0.05
        batch_id = make_session_id(
            disease=f"batch_{len(diseases)}",
            persona=persona,
            system_variant=system_variant,
            domain=domain,
            alpha=alpha,
            analyzer_variant=analyzer_variant,
        )

        batch = ExperimentBatch(
            batch_id=batch_id,
            description=description or f"{system_variant} | {domain} | {persona}",
            system_variant=system_variant,
            domain=domain,
            persona=persona,
            alpha=alpha,
            analyzer_variant=analyzer_variant,
        )

        print(f"\n{'=' * 60}")
        print(f" BATCH: {batch.description}")
        print(f" Diseases: {len(diseases)} | ID: {batch_id}")
        print(f"{'=' * 60}\n")

        for i, disease in enumerate(diseases, 1):
            print(f"\n--- [{i}/{len(diseases)}] {disease} ---")

            if self.resume:
                existing = find_existing_session(
                    disease=disease,
                    domain=domain,
                    persona=persona,
                    system_variant=system_variant,
                    alpha=alpha,
                    analyzer_variant=analyzer_variant,
                    output_dir=self.output_dir,
                )
                if existing:
                    print(f"  [RESUME] Found existing session — skipping re-run.")
                    print(
                        f"  Result: turns={existing.total_turns}, mode={existing.final_mode}, "
                        f"top1={existing.top1_correct}, top5={existing.top5_correct}, mrr={existing.mrr:.3f}"
                    )
                    batch.sessions.append(existing)
                    continue

            try:
                session = self.run_single(
                    disease=disease,
                    domain=domain,
                    persona=persona,
                    system_variant=system_variant,
                    alpha=alpha,
                    analyzer_variant=analyzer_variant,
                )
                batch.sessions.append(session)
                print(
                    f"  Result: turns={session.total_turns}, mode={session.final_mode}, "
                    f"top1={session.top1_correct}, top5={session.top5_correct}, mrr={session.mrr:.3f}"
                )
            except Exception as e:
                print(f"  ERROR running {disease}: {e}")
                import traceback
                traceback.print_exc()

        batch.compute_aggregates()
        print(f"\n--- Batch Complete ---")
        print(f"  Sessions: {batch.n_sessions}")
        print(f"  Top-1 Acc: {batch.top1_accuracy:.1f}%")
        print(f"  Top-5 Acc: {batch.top5_accuracy:.1f}%")
        print(f"  Convergence: {batch.convergence_rate:.1f}%")
        print(f"  Mean Turns: {batch.mean_turns:.1f}")
        print(f"  Mean MRR: {batch.mean_mrr:.3f}")

        return batch

    def run_table_1_system_accuracy(
        self,
        domains: Optional[List[str]] = None,
        system_variants: Optional[List[str]] = None,
        persona: str = "accurate",
        alpha: Optional[float] = None,
    ) -> List[ExperimentBatch]:
        """
        Run experiments for Table 1: System Accuracy.

        Args:
            domains: List of domains to test (default: all).
            system_variants: List of variants (default: all 3).
            persona: Persona to use.

        Returns:
            List of ExperimentBatch, one per (domain, system_variant) pair.
        """
        domains = domains or list(DOMAIN_DISEASES.keys())
        system_variants = system_variants or ["mrd_rag_cp", "mrd_rag_no_cp", "llm_only"]

        batches = []
        for domain in domains:
            diseases = DOMAIN_DISEASES.get(domain, [])
            if not diseases:
                continue
            for variant in system_variants:
                batch = self.run_batch(
                    diseases=diseases,
                    domain=domain,
                    persona=persona,
                    system_variant=variant,
                    alpha=alpha,
                    description=f"Table 1 | {variant} | {domain}",
                )
                batches.append(batch)
        return batches

    def run_table_2_conformal_accuracy(
        self,
        domains: Optional[List[str]] = None,
        persona: str = "accurate",
        alpha: Optional[float] = None,
    ) -> List[ExperimentBatch]:
        """
        Run experiments for Table 2: Conformal Filter Accuracy.

        Tests 3 alpha levels across all domains.

        Args:
            domains: List of domains to test.
            persona: Patient persona.
            alpha: If specified, only run this alpha level. Otherwise runs all 3.

        Returns:
            List of ExperimentBatch, one per (domain, alpha) pair.
        """
        domains = domains or list(DOMAIN_DISEASES.keys())
        alphas = [alpha] if alpha is not None else sorted(ALPHA_CONFIG.keys())

        batches = []
        for domain in domains:
            diseases = DOMAIN_DISEASES.get(domain, [])
            if not diseases:
                continue
            for a in alphas:
                batch = self.run_batch(
                    diseases=diseases,
                    domain=domain,
                    persona=persona,
                    system_variant="mrd_rag_cp",
                    alpha=a,
                    description=f"Table 2 | alpha={a} | {domain}",
                )
                batches.append(batch)
        return batches

    def run_table_3_analyzer_ablation(
        self,
        domains: Optional[List[str]] = None,
        persona: str = "accurate",
        alpha: Optional[float] = None,
    ) -> List[ExperimentBatch]:
        """
        Run experiments for Table 3: Analyzer Ablation.

        Tests 5 analyzer variants.

        Returns:
            List of ExperimentBatch, one per (domain, analyzer_variant) pair.
        """
        domains = domains or list(DOMAIN_DISEASES.keys())
        variants = list(ANALYZER_ABLATIONS.keys())

        batches = []
        for domain in domains:
            diseases = DOMAIN_DISEASES.get(domain, [])
            if not diseases:
                continue
            for variant in variants:
                batch = self.run_batch(
                    diseases=diseases,
                    domain=domain,
                    persona=persona,
                    system_variant="mrd_rag_cp",
                    alpha=alpha,
                    analyzer_variant=variant,
                    description=f"Table 3 | {variant} | {domain}",
                )
                batches.append(batch)
        return batches

    def run_table_5_persona_robustness(
        self,
        domains: Optional[List[str]] = None,
        personas: Optional[List[str]] = None,
        alpha: Optional[float] = None,
    ) -> List[ExperimentBatch]:
        """
        Run experiments for Table 5: Persona Types.

        Tests 4 personas across all domains.

        Returns:
            List of ExperimentBatch, one per (domain, persona) pair.
        """
        domains = domains or list(DOMAIN_DISEASES.keys())
        personas = personas or PERSONAS

        batches = []
        for domain in domains:
            diseases = DOMAIN_DISEASES.get(domain, [])
            if not diseases:
                continue
            for persona in personas:
                batch = self.run_batch(
                    diseases=diseases,
                    domain=domain,
                    persona=persona,
                    system_variant="mrd_rag_cp",
                    alpha=alpha,
                    description=f"Table 5 | {persona} | {domain}",
                )
                batches.append(batch)
        return batches
