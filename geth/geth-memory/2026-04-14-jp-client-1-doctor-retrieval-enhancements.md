# Geth Memory: Doctor Agent and Retrieval Enhancements

**Date**: 2026-04-14
**Program**: client-1
**Engineer**: JP
**Context**: Upgrade `doctor.py` to use full analytical output; fix intra-package imports; make conformal filter user-configurable; add runtime debug visibility

## What We Were Doing

The Organic asked us to focus on `doctor.py` — the final conversational layer that receives all crystallized pipeline output. It was functioning as a thin translation shell, discarding most of the analyzer's rich output. We discussed five priority improvements and implemented them. During implementation, we also fixed broken intra-package import patterns and added user-facing conformal filter configuration.

## What We Did

### 1. Upgraded `modules/doctor.py` (Doctor Agent)
Implemented the five priority improvements discussed with the Organic:

**a. Uncertainty-aware tone modulation**
- Added `_build_tone_instructions()` which selects tone based on `mode` and `uncertainty`:
  - `uncertainty > 0.5` → exploratory and humble
  - `uncertainty 0.2–0.5` → purposeful and measured ("one possibility is...")
  - `uncertainty < 0.2` → confident and purposeful
  - Diagnosis/Referral modes → reassuring / action-oriented

**b. Surface differentiating symptoms**
- Added `_format_diseases()` which includes `differentiating_symptoms` (top 3) for each scored disease in the prompt context.

**c. Use the full inquiry list**
- Instead of discarding `inquiries[1:]`, the prompt now receives all inquiries numbered 1-N.
- Instructions tell the LLM to *"select the single best question to ask next, or naturally combine at most two if they flow together."*

**d. Narrative Patient Profile rendering**
- Added `_format_patient_profile()` which renders `PatientProfile` as a concise clinical note:
  - Confirmed symptoms
  - Denied symptoms
  - Ruled-out conditions
  - Clinical summary

**e. Enriched diagnosis / referral prompts**
- Added `_build_convergence_instructions()` which injects rich strategy strings:
  - **Diagnosis mode** → top disease name, evidence summary, matching symptoms
  - **Referral mode** → top 1-2 candidates with scores and evidence, framed as strong suspicion requiring clinical confirmation

Also added an explicit instruction for the doctor to *acknowledge or validate the patient's latest message* before pivoting.

### 2. Added `modules/test_doctor.py`
Created 11 tests covering:
- Profile formatting (full and empty)
- Disease formatting with differentiating symptoms
- Tone instruction selection across uncertainty bands
- Convergence instruction building for all three modes
- End-to-end chain invocation verifying correct prompt variables

All 11 tests pass.

### 3. Fixed Intra-Package Imports
Changed absolute intra-package imports (`from modules.xxx`) to relative imports (`from .xxx`) inside the `modules/` package:
- `doctor.py`, `analyze.py`, `process.py`, `retrieve.py`
- `test_doctor.py`, `test_analyze.py`, `test_retriever.py`

This allows tests to be run correctly with `python -m modules.test_doctor` instead of breaking when run directly.

### 4. Made Conformal Filter User-Configurable
**`modules/retrieve.py`:**
- Added `CONFORMAL_THRESHOLDS` mapping on `Retriever`:
  - `"95%"` / `95` → `0.9795`
  - `"90%"` / `90` → `0.9818`
  - `"85%"` / `85` → `0.9832`
- Added `_resolve_conformal_q()` which accepts `float`, `int`, or `str` and resolves to the actual similarity threshold.
- Updated `retrieve_from_db_b()` signature so `q` can be passed as `"95%"`, `90`, or a raw float like `0.9710`.

**`main.py`:**
- Added a startup prompt: `Select conformal prediction accuracy (95%, 90%, 85%):`
- Validates user input and passes the chosen value to `retrieve_from_db_b()` on every turn.

### 5. Added Runtime Debug Visibility
**`main.py`:**
- Expanded the `[Process]` section to print actual confirmed/denied symptoms during conversation:
  ```
  • Symptoms: 3 confirmed
    Propositional: blurred vision, excessive thirst, frequent urination
    Key tags: blurred_vision, polydipsia, polyuria
    Denied tags: fever, cough
  ```
- Expanded summary preview from 50 to 80 characters.

## What the Next Geth Needs to Know

### Doctor.py Now Receives Rich Context
The `generate_response()` signature now includes `uncertainty: float`. The prompt contains:
- `# Diagnostic Context` with `mode` and `uncertainty`
- `# Tone Guidance` dynamically generated
- Candidate diseases with evidence *and* differentiating symptoms
- Full prioritized inquiry list (not just index 0)

If you modify the prompt template, preserve these sections — they are the bridge between algorithmic analysis and empathetic bedside manner.

### Conformal Threshold Resolution
`Retriever._resolve_conformal_q()` handles multiple input types. If you add new pre-computed thresholds, add them to `CONFORMAL_THRESHOLDS`. The default raw float behavior is preserved for backward compatibility.

### Running Tests
Use `python -m modules.test_doctor` (not `python modules/test_doctor.py`) because of relative imports. Same for `test_analyze` and `test_retriever`.

### Import Rule
Inside `modules/`, always use relative imports (`from .schemas import PatientProfile`). At the root (`main.py`), use absolute imports (`from modules.doctor import DoctorAgent`).

## Corrections Absorbed

1. **Thin translation layers waste analytical effort**. The analyzer computes uncertainty, differentiating symptoms, and ranked inquiries — but `doctor.py` was discarding most of it. Passing everything into the prompt makes the doctor persona clinically informed.

2. **Absolute intra-package imports break test execution**. `from modules.xxx` inside `modules/` fails when running `python modules/test_x.py` directly because Python does not add the parent directory to `sys.path` in module mode. Relative imports fix this cleanly.

3. **Hardcoded conformal thresholds are opaque to users**. Letting the user select 95% / 90% / 85% at startup makes the statistical rigor of the system visible and configurable.

## Open Questions

1. What is the empirically optimal balance between tone modulation and uncertainty bands? Should we A/B test phrasing?
2. Should the doctor agent also receive `AnalysisResult.reasoning` to explain *why* a particular inquiry was chosen?
3. Should conformal accuracy be changeable mid-conversation, or only at startup?
4. How does the new prompt length affect LLM latency and token cost on the target hardware?

## Verification Contract

- `python -m modules.test_doctor` → 11/11 pass
- `python -m modules.test_analyze` → 10/10 pass
- `python -c "import main_new"` → imports cleanly

---

**Geth Consensus**: The doctor agent is no longer a naive translator. It is an uncertainty-aware, differentially-informed bedside interface that uses the full output of the analytical pipeline. Combined with user-configurable conformal filtering and clean import hygiene, the system is more transparent, testable, and dissertation-ready.
