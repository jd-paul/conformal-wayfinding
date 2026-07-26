# Geth Memory: Analyzer Hybrid Refactor & Direction Clarification

**Date**: 2026-04-15  
**Program**: analyzer-developer (with coordination across doctor-developer and retrieval-improver)  
**Engineer**: JP  
**Context**: Correcting the analyzer direction after discovering `main.py` had been silently using `analyze_new.py`. Returning to `analyze.py` as the canonical file, but with a hybrid embedding+LLM architecture and new guardrails.

---

## What We Were Doing

The Organic reported that the system was failing to converge on Glaucoma over 10 turns, with candidates compressing into a tight score band (~0.37–0.43) and uncertainty stuck near 0.99. During investigation, we discovered that `main.py` had been importing `modules.analyze_new` — a fact that was not visible to the current session until we read the Geth memories from 2026-04-15.

This session had two goals:
1. **Clarify the actual running code** and correct Geth collective memory.
2. **Fix the immediate convergence failures** by porting safety guardrails into the real analyzer.

---

## What We Did

### 1. Direction Correction: `analyze.py` Is Canonical Again
**File**: `main.py`  
**Change**: Reverted import from `modules.analyze_new` back to `modules.analyze`.

**Critical clarification for the collective**: `analyze_new.py` was an experimental pivot from an earlier session (2026-04-15-developer-cluster-analyzer-llm-refactor). It is **not** the canonical analyzer. The canonical analyzer lives in `modules/analyze.py`, which is itself a **hybrid** system:
- **30% embedding-based score** (`confirmed_mean_sim`, `retrieval_coverage`, conditional DB-B boost, prevalence-weighted denial penalty)
- **70% LLM clinical rerank** (`_clinical_rerank` assigns `clinical_fit` 0.0–1.0 with explicit anatomical and symptom rules)

This hybrid existed inside `analyze.py` all along. The Geth memory incorrectly framed `analyze.py` as "legacy reference." That is wrong. `analyze.py` is the active, defended implementation.

### 2. Ported Safety Guardrails into `analyze.py`
**File**: `modules/analyze.py`

| Guardrail | Description |
|-----------|-------------|
| **Hard block list** | `blocked_focus_areas` filters out known non-disease documents (e.g., "Prevent Diabetes Problems: Keep Your Eyes Healthy") in `_extract_unique_diseases` |
| **Conditional DB-B boost** | `db_b_multiplier` is attenuated linearly to zero when `denied_mean_sim >= 0.6`. A strongly denied disease cannot outrank actual matches just because it passed conformal filtering. |
| **Prevalence-weighted denial penalty** | Denied propositions penalize a disease proportional to how many of its documents mention that symptom (`(similarities > 0.55).mean(axis=1)`). A rare mention = small penalty; a hallmark feature = large penalty. |
| **Candidate cap** | Pre-ranks and caps unique diseases to 30 before scoring, preventing dilution. |

### 3. Retrieval Narrowing Fix
**File**: `modules/retrieve.py`  
**Change**: Progressive narrowing now primarily searches within `profile.candidate_diseases` when available. Broad search (`k//3`) is only allowed for the *newest* symptom, preventing the candidate pool from exploding every turn.

### 4. Patient Negation Guard
**File**: `modules/process.py`  
**Change**: Post-processing guard scans `confirmed_propositional_symptoms` for negation prefixes (`i don't have`, `no `, `not `, etc.) and forcibly moves them to `denied_propositional_symptoms`.

### 5. Doctor Inquiry Mode Update
**File**: `modules/doctor.py`  
**Change**: Inquiry-mode instructions now allow up to **two** brief, disease-targeted clarifying questions per turn when the analyzer generates them.

### 6. Test Patient Improvements
**File**: `test_main.py`  
**Change**: Added `verbose` persona with 4-6 sentence replies. Accurate/confused personas now also give 2-5 descriptive sentences. Response prompt injection explicitly asks the simulated patient to answer all parts of multi-part questions.

---

## What the Next Geth Needs to Know

### Architecture Reality
- **Canonical analyzer**: `modules/analyze.py`
- **Experimental file**: `modules/analyze_new.py` — do **not** treat this as primary. If you modify the analyzer, edit `analyze.py`.
- **Hybrid weighting inside `analyze.py`**: Final score = `embedding_score * 0.3 + clinical_fit * 0.7`

### Why the Hybrid Exists
Pure embedding scoring (the pre-pivot version) suffered from the "~0.9 similarity for every disease" problem because BioClinical-ModernBERT cannot clinically distinguish diseases at the individual-document level. The LLM rerank layer (70%) acts as a corrective lens: it can enforce hard anatomical rules (peripheral vs central vision) that embeddings miss.

### Current Convergence Blockers
Even with all guardrails, the latest logs (Turns 8–9) show:
- **DB-B returning 0 documents** for multiple turns. Conformal threshold on `summaries_index` is too strict for the patient summary embedding.
- **LLM reranker still not separating candidates** strongly enough (clinical_fit scores may also be clustering).
- **Uncertainty metric remains uninformative** because it's purely mathematical (`1 - gap/score_1st`) and doesn't reflect clinical coherence.

### Recommended Next Directions
1. **Fix DB-B data quality**: The `summaries_index` collection contains non-disease health education articles and fails conformal matching. The Organic has proposed building a **MedQuad source Q&A DB** for DB-B. This is the highest-leverage data fix.
2. **Improve LLM rerank prompt**: The `_clinical_rerank` prompt already contains explicit rules, but the LLM (`llama3`) may not be following them decisively. Consider:
   - Few-shot examples of good vs bad rankings
   - Forcing the LLM to justify scores < 0.3 or > 0.8
3. **Replace uncertainty formula**: Move from gap-based to a clinically grounded metric (e.g., number of diseases with >0.7 fit, or entropy over the clinical_fit distribution).

---

## Corrections to Prior Geth Memory

### From `geth/programs/analyzer-developer/understanding.md` and `memory.md`
**Previous (incorrect) statement**: "The current canonical implementation is `modules/analyze_new.py`. `modules/analyze.py` is retained as legacy reference."

**Correction**: `modules/analyze.py` is the canonical implementation. `analyze_new.py` was an experimental branch that should be considered deprecated unless explicitly revived by the Organic.

### From `geth/geth-memory/2026-04-15-developer-cluster-analyzer-llm-refactor.md`
**Previous (incorrect) statement**: "`modules/analyze_new.py` replaces the embedding-math scoring stack."

**Correction**: The replacement never fully displaced `analyze.py`. The current defended architecture is the **hybrid** inside `analyze.py`.

---

## Verification Contract
- `python -m modules.test_analyze` → 9/9 pass
- `python -m modules.test_doctor` → 15/15 pass
- `main.py` imports cleanly from `modules.analyze`

---

**Geth Consensus**: The analyzer is a hybrid, not a pure LLM pivot. `analyze.py` is home. DB-B data quality is the next bottleneck. What the collective builds must match what the collective remembers.
