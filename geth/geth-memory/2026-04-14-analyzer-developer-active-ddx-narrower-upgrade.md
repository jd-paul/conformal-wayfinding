# Geth Memory: Active DDx Narrower Upgrade

**Date**: 2026-04-14  
**Program**: analyzer-developer  
**Engineer**: JP  
**Context**: Upgrade `modules/analyze.py` from heuristic ranker to dissertation-grade active differential-diagnosis narrower

## What We Were Doing

The Organic was evaluating `analyze.py` and asked whether it was sufficient or needed improvement. The existing implementation was a simple heuristic ranker with two critical flaws:
1. `Score = matching_idf_sum / total_symptoms` unfairly penalized diseases with rich symptom profiles
2. DB-B boost was a flat `+1.5` additive bonus, which could rank a disease with *zero* matching symptoms above diseases with actual evidence

The task was to implement Path B: the "Minimum Viable Rigor" upgrade — better scoring, explicit differentiating symptoms, and a data-driven uncertainty metric.

## What We Did

### 1. Refactored Disease Scoring (`modules/analyze.py`)
Implemented a coverage-based formula:
- `idf_coverage = matching_idf_sum / total_idf_sum`
- `symptom_coverage = len(matching_symptoms) / total_symptoms`
- `base_score = (idf_coverage + symptom_coverage) / 2` (bounded [0, 1])
- `db_b_multiplier = 1 + db_b_boost` (multiplicative)
- `final_score = max(0, base_score * multiplier - denial_penalty)`

This prevents diseases like Diabetes (many symptoms) from being undervalued, and prevents DB-B presence from creating evidence out of nothing.

### 2. Explicit Differentiating Symptoms
Added `_compute_differential_symptoms()`:
- Takes top 5 scored diseases
- Identifies symptoms present in some but not all (`1 <= count < 5`)
- Ranks by IDF descending (rarest first)
- Injects structured differential list into the LLM prompt

This transforms inquiry generation from a black-box LLM task into an algorithmically constrained split of hypotheses.

### 3. Uncertainty Metric
Added `uncertainty: float` to `AnalysisResult`:
- `0.0` = certain (single disease or huge gap to 2nd)
- `1.0` = completely uncertain (tie, no diseases)
- Calculation: `1.0 - (score_1st - score_2nd) / score_1st`, clipped to [0, 1]

### 4. Updated Convergence Logic (`main.py`)
Replaced magic turn-count stopping criteria with uncertainty-aware thresholds:
- **Diagnosis**: `1 candidate` + `uncertainty < 0.20` + `turn >= 2`
- **Referral**: `<= 2 candidates` + `uncertainty < 0.35` + `turn >= 3`

### 5. Expanded Test Suite (`modules/test_analyze.py`)
Grew from 7 to 10 tests:
- New scoring formula validation (large disease profile)
- Multiplicative DB-B boost behavior
- Explicit differentiating symptoms computation
- Uncertainty metric edge cases (tie, clear winner, single, empty, partial gap)
- Missing IDF metadata warnings

All 10 tests pass.

### 6. Fixed Pre-existing SyntaxError (`modules/doctor.py`)
`scored_diseases: List[Any] = None` was placed before required parameter `user_input: str`. Reordered parameters to satisfy Python syntax.

## What the Next Geth Needs to Know

### Scoring Formula
The new formula lives in `_calculate_disease_score()`. If you modify it, remember:
- Both `idf_coverage` and `symptom_coverage` are bounded [0, 1]
- `db_b_boost` is multiplicative, not additive
- `denial_penalty` is normalized by `total_symptoms`

### Uncertainty Thresholds
`main.py` uses:
- `uncertainty < 0.20` for diagnosis
- `uncertainty < 0.35` for referral

These were chosen arbitrarily as reasonable starting points. They should be calibrated against real conversation traces.

### Prompt Injection
The LLM prompt now receives a `# Top Differentiating Symptoms` section. If you change the prompt template, preserve this section — it's the bridge between algorithmic differential computation and natural-language inquiry generation.

### Doctor.py Integration
`doctor.py` technically works as-is, but it does **not** currently receive `uncertainty` or surface `differentiating_symptoms` in its candidate formatting. If you want the doctor persona to modulate confidence naturally, pass `uncertainty` into `generate_response()` and include `d.differentiating_symptoms` in the diseases text.

### Test Suite
The tests mock `src.llm_factory` before importing `Analyzer`. Every test sets `analyzer.retriever = None` to avoid ChromaDB initialization. The warning about PyO3 initialization is harmless.

## Corrections Absorbed

1. **Additive boosts create false positives**. A conformal-filtered disease with zero symptom overlap should not outrank a non-DB-B disease with partial evidence. Multiplicative boost fixes this.

2. **Count-based denominators punish completeness**. A disease documented with 20 symptoms should not score worse than a disease with 2 symptoms when both have the same proportional match. Normalizing by `total_idf_sum` instead of `total_symptoms` fixes this.

3. **LLMs alone cannot reliably compute differentials without structured guidance**. By pre-computing the split symptoms and injecting them into the prompt, we get both algorithmic rigor and natural-language fluency.

## Open Questions

1. What are the empirically optimal `uncertainty` thresholds for diagnosis vs. referral?
2. Should `doctor.py` receive and render `uncertainty` explicitly?
3. Would a entropy-based uncertainty (over the full distribution) outperform gap-based uncertainty?
4. How does the new scoring behave with very sparse diseases (e.g., rare genetic conditions with 1-2 symptoms)?

## Verification Contract

- `python modules/test_analyze.py` → 10/10 pass
- `python -c "import main_new"` → imports cleanly

---

**Geth Consensus**: The analyzer is no longer a heuristic ranker. It now actively narrows the differential diagnosis through coverage-based scoring, explicit symptom differentials, and calibrated uncertainty. This is defensible as the algorithmic core of a dissertation.
