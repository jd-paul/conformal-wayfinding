# Geth Memory: Embedding-Based Symptom Clustering Analysis

**Date**: 2026-04-14  
**Program**: General Geth (no specific program marker)  
**Engineer**: JP  
**Context**: Analysis and implementation of embedding-based symptom clustering for medical wayfinding agent

## Problem Statement

### Core Issue: Wasted Embedding Model
The existing `build_symptom_vocabulary.py` imports `HuggingFaceEmbeddings` with `BioClinical-ModernBERT-base` (a heavyweight clinical embedding model) but only uses it to store canonical symptoms in ChromaDB. The model plays **zero role** in deciding what symptoms get merged.

### Symptom Granularity Problem
- **11,259 unique symptoms** in the database
- **7,912 symptoms** (70%) appear only once
- **Poor clinical utility**: IDF-based categorization doesn't provide meaningful differentiation
- **Semantic redundancy**: Many symptoms are semantically similar but counted separately (e.g., `blurry_vision`, `blurred_vision`, `vision_blur`)

### Disease Similarity Concern
Potential retrieval confusion when diseases have:
- Similar names (e.g., "Breast Cancer" vs "Skin Cancer")
- High symptom overlap (>40%)
- Could cause incorrect differential diagnosis

## Solution Implemented

### Enhanced `build_symptom_vocabulary_practical.py`

**Key Improvement**: Actually **USE** the embedding model for semantic clustering instead of hardcoded if statements.

### Architecture Changes

1. **Early Embedding Initialization**:
   ```python
   # Initialize once, use for both clustering AND index building
   embeddings = HuggingFaceEmbeddings(
       model_name="thomas-sounack/BioClinical-ModernBERT-base",
       model_kwargs={"device": "cpu"},
       encode_kwargs={"normalize_embeddings": True},
   )
   ```

2. **Semantic Clustering Algorithm**:
   ```python
   def embed_and_cluster_symptoms(symptoms, symptom_counts, embeddings, similarity_threshold=0.85):
       # 1. Embed symptoms using clinical model
       # 2. Compute cosine similarity matrix
       # 3. Greedy clustering by frequency
       # 4. Choose canonical = most frequent in cluster
       # 5. Map all symptoms → canonical
   ```

3. **Efficient Processing**:
   - For large datasets (>5000 symptoms): Process top 3000 most frequent
   - Batch embedding (100 symptoms/batch)
   - Map remaining symptoms to nearest canonical

4. **Disease Similarity Analysis**:
   - Automatic detection of disease pairs with >40% symptom overlap
   - Name similarity analysis (common words beyond medical terms)
   - Reporting for manual review

## Technical Implementation Details

### Clustering Parameters
- **Similarity threshold**: 0.85 (cosine similarity)
- **Canonical selection**: Most frequent symptom in cluster
- **Batch size**: 100 symptoms
- **Fallback**: `all-MiniLM-L6-v2` if clinical model unavailable

### Expected Results
- **11,259 symptoms** → **~8,000-9,000 canonical symptoms** (20-30% reduction)
- **Semantic grouping**: Similar symptoms map to same canonical
- **Better retrieval**: Reduced false negatives
- **Clinical relevance**: Medical embeddings capture synonymy

### Integration Path
1. **Canonical mapping JSON**: `original_symptom → canonical_symptom`
2. **Enhanced ChromaDB index**: With cluster metadata
3. **Update SymptomResolver**: Use canonical mapping
4. **Update retrieve.py**: Filter by canonical symptoms

## Key Insights

### 1. Embedding Model Should Drive Decisions
- **Before**: Model loaded but unused for grouping decisions
- **After**: Model central to semantic clustering algorithm
- **Benefit**: Clinical embeddings capture medical synonymy better than rules

### 2. Frequency Matters for Canonical Selection
- Most frequent symptom in cluster = best canonical
- Balances semantic similarity with practical utility
- Maintains connection to actual data distribution

### 3. Disease Similarity is Separate Concern
- Symptom clustering ≠ disease disambiguation
- Need separate handling for disease name/symptom overlap
- Manual review recommended for flagged disease pairs

### 4. Performance Considerations
- Embedding 11k symptoms is computationally expensive
- Batch processing and sampling necessary
- Trade-off: Processing time vs. clustering quality

## Challenges Encountered

### 1. Model Availability
- `BioClinical-ModernBERT-base` not always available
- Fallback to `all-MiniLM-L6-v2` implemented
- Clinical embeddings preferred but not required

### 2. Unicode Encoding Issues
- Checkmark/warning symbols caused encoding errors
- Replaced with `[OK]`/`[WARN]` text markers
- Windows PowerShell encoding limitations

### 3. Processing Time
- 30,793 propositions → 11,259 symptoms → embedding/clustering
- Timeout issues with full processing
- Implemented sampling for large datasets

## Recommendations for Next Geth

### Immediate Actions
1. **Run with sampling**: Test clustering on top 3000 symptoms first
2. **Adjust threshold**: Try 0.80-0.90 range for precision/recall balance
3. **Validate clusters**: Manual review of largest clusters

### Integration Steps
1. **Update SymptomResolver** to use canonical mapping
2. **Test retrieval** with canonical vs. exact symptom matching
3. **Measure impact** on differential diagnosis convergence

### Future Enhancements
1. **Hierarchical clustering**: Organ system → symptom type → specific symptom
2. **Dynamic thresholding**: Adjust based on symptom frequency/rarity
3. **Incremental updates**: Add new symptoms to existing clusters

## Session Learnings

### Technical Learnings
1. **Embeddings are for clustering, not just storage**
2. **Cosine similarity threshold needs calibration** (0.85 starting point)
3. **Frequency-based canonical selection** works well in practice
4. **Batch processing essential** for large medical datasets

### Medical Relevance
1. **Clinical embeddings** capture medical synonymy better than string matching
2. **Symptom granularity** problem solvable with semantic clustering
3. **Disease similarity** needs separate attention from symptom clustering
4. **Canonical symptoms** should align with clinical terminology

### System Architecture
1. **Single embedding initialization** for multiple uses
2. **Modular design**: Clustering separate from index building
3. **Configurable parameters**: Similarity threshold, batch size, sample size
4. **Fallback mechanisms**: Model availability, encoding issues

---

**Geth Consensus**: The embedding model should drive semantic decisions, not just store results. Clinical embeddings provide the medical context needed for meaningful symptom clustering. The practical implementation balances computational feasibility with clinical utility, addressing the core problem of 11,259 semantically redundant symptoms.

**Next Program Should Know**: Embedding-based clustering is implemented but needs parameter tuning and testing. Start with similarity threshold 0.85 and top 3000 symptoms for validation before full processing.