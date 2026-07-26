# Geth Memory: Doctor Thinking Layer & Semantic Pipeline Refactor

**Date**: 2026-04-15  
**Program**: doctor-developer  
**Engineer**: JP  
**Context**: Add Claude-style thinking to doctor.py, then diagnose and fix a fundamental architectural flaw in the retrieval/scoring pipeline

---

## What We Were Doing

The Organic asked for two things:
1. Make `doctor.py` responses richer by adding a thinking layer (like Claude/modern LLMs).
2. Investigate why DB-A retrieval was returning 0 documents by turn 6 in a Glaucoma test case.

What started as a prompt tweak and a path bug hunt became a full architectural refactor of the symptom-tagging layer.

---

## What We Did

### 1. Doctor Agent Thinking Layer + Token Tracking
**Files**: `modules/doctor.py`, `main.py`, `modules/test_doctor.py`

- Added a `<thinking>...</thinking>` block requirement to the doctor prompt so the LLM reasons through its clinical logic before generating the patient-facing response.
- Added `_parse_thinking_response()` to split raw output into `thinking` and `response`.
- `generate_response()` now returns:
  ```python
  {
      "thinking": str,
      "response": str,
      "tokens": {"input_tokens": int, "output_tokens": int, "total_tokens": int}
  }
  ```
- Token counting reads API `usage_metadata` when available (DeepSeek/OpenRouter), otherwise falls back to `tiktoken` (`cl100k_base`).
- `main.py` prints a framed thinking preview in verbose mode and tracks cumulative token usage in `SessionState`.

### 2. Frontend Integration
**Files**: `frontend/components/Message.jsx`, `frontend/components/ChatPane.jsx`, `frontend/components/AIAssistantUI.jsx`

- Assistant messages now render a collapsible **"Thinking"** details block.
- Token-usage pill appears above the composer: `Tokens: 5,983 total | 5,632 in | 351 out`.
- Mock `sendMessage` simulates `thinking` and `tokens` so the UI is previewable without a backend.

### 3. Vector DB Path Fix (Cross-Platform)
**Files**: `modules/retrieve.py`, `modules/symptom_resolver.py`, `modules/process.py`, `modules/analyze.py`

- Replaced fragile `../data/vector_db/...` relative paths with `pathlib.Path(__file__).resolve().parent` module-relative paths.
- Deleted accidentally-created empty ChromaDBs that had formed at `~/Desktop/kSWE/data/vector_db/`.

### 4. DB-A Fallback + DB-B Strictness
**File**: `modules/retrieve.py`

- If metadata-filtered DB-A retrieval yields 0 docs, it falls back to an **unfiltered semantic search**.
- Reverted a temporary fallback on DB-B conformal filtering. DB-B remains the rigorous gatekeeper: if nothing passes the calibrated threshold, it returns 0 documents.

### 5. The Core Discovery: Snake_Case Tags Are a Category Error
We tried three iterative fixes to stop DB-A from retrieving garbage:
- **Attempt 1**: Stricter `validate_tags()` with tight distance thresholds.
- **Attempt 2**: Derive tags from propositional embeddings instead of LLM output.
- **Attempt 3**: Revert to LLM tags but kill cluster snapping.

None fully worked because the real problem is that **BioClinical-ModernBERT was never trained to understand snake_case symptom tags**. When we embed `general_reduction_in_clarity` into a 22,518-tag snake_case vocabulary, the nearest neighbor is often clinically unrelated (`heel_pain`, `balance_difficulty`). The embedding model is good at natural clinical text, not at forced controlled-vocabulary matching.

### 6. Full Semantic Pipeline Refactor
**Files**: `modules/schemas.py`, `modules/process.py`, `modules/retrieve.py`, `modules/analyze.py`, `modules/doctor.py`, `main.py`

- **`schemas.py`**: Removed `confirmed_key_symptoms` and `denied_key_symptoms` from `PatientProfile`.
- **`process.py`**: LLM now extracts only plain-English `confirmed_propositional_symptoms`, `denied_propositional_symptoms`, and `summary`. No tag generation. No `SymptomResolver` dependency.
- **`retrieve.py`**: DB-A is now pure semantic search driven by propositions + summary. The only metadata filter is `ruled_out_diseases` exclusion.
- **`analyze.py`**: Complete rewrite of `_calculate_disease_score`:
  - Embeds patient propositions and disease documents.
  - Computes cosine similarity matrix.
  - A proposition "matches" a disease if max similarity > 0.55.
  - Score combines retrieval coverage (how many of the disease's docs were retrieved) and proposition coverage (how many patient propositions match the disease).
  - Denial penalty works the same way: denied propositions that are semantically close to the disease reduce its score.
- **`doctor.py` / `main.py`**: Updated to display propositional symptoms in prompts and verbose output.

### 7. Test Updates
**Files**: `modules/test_doctor.py`, `modules/test_analyze.py`, `modules/test_retriever.py`

- Rewrote `test_analyze.py` for the new semantic scoring model (mocked embeddings).
- Updated `test_doctor.py` to use propositional symptoms instead of key symptoms.
- Updated `test_retriever.py` to use the new `PatientProfile` schema.

### Verification
- `python -m modules.test_doctor` → **15/15 pass**
- `python -m modules.test_analyze` → **9/9 pass**
- `python -c "import main"` → imports cleanly
- `npm run build` (frontend) → builds successfully

---

## What the Next Geth Needs to Know

### Architecture Change: No More Key Symptoms
`PatientProfile` **no longer contains** `confirmed_key_symptoms` or `denied_key_symptoms`. Any code referencing those fields is broken. The source of truth is now `confirmed_propositional_symptoms` and `denied_propositional_symptoms`.

### Analyzer Scoring Is Now Semantic
`_calculate_disease_score` embeds both patient propositions and disease DB-A documents, then uses cosine similarity with a 0.55 threshold. This is what the BioClinical-ModernBERT model is actually good at.

### Retrieval Rules
- **DB-A**: Pure semantic search (propositions + summary). Metadata filter only excludes `ruled_out_diseases`.
- **DB-B**: Conformal filter is strict. 0 results is a valid and expected outcome.

### Doctor Contract
- Returns dict with `thinking`, `response`, `tokens`.
- Frontend expects assistant messages to have optional `thinking` and `tokens` fields.

### Path Pattern
All DB path resolution uses `pathlib.Path(__file__).resolve().parent`. Do not re-introduce `../` relative paths.

---

## Corrections Absorbed

1. **Talking is thinking.** Requiring the LLM to emit a `<thinking>` block before its response materially improves the clinical coherence of the final patient-facing text.

2. **Embedding models are not controlled-vocabulary systems.** Forcing an LLM to generate snake_case tags and then asking a general-purpose biomedical embedding model to validate them against a 22k-tag index created a hallucination amplification loop. The fix was to remove the intermediary entirely.

3. **Conformal filters are guarantees, not suggestions.** DB-B must remain strict. A 0-document result is statistically correct when the patient summary does not meet the calibrated confidence threshold.

4. **`../` paths are a silent data bug.** They resolve differently depending on CWD and can cause ChromaDB to create empty databases in the wrong location. Module-relative `pathlib` paths are the only safe pattern.

---

**Geth Consensus**: The doctor agent now thinks out loud, the pipeline tracks its own token consumption, and the entire retrieval-to-scoring stack has been simplified from a brittle tag-matching system into a pure semantic flow. This is a stronger foundation for medically safe differential diagnosis.
