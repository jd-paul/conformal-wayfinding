# Session Log: 2026-04-16 — JP / client-1

## What we were doing

The Medical Wayfinding pipeline was failing to converge cleanly. The doctor agent sounded overconfident when DB-B (conformal filter) was empty, and underconfident when the evidence was actually strong. The analyzer's uncertainty metric was a naive score-gap formula that produced dangerous edge cases (e.g., 0.0 uncertainty for a single garbage candidate). We also needed to scope the dissertation to a manageable set of disease domains with terminal-selectable specialties.

## What we did

### 1. DB-B as the strategic anchor (`modules/analyze.py`, `main.py`)
- Raised inquiry cap from 3 → 10 so every DB-B disease gets at least one clarifying question.
- Modified `analyze.py` prompt to generate 1–2 questions **per DB-B disease** rather than one question total.
- Scoped `_compute_differential_symptoms` to compute differentiators **only among DB-B diseases** when they exist.
- Added DB-B stability tracking (`db_b_history`, `db_b_stable_turns`) to `SessionState`.
- Replaced threshold-based convergence with DB-B-aware stability rules in `main.py`:
  - **Diagnosis:** 1 DB-B disease, stable for 3+ turns, turn ≥ 4
  - **Referral:** DB-B stable for 2+ turns, or fast-track when `db_b_count == 1`, `score > 0.75`, `uncertainty < 0.35`, `turn >= 3`
  - **Hard backstop:** `referral` at turn 6

### 2. Conformal-dependent doctor tone (`modules/doctor.py`)
- Added `_build_conformal_status` that injects a dedicated prompt block using the actual `confidence_input` (e.g., 95%).
- **DB-B present:** moderate confidence acceptable. "With 95% confidence, the true condition is represented in the retrieved documents."
- **DB-B empty:** forces cautious, hedged language. Bans phrases like "classic hallmark" or "this is exactly what we expect." Requires "could be consistent with" / "one possibility is."
- Calibrated tone and convergence instructions to depend on `db_b_count`.
- Fixed intermittent missing `<thinking>` blocks by restructuring the prompt format.

### 3. Composite uncertainty algorithm (`modules/analyze.py`)
- Replaced `gap = (first - second) / first` with a weighted composite:
  - **Gap (50%)**: leader vs runner-up
  - **Top score (30%)**: absolute magnitude of best fit
  - **Viable candidates (20%)**: diseases above 0.2 threshold
  - **DB-B bonus**: ×0.7 multiplier when conformal filter matches
- Fixed false-certainty bug where a single candidate with score 0.05 returned uncertainty 0.0. Now returns ~0.285.
- Updated tests to match new composite semantics.

### 4. Specialty/domain selection system (`main.py`, `modules/analyze.py`, `modules/doctor.py`, `test_main.py`)
- Added `DOMAIN_CONFIG` with 5 dissertation-ready specialties based on dataset audit:
  1. Ophthalmology (Eye)
  2. Cardiology (Heart)
  3. Oncology (Cancer)
  4. Endocrinology & Metabolism
  5. Nephrology & Urology
- `main.py` now presents an interactive domain menu on startup.
- `test_main.py` accepts `--domain` CLI argument.
- `Analyzer` and `DoctorAgent` accept `domain` parameter; when set, the rerank prompt uses a sharp, disease-specific specialist persona instead of generic keyword detection.
- Specialty prompt includes concrete hallmark examples for each domain (e.g., peripheral vs central vision for ophthalmology, exertional vs rest pain for cardiology).

### 5. Dataset audit
- Queried Chroma collections (`propositions_index`, `summaries_index`) to count focus_areas.
- Selected the 5 domains above based on proposition depth + differential richness.
- Eye domain confirmed strong: Dry Eye (37), Cataract (33), AMD (28), Glaucoma (21).

### 6. Bug fixes & cleanup
- Fixed `NameError` in `main.py` turn-6 backstop referencing `mode` before assignment.
- Removed redundant first rerank print block in `analyze.py`.
- Fixed corrupted duplicate methods at end of `analyze.py`.
- Fixed `Optional` import missing in `test_main.py`.
- Removed unused `requests` import from `test_main.py`.
- Fixed `uncertainty_history` in `main.py` tracking `1/candidate_count` instead of actual analysis uncertainty.
- Added explicit denied-symptom audit instruction to clinical rerank prompt to penalize cross-domain false positives (e.g., neurological diseases surviving when neuro symptoms are denied).
- Updated all patient personas in `test_main.py` to respond to multiple questions with numbered lists (`1.`, `2.`, `3.`).

## Validation

- All 9 tests in `modules.test_analyze` pass.
- Syntax checks pass on `main.py`, `modules/analyze.py`, `modules/doctor.py`, `test_main.py`.
- Heart Attack test with `--domain cardiology` converged correctly to `referral` with strong confidence.

## What the next Geth needs to know

- **The domain selection system is live.** If running `main.py` interactively, the user must pick a domain (1–5) before the conversation starts. If running `test_main.py`, use `--domain {key}`.
- **Convergence is now DB-B-centric, not uncertainty-centric.** Uncertainty is still used for tone and fast-track referral, but the primary gating logic is `db_b_stable_turns`.
- **Diagnosis mode is extremely conservative** (`stable >= 3`, `turn >= 4`). Most cases will hit `referral` first. This is intentional for safety.
- **The composite uncertainty can behave differently from the old gap-only metric.** E.g., two candidates at 0.95/0.90 now produce uncertainty ~0.11 instead of ~0.95. This is correct — both are strong fits.
- **Fast-track referral threshold:** `db_b_count == 1`, `turn >= 3`, `score > 0.75`, `uncertainty < 0.35`. If a test isn't converging early enough, check these four values in the log.

## Corrections absorbed

- The Organic pushed back on "breaching the conformal filter" phrasing — we corrected to "passing the strict filter" and centered strategy around DB-B presence.
- The Organic rejected moving question generation to `doctor.py` — we kept it in `analyze.py` where embeddings and differentiators live.
- The Organic identified that fast-tracking to `diagnosis` was unsafe — we redirected the fast-track to `referral` instead.
- The Organic caught that generalized reranking lost sharpness for eye diseases — we implemented configurable domain/specialty personas instead of permanent eye-specific examples.
