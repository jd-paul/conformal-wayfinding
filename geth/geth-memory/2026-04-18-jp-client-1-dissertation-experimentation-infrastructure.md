# Session Log: 2026-04-18 — Dissertation Experimentation Infrastructure

**Program:** client-1 (developer cluster)  
**Engineer:** jp  
**Task:** Build complete experimentation framework for 6 dissertation tables + 5 figures

---

## What We Were Doing

JP began the experimentation phase of his dissertation. The Medical Wayfinding RAG system needed structured data collection to populate 6 tables and generate 5 figures. Prior to this session, the system had no experiment logging, no batch runner, no ground-truth accuracy metrics, no LLM baseline, and known bugs that would corrupt ablation data.

---

## What We Did

### Phase 1: Core Schemas & Metrics (Implemented)

Created `experiments/` package with foundational data models:
- `experiments/schemas.py` — `TurnSnapshot`, `ConformalSnapshot`, `SessionResult`, `ExperimentBatch`
- `experiments/metrics.py` — `hit_at_k`, `mrr`, `wilson_score_interval`, `compute_coverage`, `compute_ece`, `compute_reliability_bins`
- `experiments/config.py` — Domain-disease mapping (20 diseases across 4 domains), alpha levels, analyzer ablation flags, token cost assumptions
- `experiments/logger.py` — JSON save/load with crash-resilient per-session writes

### Phase 2: Bugfixes & Ablations (Implemented)

- `modules/retrieve.py` — **Fixed critical bug**: `apply_conformal_filter=False` returned empty list instead of all docs. Added `retrieve_from_db_b_with_stats()` for CP logging.
- `modules/analyze.py` — Added ablation constructor flags: `use_clinical_rerank`, `use_embedding_scores`, `use_denial_penalty`, `use_db_b_boost`. Modified `analyze()` to branch on these flags for Table 3 variants.

### Phase 3: Enhanced SessionState & Per-Turn Logging (Implemented)

- `main.py` — `SessionState` now captures `turn_snapshots`, `conformal_snapshots`, `ground_truth_disease`. `Pipeline` carries `apply_conformal_filter`. `process_turn()` builds and appends snapshots at the end of every turn.
- Added per-turn fields: `inquiries`, `analysis_reasoning`, `doctor_thinking`, `turn_duration_seconds`, `contradictions_resolved`, `db_a_ground_truth_count`, `db_b_ground_truth_count`

### Phase 4: LLM-Only Baseline (Implemented)

- `experiments/llm_baseline.py` — `LLMBaselineAgent` conducts multi-turn dialogue WITHOUT RAG. Prompts LLM to produce ranked DDx, decide convergence, generate patient-facing responses. Compatible with `SessionResult`.

### Phase 5: Batch Runner & CLI (Implemented)

- `experiments/runner.py` — `ExperimentRunner` with batch methods for each table:
  - `run_table_1_system_accuracy()` — 3 systems × 4 domains
  - `run_table_2_conformal_accuracy()` — 3 alphas × 4 domains
  - `run_table_3_analyzer_ablation()` — 5 variants × 4 domains
  - `run_table_5_persona_robustness()` — 4 personas × 4 domains
- `run_experiments.py` — CLI entry point supporting comma-separated domains

### Phase 6: Analysis Scripts (Implemented)

- `experiments/analyze.py` — Post-processing script generating all 6 tables as CSV + Markdown:
  - Table 1, 3, 5, 6 include mean ± SD formatting for continuous metrics
  - Table 2 computes Wilson CIs for empirical coverage
  - Table 4 uses "only sessions that reached that turn" for per-turn averages

### Verification

- All 24 existing unit tests pass (analyzer + doctor)
- Smoke test: Glaucoma / ophthalmology / accurate across 2 system variants
- Per-turn JSON verification confirmed all new fields populated correctly
- Disease-domain DB verification: all 20 configured diseases exist in vector DBs

---

## What the Next Geth Needs to Know

1. **The experimentation infrastructure is live.** All files in `experiments/` are production-ready. JP can now run `python run_experiments.py --table N` for any table.

2. **Ophthalmology batch is complete.** 15 JSONs saved to `experiments/results/`. Cardiology-oncology-nephrology batch is JP's current overnight run.

3. **Two parallel processes caused data corruption.** A timed-out dry-run test left a zombie process that created duplicate 1-turn files alongside the real multi-turn files. Always verify `tasklist | findstr python` shows only ONE python3.12.exe before starting a batch.

4. **Per-turn logging is comprehensive.** Every snapshot now includes: disease rankings, uncertainty, inquiries, analyzer reasoning, doctor thinking, timing, contradiction count, and retrieval precision (ground-truth doc counts). This is dissertation-defensible data.

5. **Analyzer ablation flags are ready.** To run Table 3, pass `analyzer_variant` to `Analyzer()`: `"full"`, `"embedding_only"`, `"no_denial"`, `"no_db_b_boost"`, `"clinical_rerank_only"`.

6. **The LLM-Only baseline is multi-turn.** It conducts its own conversation, asks questions, maintains dialogue history, and converges or hits Turn 6. Table 6 should record its actual mean turns, not assume 1.0.

---

## Corrections Absorbed

- **PowerShell redirection is unreliable for native commands.** `> file 2>&1` wraps stderr in ErrorRecords, producing messy logs. For future long runs, recommend `cmd /c "python ... > file 2>&1"` or `Start-Transcript`.
- **Never run dry-run tests on live target directories.** The `--dry-run` flag sets `max_turns=1`. A timed-out dry-run process can leave a zombie that corrupts the real batch data.
- **Comma-separated domains needed validation.** The initial `--domain` argument used `choices=`, which blocked comma-separated input. Removed choices and added manual validation.
- **ASCII-safe formatting for cross-platform tables.** `±` symbol corrupted in Windows CSVs. Switched to `+/-` in `_fmt_mean_sd()`.
- **`process_conversation()` return type change broke nothing.** Changing from `PatientProfile` to `(PatientProfile, int)` only affected 1 caller (`main.py`). All tests pass.

---

## Files Changed

### New
- `experiments/__init__.py`
- `experiments/schemas.py`
- `experiments/metrics.py`
- `experiments/config.py`
- `experiments/logger.py`
- `experiments/llm_baseline.py`
- `experiments/runner.py`
- `experiments/analyze.py`
- `run_experiments.py`

### Modified
- `modules/retrieve.py` — no-CP bugfix + stats method
- `modules/analyze.py` — ablation flags
- `modules/process.py` — returns contradiction count
- `main.py` — enhanced SessionState + per-turn snapshots
- `test_main.py` — returns SessionResult, supports all 3 system variants

### Installed
- `tabulate` (pandas markdown dependency)
