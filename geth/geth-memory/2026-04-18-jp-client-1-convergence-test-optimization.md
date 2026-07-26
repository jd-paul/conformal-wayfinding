# Session Log: 2026-04-18 — Convergence Logic Refactor & Test Optimization

**Program:** client-1 (developer cluster)  
**Engineer:** jp  
**Task:** Refactor convergence logic for DB-A-only paths; optimize test_main.py patient agent; diagnose pipeline slowness

---

## What We Were Doing

JP asked whether the Glaucoma test run looked good. We diagnosed problems in the uncertainty metric and convergence logic, then implemented fixes. During testing, JP noticed the pipeline had become "REALLY REALLY REALLY SLOW" — we traced this to a patient prompt explosion in `test_main.py` (commit `2b78721` from today at 15:43).

---

## What We Did

### 1. Uncertainty Diagnosis (Research Only — Not Implemented)

Analyzed the `_compute_uncertainty` formula in `modules/analyze.py` against the Glaucoma test log. Found:

- **DB-B cliff**: Uncertainty jumps 0.456 → 0.644 when DB-B drops from 3 docs to 0, despite DB-A growing from 48 → 77 docs and evidence strengthening.
- **Score plateau**: Glaucoma stays at ~0.746 from Turn 3 through Turn 6 despite accumulating 15/15 matching propositions.
- **Relative gap distortion**: `(first-second)/first` reports 0.265 gap as 73.5% uncertainty even though absolute gap is 0.198.
- **Viable count always maxed**: `(viable_count-1)*0.25` hits cap at 5 candidates, providing zero differentiation.

Proposed (but did **not** implement) a new formula with:
- Scaled absolute gap (`1.0 - gap/0.25`)
- Proposition-coverage signal for the leader
- Normalized entropy instead of viable count
- Leader-stability discount
- Information-density floor
- Softer DB-B taper (2.25% instead of 30%)

JP decided to hold off on uncertainty refactoring until after testing phase.

### 2. Convergence Logic Refactor (Implemented)

**File:** `main.py`

**Problem:** Convergence was entirely DB-B-dependent. Since DB-B is intentionally difficult and often returns 0 docs, virtually every case hit the Turn 6 hard backstop. That is timeout, not convergence.

**Fix:** Added DB-A-aware convergence branches using two new stability signals:

- `leader_history` / `leader_stable_turns` — tracks if the same disease stays at #1
- `gap_history` / `gap_stable_turns` — tracks if the score gap between #1 and #2 stays ≥ 0.15

**New convergence ladder (7 branches):**
1. Diagnosis (DB-B required, unchanged)
2. Standard referral (DB-B backed, unchanged)
3. Fast-track (DB-B single candidate, unchanged)
4. **DB-A Strong Lead** (NEW): `turn ≥ 4`, leader stable ≥ 3, gap stable ≥ 3, score > 0.70, evidence ≥ 15
5. **DB-A Fast-track** (NEW): `turn ≥ 3`, leader stable ≥ 2, gap > 0.20, score > 0.72, evidence ≥ 12
6. Fallback: low uncertainty after many turns (fixed broken `candidate_diseases == 1` check)
7. Hard backstop: Turn 6 (unchanged)

**Also fixed:**
- Passed `embeddings=embeddings` to `Analyzer` in `init_pipeline`, eliminating the double model load (cut startup time ~40%).
- Added `uncertainty < 0.20` requirement to diagnosis branch for extra safety.

### 3. Test Fixes

**File:** `modules/test_doctor.py`

- Fixed `test_build_tone_instructions_convergence` which was testing DB-A-only referral (`db_b_count=0`) but asserting the DB-B-validated tone (`action-oriented`). Split into explicit tests for both cases.
- Fixed `test_compute_token_usage_fallback_estimation` which was missing required prompt keys (`domain`, `conformal_status`) causing a `KeyError`.

All 15 doctor tests pass. All 9 analyzer tests pass.

### 4. Prompt Bloat Investigation & Fix

**Root cause:** Commit `2b78721` (today 15:43) changed `test_main.py` from fetching `limit=30` propositions to `limit=1000`, then dumping ALL categorized propositions into the patient prompt every single turn.

**Impact:** Patient LLM call went from ~500 tokens to ~1,500+ tokens per turn. With 4 LLM calls per turn × 6 turns, this made the test feel "REALLY REALLY REALLY SLOW."

**Fix:** In `PatientAgent.respond()`, replaced the full `self.base_prompt` (entire disease dump) with a micro-reminder:

```python
reminder = (
    f"You are a patient with {self.disease_name}. "
    "Answer based on the conversation so far and what you have already said."
)
```

The patient still receives full disease context in `opening_statement()` (Turn 1), then relies on conversation history for subsequent turns. History is already capped at `last_n=6`.

---

## What the Next Geth Needs to Know

1. **Convergence is now DB-A-aware.** The `SessionState` has 4 new fields: `leader_history`, `leader_stable_turns`, `gap_history`, `gap_stable_turns`. These must be preserved if `SessionState` is serialized or migrated.

2. **Uncertainty formula is still the old one.** We diagnosed its problems (DB-B cliff, score plateau, relative gap distortion) but did NOT implement the proposed rewrite. JP wants to defer uncertainty refactoring until after testing phase.

3. **test_main.py patient prompt is now minimal.** `respond()` no longer includes the full disease dump. If the patient starts giving inconsistent answers across turns, the fix is to increase the history window (`last_n=6`) or add a condensed symptom list to the reminder — not to revert to the full dump.

4. **Double embedding load is fixed.** `Analyzer` now receives `embeddings=embeddings` from `init_pipeline`. If anyone reverts this, startup time will regress by ~10 seconds.

5. **The real slowness was never our code.** It was commit `2b78721`'s patient prompt explosion. The April 14–16 prompt bloat (doctor rich context, clinical re-ranking, thinking blocks, inquiry cap 3→10) also contributes, but those are architectural decisions, not bugs.

---

## Corrections Absorbed

- **Convergence should not depend solely on DB-B.** We originally built the system assuming DB-B would reliably validate candidates. It doesn't. DB-A stability signals (leader consistency, gap persistence, evidence depth) are valid convergence proxies when DB-B is silent.
- **Relative gap is a bad uncertainty signal.** `(first-second)/first` compresses meaningful absolute gaps into false uncertainty. Future uncertainty work should use absolute gap against a calibrated threshold.
- **Test infrastructure can dominate perceived performance.** A 1,500-token patient prompt bloat had more impact on wall-clock time than any analyzer or doctor change.
- **Do not dump raw DB propositions into LLM prompts.** Patients should receive narratives, not proposition dumps. The `_categorize_proposition` + full dump approach in `test_main.py` was a mistake.
