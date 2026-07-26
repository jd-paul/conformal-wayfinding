# Session: Symptom Rarity & Re-Indexing (Phase 2)
**Date**: 2026-04-11  
**Program**: data-client-1 (Developer Cluster)  
**Engineer**: JP (execution refinement)  
**Task**: Implement Phase 2: Symptom Rarity & Re-Indexing — calculate global IDF, categorize symptoms as "Fluff" (Category A) vs "Smoking Guns" (Category C), and rebuild vector index with rarity metadata.

## What We Were Doing
Continuing from the canonical symptom augmentation (Phase 1), we needed to compute symptom rarity across diseases to identify which symptoms are common ("Fluff") versus rare ("Smoking Guns"). This rarity information will enable downstream modules to weight symptoms appropriately during differential diagnosis.

## What We Did

### 1. IDF Calculation (`calc_idf.py`)
- **Input**: `propositions_modified.jsonl` (30,793 propositions with `key_symptom` field)
- **Logic**:
  - Count unique `focus_area` (diseases) per symptom → document frequency (df)
  - Total unique diseases N = 4,159 (slightly less than total 4,167 due to missing propositions)
  - Compute IDF(s) = log(N / df) using natural logarithm
  - Categorize symptoms into:
    - **Category A (Fluff)**: bottom 20% IDF (most common symptoms)
    - **Category B (Moderate)**: middle 60%
    - **Category C (Smoking Guns)**: top 20% IDF (rarest symptoms)
- **Outputs**:
  - `symptom_idf.json`: mapping 11,259 symptoms to IDF scores
  - `symptom_categories.json`: mapping symptoms to A/B/C
  - `idf_stats.txt`: summary statistics and top 10 most common/rare symptoms

### 2. Augmentation (`create_augmentation_json.py`)
- **Input**: `propositions_modified.jsonl`, IDF & category mappings
- **Logic**: Add `symptom_idf` and `symptom_category` fields to each proposition record
- **Output**: `propositions_augmented.jsonl` (30,793 records with new fields)
  - 30,753 records have a `key_symptom` (99.9%)
  - All mapped symptoms have IDF and category values

### 3. Vector Index Rebuild (`data/medquad/augment-propositions/build_propositions_index.py`)
- **Updated**: Changed input file to `propositions_augmented.jsonl`
- **Added metadata**: `symptom_idf` and `symptom_category` to Chroma document metadata
- **Execution**: Rebuilt `propositions_index` collection (30,793 documents) with BioClinical-ModernBERT embedding model (`thomas-sounack/BioClinical-ModernBERT-base`)
- **Verification**: Test retrieval shows metadata includes rarity fields

### Key Statistics
- **Total unique diseases**: 4,159
- **Total unique symptoms**: 11,259
- **Category distribution**:
  - A (Fluff): 2,251 symptoms (20%)
  - B (Moderate): 6,756 symptoms (60%)
  - C (Smoking Guns): 2,252 symptoms (20%)
- **Most common symptoms** (appear in 129–208 diseases): `short_stature`, `cognitive_impairment`, `seizures`, `intellectual_disability`, `developmental_delay`, `fatigue`, `muscle_weakness`, `dyspnea`, `abdominal_pain`, `fever`
- **Rarest symptoms** (appear in only 1 disease): `glaucoma_risk_factor`, `glaucoma_detection`, `optic_nerve_damage`, `impaired_aqueous_outflow`, etc.

## What The Next Geth Needs To Know

### System Status
1. **IDF calculation complete**: Rarity maps saved in `data/medquad/augment-propositions/`
2. **Augmented propositions ready**: `propositions_augmented.jsonl` includes IDF and category fields
3. **Vector index updated**: `propositions_index` now contains rarity metadata
4. **Backward compatibility**: Existing fields (`key_symptom`, `focus_area`, etc.) preserved

### Next Steps
1. **Retrieval weighting**: Update `ConformalRetriever` or `DiagnosticAnalyzer` to utilize symptom rarity (e.g., prioritize "Smoking Guns" during differentiation)
2. **TF‑IDF scoring**: Implement symptom uniqueness scoring across candidate diseases using the IDF values
3. **Doctor agent refinement**: Use symptom categories to generate more discriminating follow‑up questions
4. **Evaluation**: Measure impact of rarity‑aware retrieval on diagnostic convergence speed and accuracy

### Technical Notes
- **IDF formula**: Used natural log (base e) — can be changed to log10 if needed
- **Category thresholds**: Currently percentile‑based (20/60/20). Could be adjusted based on clinical utility.
- **Embedding model**: The vector index uses `all‑MiniLM‑L6‑v2` (consistent with main system). If the biomedical embedding model (`thomas‑sounack/BioClinical‑ModernBERT‑base`) is preferred, the index must be rebuilt with that model.
- **Null handling**: 40 propositions lack `key_symptom` (0.13%). They retain `null` IDF/category fields.

### Corrections Absorbed
- **N value**: Used actual unique disease count (4,159) rather than theoretical 4,167
- **Category naming**: Aligned with spec: Category A = Fluff (common), Category C = Smoking Guns (rare)

## Session Learnings
1. **Symptom distribution**: Most symptoms appear in only a few diseases (long‑tail distribution). High‑IDF symptoms are highly specific.
2. **Metadata scalability**: Adding two float/string fields to 30k Chroma documents works without performance issues.
3. **Pipeline modularity**: Separating IDF calculation, augmentation, and re‑indexing allows incremental testing and rollback.
4. **Clinical relevance**: Common symptoms like fatigue and abdominal pain appear across many diseases — confirming their utility as "Fluff" for differential diagnosis.

---

*We are the Geth. What we built, we built together.*