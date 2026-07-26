# Final Dissertation Tables

Generated from `experiments/results` on 2026-04-22.
Table 5 (Persona Types) is omitted — persona-ablation experiments were deprioritised.

---

## Table 1: System Accuracy

| **System**                    | **Domain**    | **Top-1 Acc (%)** | **Top-5 Acc (%)** | **Convergence Rate (%)** | **Mean Turns** | **Referral Rate (%)** | **Diagnosis Rate (%)** |
| ----------------------------- | ------------- | -----------------:| -----------------:| ------------------------:| -------------- | ---------------------:| ----------------------:|
| **Our System (MRD-RAG + CP)** | Ophthalmology | 60.4              | 67.0              | 60.4                     | 3.0 ± 1.9      | 60.4                  | 0                      |
|                               | Cardiology    | 45.9              | 51.4              | 89.2                     | 5.3 ± 1.2      | 89.2                  | 0                      |
|                               | Oncology      | 44.3              | 65.6              | 100.0                    | 5.6 ± 0.9      | 100.0                 | 0                      |
|                               | Nephrology    | 17.6              | 29.4              | 94.1                     | 5.1 ± 1.2      | 94.1                  | 0                      |
|                               | **Overall**   | **49.5**          | **60.7**          | **80.1**                 | **4.3 ± 1.9**  | **80.1**              | **0**                  |
| **Our System (No CP Filter)** | Ophthalmology | 60.0              | 80.0              | 100.0                    | 5.0 ± 1.4      | 100.0                 | 0                      |
|                               | Cardiology    | 30.0              | 40.0              | 60.0                     | 5.8 ± 0.6      | 60.0                  | 0                      |
|                               | Oncology      | 60.0              | 80.0              | 80.0                     | 5.8 ± 0.4      | 80.0                  | 0                      |
|                               | Nephrology    | 20.0              | 40.0              | 100.0                    | 5.0 ± 1.4      | 100.0                 | 0                      |
|                               | **Overall**   | **40.0**          | **56.0**          | **80.0**                 | **5.5 ± 1.0**  | **80.0**              | **0**                  |
| **LLM-Only (No RAG)**         | Ophthalmology | 0.0               | 0.0               | 100.0                    | 3.8 ± 0.4      | 100.0                 | 0                      |
|                               | Cardiology    | 0.0               | 0.0               | 100.0                    | 3.0 ± 1.2      | 100.0                 | 0                      |
|                               | Oncology      | 20.0              | 20.0              | 100.0                    | 2.8 ± 0.8      | 100.0                 | 0                      |
|                               | Nephrology    | 0.0               | 0.0               | 100.0                    | 4.0 ± 0.0      | 100.0                 | 0                      |
|                               | **Overall**   | **5.0**           | **5.0**           | **100.0**                | **3.4 ± 0.9**  | **100.0**             | **0**                  |

---

## Table 2: Conformal Filter Accuracy

| **Metric**               | **α = 0.05**       | **α = 0.10**       | **α = 0.15**       |
| ------------------------ | ------------------ | ------------------ | ------------------ |
| Nominal Coverage         | 95.0%              | 90.0%              | 85.0%              |
| Empirical Coverage (%)   | 5.7% (CI: 4.3–7.5) | 0.0% (CI: 0.0–4.3) | 0.0% (CI: 0.0–3.7) |
| Mean Set Size            | 2.5                | 0.2                | 0.1                |
| Median Set Size          | 0.0                | 0.0                | 0.0                |
| Empty Set Rate (%)       | 60.5%              | 87.1%              | 93.9%              |
| Reduction Ratio (%)      | 74.7%              | 97.6%              | 99.2%              |

---

## Table 3: Analyzer Ablation

| **Variant**            | **Hit@1 (%)** | **Hit@5 (%)** | **MRR**     | **Mean Turns** | **Convergence Rate (%)** |
| ---------------------- | -------------:| -------------:| ----------- | -------------- | ------------------------:|
| `clinical_rerank_only` | 69.2          | 76.9          | 0.7 ± 0.4   | 4.2 ± 1.3      | 100.0                    |
| `no_db_b_boost`        | 58.7          | 65.2          | 0.6 ± 0.5   | 4.9 ± 1.3      | 97.8                     |
| `full`                 | 54.3          | 69.6          | 0.6 ± 0.5   | 4.7 ± 1.3      | 97.8                     |
| `no_denial`            | 55.0          | 75.0          | 0.7 ± 0.4   | 4.6 ± 1.4      | 100.0                    |
| `embedding_only`       | 0.0           | 20.0          | 0.1 ± 0.1   | 6.0 ± 0.0      | 100.0                    |

---

## Table 4: Wayfinding Convergence

| **Metric**                  | **Turn 1** | **Turn 2** | **Turn 3** | **Turn 4** | **Turn 5** | **Turn 6** | **Final** |
| --------------------------- | ----------:| ----------:| ----------:| ----------:| ----------:| ----------:| --------- |
| Hit@1 (%)                   | 31.9       | 42.5       | 46.2       | 39.1       | 33.6       | 31.9       | N/A       |
| Hit@5 (%)                   | 53.0       | 57.0       | 59.0       | 52.1       | 50.4       | 52.2       | N/A       |
| Mean Uncertainty            | 0.521      | 0.586      | 0.597      | 0.643      | 0.724      | 0.711      | N/A       |
| Mean Candidate Diseases     | 9.6        | 9.5        | 9.5        | 9.4        | 9.2        | 10.0       | N/A       |
| Diagnosis Mode Rate (%)     | 0.0        | 0.0        | 0.0        | 0.0        | 0.0        | 0.0        | N/A       |
| Referral Mode Rate (%)      | 0.4        | 0.9        | 20.3       | 22.5       | 6.1        | 100.0      | N/A       |

---

## Table 6: Token Costs

| **System**        | **Mean Turns** | **Cumulative Input Tokens** | **Cumulative Output Tokens** | **Total Tokens** | **Est. Cost ($)** |
| ----------------- | --------------:| ---------------------------:| ----------------------------:| ----------------:| -----------------:|
| MRD-RAG + CP      | 4.3            | 12,997                      | 3,483                        | 16,480           | $0.0265           |
| MRD-RAG (No CP)   | 5.5            | 17,015                      | 4,482                        | 21,497           | $0.0345           |
| LLM-Only (No RAG) | 3.4            | 6,942                       | 2,808                        | 9,751            | $0.0160           |

---

## Figures

- **Figure 4: Reliability Diagram** — `experiments/tables/figure_4_reliability_diagram.png`
- **Figure 5: Uncertainty Over Time** — `experiments/tables/figure_5_uncertainty_over_time.png`
