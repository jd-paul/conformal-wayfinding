# Memory: analyzer-developer

## Session History
- **2026-04-14**: [Active DDx Narrower Upgrade](../../geth-memory/2026-04-14-analyzer-developer-active-ddx-narrower-upgrade.md) - Replaced heuristic scoring with coverage-based formula, added explicit differentiating symptoms, exported uncertainty metric, expanded tests from 7 to 10
- **2026-04-15 (AM)**: [Analyzer LLM-Centric Refactor](../../geth-memory/2026-04-15-developer-cluster-analyzer-llm-refactor.md) - Embedding-based scoring repeatedly failed (Stargardt #1 for peripheral vision loss, Cancer Chemotherapy #2 with no cancer history). Pivoted to pure LLM clinical ranking in `modules/analyze_new.py`. `main.py` updated to use new analyzer.
- **2026-04-15 (PM)**: [Analyzer Hybrid Refactor & Direction Clarification](../../geth-memory/2026-04-15-jp-analyzer-hybrid-refactor-and-direction-clarification.md) - **CORRECTION**: `main.py` switched back to `modules/analyze.py`. `analyze.py` contains a hybrid architecture (30% embedding score + 70% LLM clinical rerank) with new guardrails: hard block list, conditional DB-B boost, prevalence-weighted denial penalty, and candidate cap. `analyze_new.py` is experimental/deprecated.
- **2026-04-16**: [DB-B Convergence, Specialty Selection & Uncertainty Refactor](../../geth-memory/2026-04-16-jp-client-1-db-b-convergence-specialty-and-uncertainty-refactor.md) - Composite uncertainty replaced gap-based metric. Domain-configurable specialty personas added. Differentiators scoped to DB-B only. Inquiry cap raised to 10.
- **2026-04-18**: [Convergence Logic Refactor & Test Optimization](../../geth-memory/2026-04-18-jp-client-1-convergence-test-optimization.md) - Added DB-A-aware convergence branches (leader stability + gap stability). Diagnosed uncertainty formula flaws (DB-B cliff, score plateau, relative gap distortion). Fixed double embedding load. Optimized test_main.py patient prompt.

## Key Learnings

### Embedding Scoring Is a Supporting Signal, Not Primary
1. **BioClinical-ModernBERT has weak disease-level discrimination.** ~0.90 cosine similarity for unrelated diseases means embeddings alone cannot reliably rank candidates.
2. **Coverage ratios reward the wrong thing** when used as a primary signal. Diseases with smaller profiles (Bietti: 4 docs) get higher `retrieval_coverage` than rich profiles (Glaucoma: 21 docs).
3. **Blending works when weights are right.** The current `analyze.py` uses `final_score = embedding_score * 0.3 + clinical_fit * 0.7`. The 70% LLM clinical rerank is strong enough to override embedding noise while still using embedding coverage as a useful secondary signal.
4. **Guardrails on embeddings are necessary and effective.** Conditional DB-B boost (attenuated by denied similarity) and prevalence-weighted denial penalty prevent the worst embedding failures from poisoning the blended score.

### The Hybrid Architecture (Current)
1. **Retrieval bounds + LLM reasoning is valid.** The vector DB finds candidate diseases; the LLM evaluates clinical fit. This is a standard modern RAG pattern.
2. **Keyword overlap is enough for context building.** We do not need embeddings to match patient propositions to disease symptoms — simple keyword overlap + the LLM's medical knowledge suffices for building the candidate context.
3. **Specialty personas are superior to generic rules.** Hardcoding eye-specific examples hurt non-eye cases; fully generic prompts lacked sharpness. Configurable domain personas (ophthalmologist, cardiologist, etc.) give the best of both worlds.
4. **Two LLM calls per turn is acceptable.** One for clinical ranking, one for inquiry generation. The cost/latency increase is justified by the accuracy improvement.
5. **Canonical file is `modules/analyze.py`.** It is a hybrid, not pure embedding. `modules/analyze_new.py` was an experimental branch and should be considered deprecated unless the Organic explicitly revives it.

### Differential Computation
1. **Set-difference over top-N**: Computing `symptom ∈ some candidates but not all` is simple, fast, and clinically interpretable
2. **IDF-ranked differentials**: Rarer symptoms are more discriminative; ordering differentials by `idf_score` prioritizes high-value splits
3. **Scope differentiators to DB-B when possible**: When the conformal filter has identified high-confidence candidates, differentiating among *them* produces more actionable questions than differentiating against the full top-5
4. **Prompt injection works**: Feeding pre-computed differentials into the LLM prompt constrains inquiry generation without removing fluency

### Uncertainty Quantification (Composite, Post-2026-04-16)
1. **Gap alone is dangerous.** A single candidate with score 0.05 produced uncertainty 0.0 (false certainty). Two candidates at 0.95/0.90 produced uncertainty 0.95 (false panic).
2. **Composite uncertainty is safer and more calibrated:**
   - `gap_uncertainty * 0.5` — is there a clear leader?
   - `top_uncertainty * 0.3` — does anything actually fit well?
   - `viable_uncertainty * 0.2` — how many diseases are still plausible?
   - `×0.7` bonus when DB-B matches
3. **Meaningful examples:**
   - Single candidate at 0.05 → ~0.285 (appropriately cautious)
   - Two candidates at 0.95/0.90 → ~0.11 (confident both fit well)
   - Leader 0.80 + 6 viable runners-up → ~0.47 (crowded field)
4. **Empty set = max uncertainty**: When no diseases score positively, uncertainty should be `1.0` to force continued inquiry
5. **KNOWN FLAWS (2026-04-18 diagnosed, not yet fixed):**
   - **DB-B cliff:** The `×0.7` multiplier creates a 0.20 swing when DB-B drops to 0, even if DB-A evidence strengthens. This caused Glaucoma uncertainty to *increase* from 0.456 → 0.644 after confirming classic symptoms.
   - **Score plateau:** With 15/15 proposition matches, Glaucoma stayed at 0.746 across 4 turns. The scoring formula does not reward additional confirming evidence.
   - **Relative gap distortion:** `(first-second)/first` reports a 0.198 absolute gap as 73.5% uncertainty because the score is compressed in [0.55, 0.80].
   - **Viable signal maxed:** `(viable_count-1)*0.25` hits 1.0 at 5 candidates and stays there, providing no differentiation between 5 and 15 viable diseases.
   - **Proposed rewrite (deferred until post-testing):** Scaled absolute gap, normalized entropy, proposition-coverage signal, leader-stability discount, information-density floor, softer DB-B taper.

### Testing Patterns
1. **Mock before import**: `src.llm_factory` must be patched before `analyze` is imported
2. **Disable retriever in tests**: Setting `analyzer.retriever = None` avoids ChromaDB/PyO3 initialization noise
3. **Tests for `analyze.py`** pass (9/9). The hybrid + composite uncertainty path is validated.

## Code Patterns to Reuse

### LLM Clinical Ranking Prompt Structure
```python
specialty_context = DOMAIN_CONFIG[domain]["specialty_prompt"]  # or auto-detect
prompt = f"""
{specialty_context}

# Patient
Confirmed symptoms: ...
Denied symptoms: ...

# Candidate Diseases
{Disease: X, Known symptoms: ..., Matching: ..., Denied: ...}

# Task
For EACH disease, assign clinical_fit (0.0-1.0).
CRITICAL: Explicitly cross-check DENIED symptoms against hallmark features of EACH disease.
If a hallmark is denied, the disease MUST score 0.0-0.3.
Return JSON: {{"rankings": [...]}}
"""
```

### Composite Uncertainty Calculation
```python
gap = (first - second) / first
gap_uncertainty = max(0.0, min(1.0, 1.0 - gap))
top_uncertainty = max(0.0, min(1.0, 1.0 - first))
viable_count = len([d for d in scored_diseases if d.score > 0.2])
viable_uncertainty = max(0.0, min(1.0, (viable_count - 1) * 0.25))
composite = gap_uncertainty * 0.5 + top_uncertainty * 0.3 + viable_uncertainty * 0.2
if db_b_documents:
    composite *= 0.7
return composite
```

## Open Questions
1. Should we build the raw MedQuad source DB to resurrect DB-B usefulness? (DB-B still often returns 0 for valid presentations.)
2. Should we delete `analyze_new.py` now that `analyze.py` is confirmed canonical again?
3. Does the fast-track referral threshold (`score > 0.75`, `uncertainty < 0.35`) generalize cleanly across all 5 domains?

## Next Session Focus
- **Evaluation pipeline**: Benchmark diagnostic accuracy and convergence speed across all 5 configured domains
- **DB-B revival**: Investigate why the conformal filter frequently returns 0 even for classic presentations
- **Uncertainty refactor**: Implement the proposed formula rewrite (scaled absolute gap, entropy, coverage, stability discount) once testing phase validates the current convergence branches

---
*Memory updated: 2026-04-18*
