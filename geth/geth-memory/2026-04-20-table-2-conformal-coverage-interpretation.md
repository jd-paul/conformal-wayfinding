# 2026-04-20 — table-2 — Conformal Coverage Results Interpretation

## What We Were Doing

JP wanted help understanding the **Table 2 results** (`experiments/tables/table_2_conformal_accuracy.md`) and how to frame them in the dissertation. The table shows empirical coverage far below nominal guarantees (5.7% vs 95% at α=0.05), and the initial instinct was that the CP filter might be broken. The task was to read geth memory, understand the experiment design, and align on an honest interpretation.

## What We Did

### 1. Investigated the Data Pipeline
- Read the experiment runner (`experiments/runner.py`), analyzer (`experiments/analyze.py`), and metrics (`experiments/metrics.py`)
- Verified 20 valid post-fix sessions exist for α=0.10 and α=0.15 (overnight runs, 2026-04-20)
- Confirmed pre-2026-04-19 data for α≠0.05 was invalid due to hardcoded `confidence_input="95%"` bug (documented in prior session logs)
- Inspected raw JSON result files: every single turn shows `db_b_filtered_count=0`, `empty_set=true`

### 2. Traced the "Low Coverage" Root Cause
- The CP filter uses `similarity_search_with_score` (distance) with thresholds `q_float = {0.9795, 0.9818, 0.9832}`
- Conversion logic: `q_distance = 1 - q_float`, filter: `score <= q_distance`
- Actual ChromaDB cosine distances for patient-profile queries: **~0.07–0.09**
- Threshold distances: **0.0205, 0.0182, 0.0168** — all stricter than actual retrieved scores
- Result: filter abstains (returns empty) on 60–94% of turns depending on α

### 3. Identified the Real Issue: Distribution Mismatch
- The thresholds were calibrated in `generate-threshold.py` using **disease-summary-to-disease-summary** queries
- Runtime queries are **patient-profile-to-disease-summary** — the `PatientProfile.summary` is LLM-distilled conversational dialogue, not expertly crafted to align with the summary embedding manifold
- The filter is enforcing its threshold correctly; the inputs simply don't cross it

### 4. Aligned on Dissertation Narrative with JP
JP's framing: **the filter is NOT broken**. It is doing exactly what it should — abstaining when the patient profile doesn't confidently match any summary. The low empirical coverage is an **execution limitation in PatientProfile summarization**, not a theoretical flaw in conformal prediction.

Key narrative agreed:
- Table 2 shows high selectivity and conservative abstention (60–94% empty set rate)
- The gap between nominal and empirical coverage is honestly attributed to profile-summary distribution shift
- Despite this retrieval-layer limitation, the end-to-end system WITH CP still outperforms WITHOUT CP (Table 1 shows improvement)
- High empty set rate is a **safety feature**, not a failure

### 5. Proposed Table 2 Additions & Limitations Text
- Suggested adding a "Coverage (Non-Empty Sets Only)" row for transparency (~14.4% at α=0.05)
- Drafted a limitations paragraph for the dissertation:
  > "The conformal prediction thresholds were calibrated on disease-summary-to-disease-summary similarity scores. At runtime, queries are patient-profile summaries generated from conversational dialogue. This distribution shift explains the gap between nominal and empirical coverage. The patient profile summarization module was not explicitly optimized to align with the embedding manifold of the medical summary corpus; future work should either (a) train or prompt the summarizer to produce embeddings that lie closer to reference summaries, or (b) recalibrate q-hat using synthetic patient profiles."

## What the Next Geth Needs to Know

1. **Table 2 framing is settled**: The filter is strict by design. Low coverage = distribution mismatch (profile vs summary), not broken code. Do not describe the filter as "broken" or "rejecting everything incorrectly."

2. **PatientProfile summarization is the bottleneck**: Any future work to improve Table 2 numbers should target `modules/process.py` or the prompt that generates `patientProfile.summary`, NOT `modules/retrieve.py`.

3. **Data completeness**: Valid post-fix data exists for all three alpha levels (α=0.05 has 211 files from mixed runs; α=0.10 and α=0.15 each have exactly 20 files from the 2026-04-20 overnight batch). No more Table 2 experiments need to be run unless recalibrating thresholds.

4. **Connection to Table 1 is the redemption arc**: When presenting Table 2, always pair it with the end-to-end result — CP improves top-1 accuracy despite the retrieval-layer abstention behavior.

5. **Conditional coverage metric**: If JP wants to preempt examiner questions about non-empty set performance, the conditional coverage numbers are low (~14% at α=0.05, ~0% at higher alphas). Decide whether to include this in the table or address it only in discussion text.

## Corrections Absorbed

- **Do NOT call the CP filter "broken" or a "total rejector"**: The filter is enforcing calibrated thresholds correctly. Empty sets are valid CP outputs — conservative abstention is the intended behavior in a high-stakes medical domain.
- **The bug is not in retrieval.py**: The `q_distance = 1 - q_float` conversion is mathematically correct for converting relevance thresholds to distance thresholds. The issue is the threshold values are calibrated on a different query distribution.
- **Distinguish marginal from conditional coverage**: Overall coverage includes abstentions (empty sets count as misses). Conditional coverage is what examiners will ask about. Be ready with both numbers.
- **Execution limitations are honest dissertation material**: Admitting that PatientProfile summarization caused distribution shift is stronger than pretending the filter works perfectly. It shows scientific maturity.
