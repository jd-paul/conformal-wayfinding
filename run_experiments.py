"""
CLI entry point for running dissertation experiments.

Usage:
    # Run all experiments for Table 1 (System Accuracy)
    python run_experiments.py --table 1

    # Run a single disease with a specific system variant
    python run_experiments.py --disease Glaucoma --domain ophthalmology --system mrd_rag_cp

    # Run Table 2 (Conformal Accuracy) for one domain
    python run_experiments.py --table 2 --domain ophthalmology

    # Run Table 3 (Analyzer Ablation)
    python run_experiments.py --table 3

    # Run Table 5 (Persona Robustness)
    python run_experiments.py --table 5

    # Quick dry-run with max-turns=1 (fastest possible test)
    python run_experiments.py --disease Glaucoma --domain ophthalmology --max-turns 1
"""

import argparse
import sys
from typing import Optional, List

from experiments.runner import ExperimentRunner
from experiments.config import DOMAIN_DISEASES


def main():
    parser = argparse.ArgumentParser(
        description="Run dissertation experiments for MRD-RAG system."
    )
    parser.add_argument(
        "--table",
        type=int,
        choices=[1, 2, 3, 4, 5, 6],
        default=None,
        help="Which dissertation table to generate data for.",
    )
    parser.add_argument(
        "--disease",
        type=str,
        default=None,
        help="Single disease to test (overrides batch mode).",
    )
    parser.add_argument(
        "--domain",
        type=str,
        default=None,
        help="Medical domain(s). Single domain or comma-separated list (e.g., cardiology,oncology,nephrology).",
    )
    parser.add_argument(
        "--persona",
        type=str,
        default="accurate",
        choices=["accurate", "confused", "minimal", "verbose"],
        help="Patient persona (default: accurate).",
    )
    parser.add_argument(
        "--system",
        type=str,
        default="mrd_rag_cp",
        choices=["mrd_rag_cp", "mrd_rag_no_cp", "llm_only"],
        help="System variant (default: mrd_rag_cp).",
    )
    parser.add_argument(
        "--max-turns",
        type=int,
        default=6,
        help="Maximum turns per session (default: 6).",
    )
    parser.add_argument(
        "--model",
        type=str,
        default="llama3",
        help="LLM model name (default: llama3).",
    )
    parser.add_argument(
        "--output-dir",
        type=str,
        default="experiments/results",
        help="Output directory for JSON results.",
    )
    parser.add_argument(
        "--alpha",
        type=float,
        default=None,
        choices=[0.05, 0.10, 0.15],
        help="CP alpha level (for Table 2).",
    )
    parser.add_argument(
        "--analyzer-variant",
        type=str,
        default=None,
        choices=["full", "embedding_only", "no_denial", "no_db_b_boost", "clinical_rerank_only"],
        help="Analyzer ablation variant (for Table 3).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Run with minimal settings for quick verification.",
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Skip sessions that already have saved results in the output directory.",
    )

    args = parser.parse_args()

    # Parse comma-separated domains
    domains = None
    if args.domain:
        domains = [d.strip() for d in args.domain.split(",")]
        invalid = [d for d in domains if d not in DOMAIN_DISEASES]
        if invalid:
            print(f"Error: invalid domain(s): {', '.join(invalid)}")
            print(f"Valid domains: {', '.join(DOMAIN_DISEASES.keys())}")
            return 1

    if args.dry_run:
        print("[DRY RUN] Using minimal settings for quick verification.")
        if not args.disease and not args.table:
            args.disease = "Glaucoma"
        if not domains:
            domains = ["ophthalmology"]
        args.max_turns = 1

    runner = ExperimentRunner(
        output_dir=args.output_dir,
        max_turns=args.max_turns,
        model_name=args.model,
        resume=args.resume,
    )

    # Single disease mode
    if args.disease:
        if not domains:
            print("Error: --domain is required when using --disease")
            return 1
        if len(domains) > 1:
            print("Error: --disease only supports a single domain")
            return 1
        print(f"\nRunning single session: {args.disease} ({domains[0]}) | {args.system}")
        result = runner.run_single(
            disease=args.disease,
            domain=domains[0],
            persona=args.persona,
            system_variant=args.system,
            alpha=args.alpha,
            analyzer_variant=args.analyzer_variant,
        )
        print("\n--- Session Summary ---")
        print(f"Session ID: {result.session_id}")
        print(f"Disease: {result.disease}")
        print(f"System: {result.system_variant}")
        print(f"Turns: {result.total_turns}")
        print(f"Final mode: {result.final_mode}")
        print(f"Top-1 correct: {result.top1_correct}")
        print(f"Top-5 correct: {result.top5_correct}")
        print(f"MRR: {result.mrr:.3f}")
        print(f"Tokens: {result.cumulative_doctor_total_tokens:,}")
        print(f"Turn snapshots: {len(result.turn_snapshots)}")
        print(f"Conformal snapshots: {len(result.conformal_snapshots)}")
        return 0

    # Batch mode (by table)
    if args.table == 1:
        print("\n=== Table 1: System Accuracy ===")
        batches = runner.run_table_1_system_accuracy(
            domains=domains,
            persona=args.persona,
        )
    elif args.table == 2:
        print("\n=== Table 2: Conformal Filter Accuracy ===")
        batches = runner.run_table_2_conformal_accuracy(
            domains=domains,
            persona=args.persona,
            alpha=args.alpha,
        )
    elif args.table == 3:
        print("\n=== Table 3: Analyzer Ablation ===")
        batches = runner.run_table_3_analyzer_ablation(
            domains=domains,
            persona=args.persona,
            alpha=args.alpha,
        )
    elif args.table == 5:
        print("\n=== Table 5: Persona Robustness ===")
        batches = runner.run_table_5_persona_robustness(
            domains=domains,
            alpha=args.alpha,
        )
    else:
        print(f"Table {args.table} batch runner not yet implemented. Use --disease for single-session mode.")
        return 1

    print(f"\n{'=' * 60}")
    print(f" ALL BATCHES COMPLETE")
    print(f"{'=' * 60}")
    for batch in batches:
        print(f"\n{batch.description}")
        print(f"  Sessions: {batch.n_sessions}")
        print(f"  Top-1: {batch.top1_accuracy:.1f}% | Top-5: {batch.top5_accuracy:.1f}%")
        print(f"  Convergence: {batch.convergence_rate:.1f}% | Mean Turns: {batch.mean_turns:.1f}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
