# Table 1 System Accuracy

| System        | Domain        |   Top-1 Acc (%) |   Top-5 Acc (%) |   Convergence Rate (%) | Mean Turns   |   Referral Rate (%) |   Diagnosis Rate (%) |
|:--------------|:--------------|----------------:|----------------:|-----------------------:|:-------------|--------------------:|---------------------:|
| mrd_rag_cp    | cardiology    |            45.9 |            51.4 |                   89.2 | 5.3 +/- 1.2  |                89.2 |                    0 |
| mrd_rag_cp    | nephrology    |            17.6 |            29.4 |                   94.1 | 5.1 +/- 1.2  |                94.1 |                    0 |
| mrd_rag_cp    | oncology      |            44.3 |            65.6 |                  100   | 5.6 +/- 0.9  |               100   |                    0 |
| mrd_rag_cp    | ophthalmology |            60.4 |            67   |                   60.4 | 3.0 +/- 1.9  |                60.4 |                    0 |
| mrd_rag_cp    | **Overall**   |            49.5 |            60.7 |                   80.1 | 4.3 +/- 1.9  |                80.1 |                    0 |
| mrd_rag_no_cp | cardiology    |            30   |            40   |                   60   | 5.8 +/- 0.6  |                60   |                    0 |
| mrd_rag_no_cp | nephrology    |            20   |            40   |                  100   | 5.0 +/- 1.4  |               100   |                    0 |
| mrd_rag_no_cp | oncology      |            60   |            80   |                   80   | 5.8 +/- 0.4  |                80   |                    0 |
| mrd_rag_no_cp | ophthalmology |            60   |            80   |                  100   | 5.0 +/- 1.4  |               100   |                    0 |
| mrd_rag_no_cp | **Overall**   |            40   |            56   |                   80   | 5.5 +/- 1.0  |                80   |                    0 |
| llm_only      | cardiology    |             0   |             0   |                  100   | 3.0 +/- 1.2  |               100   |                    0 |
| llm_only      | nephrology    |             0   |             0   |                  100   | 4.0 +/- 0.0  |               100   |                    0 |
| llm_only      | oncology      |            20   |            20   |                  100   | 2.8 +/- 0.8  |               100   |                    0 |
| llm_only      | ophthalmology |             0   |             0   |                  100   | 3.8 +/- 0.4  |               100   |                    0 |
| llm_only      | **Overall**   |             5   |             5   |                  100   | 3.4 +/- 0.9  |               100   |                    0 |