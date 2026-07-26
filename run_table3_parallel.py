"""
Parallel runner for Table 3: Analyzer Ablation.

Splits the 5 analyzer variants across 2 workers to run concurrently
on a multi-GPU or high-VRAM setup (e.g. RTX 3070).

Usage:
    python run_table3_parallel.py
"""

import multiprocessing
import os
import sys
from typing import List

from experiments.runner import ExperimentRunner
from experiments.config import ANALYZER_ABLATIONS, DOMAIN_DISEASES


def _run_variant_subset_impl(variants: List[str], worker_id: int):
    """Run a subset of analyzer variants across all domains."""
    # Redirect stdout/stderr to a per-worker log file
    log_path = f"experiments/overnight_logs/worker_{worker_id}.log"
    os.makedirs(os.path.dirname(log_path), exist_ok=True)
    log_file = open(log_path, "a", buffering=1, encoding="utf-8")
    original_stdout = sys.stdout
    original_stderr = sys.stderr
    sys.stdout = log_file
    sys.stderr = log_file

    try:
        runner = ExperimentRunner(
            output_dir="experiments/results",
            max_turns=6,
            model_name="llama3",
            resume=True,
        )

        for variant in variants:
            print(f"[Worker {worker_id}] Starting variant: {variant}")
            for domain, diseases in DOMAIN_DISEASES.items():
                if not diseases:
                    continue
                try:
                    batch = runner.run_batch(
                        diseases=diseases,
                        domain=domain,
                        persona="accurate",
                        system_variant="mrd_rag_cp",
                        analyzer_variant=variant,
                        description=f"Table 3 | {variant} | {domain}",
                    )
                    print(
                        f"[Worker {worker_id}] {variant} | {domain}: "
                        f"Top-1={batch.top1_accuracy:.1f}% Conv={batch.convergence_rate:.1f}%"
                    )
                except Exception as e:
                    print(f"[Worker {worker_id}] ERROR {variant} | {domain}: {e}")
                    import traceback
                    traceback.print_exc()
            print(f"[Worker {worker_id}] Finished variant: {variant}")

        print(f"[Worker {worker_id}] All variants complete.")
    finally:
        sys.stdout = original_stdout
        sys.stderr = original_stderr
        log_file.close()


def _run_variant_subset(variants: List[str], worker_id: int):
    """Wrapper that ensures fatal exceptions are logged before the process dies."""
    try:
        _run_variant_subset_impl(variants, worker_id)
    except Exception:
        import traceback
        traceback.print_exc()
        raise


def main():
    variants = list(ANALYZER_ABLATIONS.keys())
    # Split 5 variants across 2 workers: [3, 2]
    mid = (len(variants) + 1) // 2
    chunk_1 = variants[:mid]
    chunk_2 = variants[mid:]

    print(f"Table 3 parallel plan:")
    print(f"  Worker 1: {chunk_1}  -> experiments/overnight_logs/worker_1.log")
    print(f"  Worker 2: {chunk_2}  -> experiments/overnight_logs/worker_2.log")
    print(f"  Total variants: {len(variants)}")
    print(f"  Total sessions: {len(variants) * sum(len(d) for d in DOMAIN_DISEASES.values())}")
    print()

    processes = [
        multiprocessing.Process(target=_run_variant_subset, args=(chunk_1, 1)),
        multiprocessing.Process(target=_run_variant_subset, args=(chunk_2, 2)),
    ]

    for p in processes:
        p.start()

    failed = False
    for p in processes:
        p.join()
        if p.exitcode != 0:
            print(f"[ERROR] Worker {p.pid} exited with code {p.exitcode}")
            failed = True

    if failed:
        print("\n=== ONE OR MORE WORKERS FAILED ===")
        return 1

    print("\n=== All workers finished successfully ===")
    return 0


if __name__ == "__main__":
    # Required for Windows multiprocessing
    multiprocessing.set_start_method("spawn", force=True)
    # Fix venv wrapper breaking spawn args on Windows Store Python
    if sys.platform == "win32" and hasattr(sys, "_base_executable"):
        multiprocessing.set_executable(sys._base_executable)
    sys.exit(main())
