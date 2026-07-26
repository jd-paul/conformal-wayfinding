# doctor-developer Memory

## Session History
- **2026-04-15**: [Thinking Layer + Semantic Pipeline Refactor](../../geth-memory/2026-04-15-jp-doctor-developer-thinking-and-semantic-pipeline-refactor.md) - Added `<thinking>` blocks, token tracking, frontend integration, removed key_symptoms from PatientProfile, switched to hybrid analyzer.
- **2026-04-16**: [DB-B Convergence, Specialty Selection & Uncertainty Refactor](../../geth-memory/2026-04-16-jp-client-1-db-b-convergence-specialty-and-uncertainty-refactor.md) - Conformal-aware tone calibration, domain injection, removed max-2-question limit, fixed thinking-block reliability.

## Key Learnings

### Thinking Layer
- Added `<thinking>...</thinking>` block requirement to `doctor.py` prompt.
- `_parse_thinking_response()` splits raw LLM output into `thinking` and `response`.
- `generate_response()` returns `{"thinking": str, "response": str, "tokens": dict}`.
- **Prompt ordering matters.** Placing format instructions *last* with an explicit "Do not skip the thinking block" command eliminated intermittent missing thinking output.
- Token tracking uses `usage_metadata` when available, falls back to `tiktoken` (`cl100k_base`).

### Conformal-Aware Tone Calibration
- The doctor agent now receives a `db_b_count` and a dedicated `conformal_status` prompt block.
- **DB-B present** (`db_b_count > 0`): moderate confidence is acceptable. Tone = "clear, supportive, action-oriented."
- **DB-B empty** (`db_b_count == 0`): tone must be **cautious and measured**. Explicitly forbids overconfident phrasing like "classic hallmark" or "this is exactly what we expect." Requires hedged language: "could be consistent with," "one possibility is."
- **Referral vs Diagnosis:** Even with DB-B present, we default to `referral` unless stability is very high (`stable >= 3`, `turn >= 4`). Diagnosis mode is intentionally conservative.

### Domain/Specialty Injection
- `DoctorAgent.__init__` accepts a `domain` parameter.
- The prompt includes `Medical domain: {domain}` in the diagnostic context.
- This keeps the LLM anchored to the correct specialist vocabulary without hardcoding examples for every possible body system.

### Inquiry Mode
- **Removed the "max 2 questions" limit.** The agent is explicitly instructed to ask **all** provided DB-B-targeted questions when they apply to different diseases.
- **Patient test personas** (`test_main.py`) now respond with numbered lists (`1.`, `2.`, `3.`) so multi-question turns are cleanly parsed by `ProfileProcessor`.

### Path Fix (Retained)
- Replaced `../data/vector_db` with `pathlib.Path(__file__).resolve().parent` module-relative paths.
- Deleted accidentally-created empty ChromaDBs at `~/Desktop/kSWE/data/vector_db/`.

## Open Questions
1. Does the removal of the max-2-question limit cause overly long doctor responses in some personas (e.g., verbose)?
2. Should we add a dynamic question cap (e.g., "ask all questions up to 5") instead of completely uncapped?
3. Does the conformal-aware tone difference actually show up in generated text, or does the model still over-hedge/over-confident despite the prompt?

## Next Session Focus
- **Tone validation**: Run A/B tests (DB-B present vs empty) to verify hedging language is generated correctly.
- **Response length audit**: Check if asking 4–5 questions in one turn produces readable, non-overwhelming output.

---
*Memory updated: 2026-04-16*
