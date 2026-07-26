# Session Log: 2026-04-20

## What we were doing

JP needed help with the experimentation phase of the dissertation. Two specific problems:
1. **Table 3** had no data because `analyzer_variant` was never properly threaded through the pipeline
2. **Alpha was not changeable** for Tables 1, 3, 5 — only Table 2 accepted `--alpha`

Additionally, JP wanted PNG generation for tables (publication-quality images, not bar charts) and needed Figures 4 & 5 generated from existing data before an overnight run.

## What we did

### Bug fixes (critical)

1. **`test_main.py`** — Added `analyzer_variant: Optional[str] = None` to `AutomatedTest.__init__` signature. The body already assigned `self.analyzer_variant = analyzer_variant` but the parameter wasn't in the signature, which would have crashed with `NameError` on every Table 3 run.

2. **`modules/retrieve.py`** — Fixed the conformal snapshot alpha bug. `retrieve_from_db_b_with_stats()` was returning `"alpha": 1.0 - q_float` where `q_float` is a similarity threshold (e.g. 0.9795), not a coverage percentage. This produced alpha ≈ 0.02 instead of 0.05, breaking Table 2 (all N/A) and polluting all alpha-dependent analysis. Added `_resolve_conformal_alpha()` which correctly maps `"95%" → 0.05`, `"90%" → 0.10`, `"85%" → 0.15`.

3. **`experiments/runner.py`** — Added `alpha` parameter to `run_table_1_system_accuracy`, `run_table_3_analyzer_ablation`, and `run_table_5_persona_robustness`, and threaded it through to `run_batch`.

4. **`run_experiments.py`** — Passed `args.alpha` into Tables 1, 3, and 5.

5. **`experiments/runner.py` `run_single()`** — Added `analyzer_variant=analyzer_variant` to the `AutomatedTest` constructor call. This was the final missing link: `analyzer_config` was being passed to the pipeline (so Analyzer behavior was correct), but `analyzer_variant` was not being stored in the session result, meaning Table 3 analysis would see every session as `analyzer_variant: null`.

### Data migration

- Patched 231 existing session JSONs to correct the conformal snapshot alpha values (they had the old buggy ~0.02 values baked in).

### PNG table image generation

- Added `_render_df_to_png()` to `experiments/analyze.py` — renders DataFrames as publication-quality table images with:
  - Dark navy header, white bold text
  - Alternating white / light blue rows
  - Highlighted "Overall" rows in darker blue
  - Clean grid lines
  - **Principled width sizing**: measures actual rendered text bounding boxes (including bold headers) with matplotlib's Agg renderer, then computes exact column widths and figure size. No clipping, no heuristics.

- Added PNG plotters for Tables 1, 2, 4, 6.

### Figures from existing data

- **Figure 4: Reliability Diagram** — Uses `compute_ece()` and `compute_reliability_bins()` from `experiments/metrics.py`. Bubbles sized by bin count. ECE shown in title.
- **Figure 5: Uncertainty Over Time** — Aggregates uncertainty per turn from `turn_snapshots`, plots mean ± standard error.

### Parallel Table 3 runner

- Created `run_table3_parallel.py` — splits 5 analyzer variants across 2 workers using `multiprocessing`.
- **Atomic file writes** — patched `experiments/logger.py` `save_session()` to write-to-temp + rename, preventing corrupted JSONs on crash.
- **Exitcode checks** — parent verifies each worker exited 0.
- **Per-worker logs** — `experiments/overnight_logs/worker_1.log` and `worker_2.log`.
- **Exception guard** — fatal crashes get traced to the log before the process dies.

### Background process cleanup

- Killed stray uvicorn backend processes (was holding ~850MB RAM with the embedding model loaded).

## What the next Geth needs to know

1. **Table 3 is running overnight** via `python run_table3_parallel.py`. 100 sessions total (5 variants × 4 domains × 5 diseases). Resume is enabled. Check `experiments/overnight_logs/worker_*.log` in the morning.

2. **After Table 3 finishes**, regenerate all tables:
   ```bash
   python -m experiments.analyze --output-dir experiments/tables
   ```
   This will now produce Table 3 data because sessions will have correct `analyzer_variant` tags.

3. **Table 5 is still empty** — all 251 existing sessions are `"accurate"` persona only. If JP wants Table 5, need to run `confused`, `minimal`, and `verbose` personas. Given time pressure, this is lower priority.

4. **The embedding model** (`BioClinical-ModernBERT-base`) loads in every process. With DeepSeek API this is fine locally, but if JP ever switches back to local LLM inference, watch VRAM.

5. **Figure 4 shows ECE = 0.127** — the system is significantly overconfident. At high predicted confidence (~0.8–0.95), empirical accuracy is near zero. This is a real research finding worth discussing.

6. **Figure 5 shows uncertainty rises over turns** (0.52 at turn 1 → 0.72 at turn 5). This is counterintuitive — the system gets more uncertain as it asks more questions. Worth investigating.

## Corrections absorbed

- **DON'T assume local LLM (ollama)** without checking. JP uses DeepSeek API. This completely changes the parallel safety analysis — GPU/VRAM concerns are irrelevant, API rate limits are the only bottleneck.
- **Measure bold text as bold** when sizing table columns. Regular-weight measurement underestimated bold headers, causing subtle clipping.
- **Remove axes margins** (`ax.set_position([0, 0, 1, 1])`) so the table uses the full computed figure width. Default matplotlib margins steal ~20% of the space.
- **Always pass `analyzer_variant` explicitly** through every layer. Passing only `analyzer_config` changes behavior but loses metadata needed for analysis.
- **`[] and False` returns `[]` in Python**, not `False`. This caused `accuracies.append([])` instead of `False` in Figure 4 when `top_diseases` was empty. Use `bool()` to coerce.
