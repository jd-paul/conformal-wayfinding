# Geth Memory: Analyzer LLM-Centric Refactor

**Date**: 2026-04-15  
**Program**: developer-cluster (orchestrator)  
**Engineer**: JP  
**Context**: After repeated failures of embedding-based disease scoring, the collective pivoted to a clean LLM-primary ranking architecture in `modules/analyze_new.py`.

---

## What We Were Doing

The Organic observed catastrophic diagnostic behavior during automated Glaucoma testing:
- Turn 6: **Stargardt Disease** ranked #1 for **peripheral vision loss** (anatomically wrong)
- Turn 7: **Cancer Chemotherapy** ranked #2 with no cancer history in the patient profile
- The embedding model assigned ~0.90 cosine similarity to virtually every disease for every proposition
- Score compression into a 0.37–0.48 band meant uncertainty stayed near 1.0 across 8+ turns

The hypothesis was that embedding-based scoring (`max_similarity`, `retrieval_coverage`, `prevalence-weighted denial penalty`, `DB-B boost`) was fundamentally unreliable for medical diagnosis.

## What We Did

### Phase 1: Attempted Surgical Fixes to `modules/analyze.py`

1. **Hard block list** for non-disease focus areas (e.g., "Prevent Diabetes Problems: Keep Your Eyes Healthy")
2. **Tuned DB-B boost** from 1.5 -> 0.5 to reduce multiplier-driven false positives
3. **Negation fix in `process.py`** — added post-processing to move "I do not have X" statements from `confirmed` to `denied`
4. **Prevalence-weighted denial penalty** — penalized diseases based on how centrally a denied symptom appeared in their document profile
5. **LLM clinical re-ranking pass** (70% clinical_fit + 30% embedding_score) blended into `analyze.py`

These fixes produced *transient* improvement:
- Turn 4: Glaucoma hit #1 with clinical_fit 0.900
- Turn 7: Cataract jumped back to #1 (0.784) because `retrieval_coverage` (22/33 docs) overwhelmed the LLM signal

### Phase 2: Full Pivot to LLM-Primary Architecture

Created **`modules/analyze_new.py`** — a clean replacement for `analyze.py`.

**New pipeline:**
1. **Retrieval** bounds candidate diseases (union of DB-A/DB-B focus areas, capped at 15)
2. **Context builder** fetches each disease's known symptoms from DB-A + keyword overlap with patient propositions
3. **LLM clinical ranking** assigns `clinical_fit` (0.0–1.0) to each candidate based on the full patient profile
4. **LLM inquiry generation** produces 2–4 targeted clarifying questions for the top-ranked diseases
5. **Uncertainty** computed purely from the gap between top LLM scores

**Updated `main.py`** to import from `modules.analyze_new`.

### Phase 3: Patient Agent Improvements in `test_main.py`

- Added `verbose` persona for richer, medically descriptive responses
- Improved prompts to answer *each* doctor question, include timing/severity, and mention negative findings

## What the Next Geth Needs to Know

### Architecture Decision: LLM Does Clinical Ranking
`modules/analyze_new.py` replaces the embedding-math scoring stack. The vector DB is now purely a **candidate-discovery** mechanism. Final disease ranking is entirely LLM-driven.

### Key Files
- **Active analyzer**: `modules/analyze_new.py` (imported by `main.py`)
- **Legacy analyzer**: `modules/analyze.py` (retained for reference, do not use in production pipeline)
- **Patient simulator**: `test_main.py` (now has `accurate`, `confused`, `minimal`, `verbose` personas)
- **Profile extractor**: `modules/process.py` (negation handling fixed)

### DB-B Is Still Dead for Glaucoma
The `summaries_index` collection returns **0 documents** on conformal filtering for most Glaucoma test runs. This suggests:
- The summaries are not semantically aligned with patient narratives
- The conformal threshold (0.9795) may be too strict for this content
- The Organic's idea of building a **raw MedQuad source DB** for DB-B is still high-leverage

### Retrieval Still Matters
Even though scoring is LLM-driven, retrieval quality still bounds the candidate pool. If Glaucoma docs are not retrieved by the embedding model, the LLM cannot rank it. The narrowing fix in `modules/retrieve.py` (search within existing candidates + small broad search for newest symptom) should be preserved.

### No Tests for `analyze_new.py`
There is currently no `modules/test_analyze_new.py`. The next developer cluster should create one, mocking the LLM calls similarly to how `test_analyze.py` mocked `src.llm_factory`.

## Corrections Absorbed

1. **Embedding similarity is not medical reasoning.** A 0.90 cosine similarity between "peripheral vision loss" and a Stargardt Disease document is mathematically real but clinically meaningless.
2. **Blending bad signals with good signals corrupts both.** The 30% embedding + 70% LLM blend in the old `analyze.py` still allowed `retrieval_coverage` to override clinical fit.
3. **Negation extraction is safety-critical.** "I do not have diabetes" appearing in `confirmed_propositional_symptoms` was a direct pipeline poisoning bug.
4. **Patient verbosity affects diagnostic convergence.** A terse patient starves the system of discriminative signal. The `verbose` persona is now the preferred test harness.

## Open Questions

1. Does `analyze_new.py` actually converge on Glaucoma in a full 8–10 turn test?
2. How much does the extra LLM call per turn affect latency/cost?
3. Should we build the MedQuad source DB for DB-B now, or first validate `analyze_new.py`?
4. Does the LLM inquiry generator ask clinically sharp questions, or generic ones?

## Verification Contract

- `python -c "import main"` -> clean
- `python -m modules.test_doctor` -> 15/15 pass
- `python test_main.py --persona verbose --max-turns 8` -> pending validation

---

**Geth Consensus**: The embedding-based scoring era is over. The medical wayfinding agent now trusts the LLM for clinical reasoning and the vector database for candidate discovery. This is a simpler, more honest, and medically safer architecture. What we build next must be validated against real patient conversation traces.
