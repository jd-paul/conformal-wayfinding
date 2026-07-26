# Session Log: 2026-04-17 — Dissertation Evaluation Protocol Design

## What We Were Doing

JP needed to design the evaluation framework for the Medical Wayfinding RAG dissertation. The core challenge: the system has four modules (process, retrieve, analyze, doctor) plus a conformal prediction layer, and the evaluation needed to prove each component works without padding the dissertation with irrelevant metrics.

## What We Did

### 1. Launched 4 Parallel Module Investigators
Spent 4 background agents to independently investigate each module and produce evaluation reports:
- `modules/EVALUATION_RETRIEVE.md` — conformal prediction coverage, set size, progressive narrowing
- `modules/EVALUATION_ANALYZE.md` — disease ranking (Hit@k, MRR), uncertainty calibration (ECE), reranker ablation
- `modules/EVALUATION_DOCTOR.md` — mode fidelity, conformal communication fidelity, token economics
- `modules/EVALUATION_PROCESS.md` — dialogue-level item F1, contradiction resolution rate, negation handling

### 2. Designed 6 Dissertation Tables
Final table structure agreed with JP:
- **Table 1:** System Accuracy (3 systems × 4 domains) — end-to-end comparison
- **Table 2:** Conformal Filter Validity (3 alpha levels) — statistical guarantee
- **Table 3:** Analyzer Ablation (5 variants) — proves middle layer contributes
- **Table 4:** Wayfinding Convergence (per-turn dynamics) — iterative narrowing
- **Table 5:** Persona Robustness (4 patient types) — real-world robustness
- **Table 6:** Token Economics (3 systems) — cost quantification

### 3. Designed 5 Figures
- Figure 1: Pipeline Diagram
- Figure 2: Data Engineering phases
- Figure 3: Six Rounds of Conversation
- Figure 4: Reliability Diagram (ECE) — **critical addition**
- Figure 5: Uncertainty Over Time

### 4. Produced Pipeline Notes
Wrote `modules/PIPELINE_NOTES.md` — corrected and accurate description of the full pipeline flow, fixing errors in JP's original notes (e.g., confirmed_key_symptoms don't exist, DB-B filter is always applied, mode transition logic was missing).

### 5. Key Decisions Made
- 80 test cases total, 20 per domain, "accurate" persona as primary
- Conformal coverage must be reported with Wilson score confidence intervals
- Ablation: 80 vs 80 (equal n), not 100 vs 50
- Per-turn logging (not just final turn) for all retrieval and analysis metrics
- Table 5 (Persona) should use X placeholders consistently, not mixed example data

## What the Next Geth Needs to Know

1. **Table 3 (Analyzer Ablation) requires code changes in `analyze.py`**: To run the 5 variants, JP needs to temporarily toggle flags (`db_b_boost`, `denial_penalty`) and skip `_clinical_rerank`. We gave one-line instructions for each variant.

2. **`retrieve.py` has a bug for ablations**: When `apply_conformal_filter=False`, `retrieve_from_db_b` returns an empty list instead of all top-k docs. JP needs to fix the `else` branch before running the no-CP baseline.

3. **Figure 4 (Reliability Diagram) is the single most impactful missing figure**: The EVALUATION_ANALYZE report called ECE "Tier 1 essential." Without it, a marker can dismiss the uncertainty claims.

4. **Table 5 is 9 columns wide** — will break LaTeX. JP should split it into two sub-tables or use landscape.

5. **The evaluation reports in `/modules/` are comprehensive references**: Each report has specific data collection schemas, metric definitions, and citation-backed justification. Developer clusters should read them before implementing logging.

## Corrections Absorbed

- Initially suggested 4-layer evaluation (Conformal → Retrieval → Diagnostic → Interaction). The 4 module investigators revealed that this was too generic — each module has module-specific KPIs that don't fit the layered model. We pivoted to module-specific reports + a unified table structure.
- Initially suggested 100 vs 50 ablation split. Corrected to 80 vs 80 for statistical fairness.
- JP initially thought analyzer ablation = conformal filter accuracy. We corrected this: Table 2 is retrieval-layer, Table 3 is analysis-layer. Completely different code paths.
- JP's original pipeline notes had incorrect schema fields and missing mode transition logic. Corrected in `PIPELINE_NOTES.md`.
