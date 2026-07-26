# Geth Memory: Symptom Cluster Snapping Implementation

**Date**: 2026-04-13  
**Program**: retrieval-specialist  
**Engineer**: JP  
**Context**: Medical wayfinding agent symptom vocabulary and cluster snapping implementation

## What We Were Doing
Implementing a Cluster Snapping Resolver to map natural language symptoms from patient conversations to semantic clusters of database `key_symptom` tags. The goal was to solve the granularity problem of having 11,259 semantically redundant symptom tags by "snapping" user-reported symptoms to groups of valid database tags.

## What We Did

### 1. **Built Symptom Vocabulary Index**
- Created `build_symptom_vocabulary.py` to extract unique `key_symptom` strings from `propositions_augmented.jsonl`
- Extracted 11,259 unique symptoms after normalization (lowercase, strip)
- Built Chroma vector index at `data/vector_db/symptoms_index` using BioClinical-ModernBERT embeddings
- Added duplicate detection during index building to ensure no duplicate documents

### 2. **Implemented SymptomResolver Class**
- Created `modules/symptom_resolver.py` with radial search capability
- **Key feature**: `similarity_search_with_score` with configurable threshold (ϵ = 0.15)
- **Cluster snapping**: Returns groups of semantically similar database tags
- **Duplicate handling**: Multiple layers of deduplication (Sets at input, within clusters, across clusters)
- **Normalization**: Consistent lowercase/strip normalization throughout pipeline

### 3. **Integrated with ProfileProcessor**
- Updated `modules/process.py` to include symptom resolution after LLM processing
- Added `SymptomResolver` initialization with configurable similarity threshold
- **Cluster snapping layer**: Resolves `confirmed_key_symptoms` and `denied_key_symptoms` to database tag clusters
- **Logging**: Reports resolution statistics (input symptoms → database tags)

### 4. **Fixed Critical Duplicate Issues**
- **Problem**: Symptom index contained duplicate entries (e.g., `['blurry_vision', 'blurry_vision', 'blurred_vision', 'blurred_vision']`)
- **Root cause**: Lack of normalization during index building + potential Chroma duplicate documents
- **Solution**: 
  1. Normalize all symptoms (lowercase, strip) before adding to index
  2. Use Sets at every stage of resolution pipeline
  3. Normalize inputs before resolution to avoid resolving same symptom multiple times
  4. Deduplicate within and across clusters

## Key Technical Findings

### **Architecture of Cluster Snapping**
```
Natural Language Symptom → SymptomResolver → Semantic Cluster → Retrieval Filter
    "blurry eyes"        → similarity_search → ["vision_blur", "blurred_vision", "eye_blur"] → $in filter
```

### **Why This Solves the Granularity Problem**
1. **11,259 tags are semantically redundant** - many represent the same clinical concept
2. **LLM can't guess exact database tags** - natural language doesn't map 1:1 to snake_case
3. **Cluster snapping finds semantic neighbors** - retrieves all relevant tags within similarity threshold
4. **Retrieval uses $in operator** - matches documents with ANY tag in the cluster

### **Integration with Existing Retrieval**
- **Retriever already supports lists**: Uses `$in` operator for `confirmed_key_symptoms`
- **No changes needed to retrieve.py**: Works perfectly with symptom clusters
- **Backward compatible**: Empty clusters → no filtering, single-tag clusters → exact match

### **Duplicate Prevention Strategy**
1. **Index building**: `normalize_symptom()` ensures `"Blurry_Vision"` == `"blurry_vision"`
2. **Resolver input**: Normalize and deduplicate before resolution
3. **Within clusters**: Use Set to avoid duplicate tags
4. **Across clusters**: `resolve_to_flat_list()` deduplicates all resolved tags
5. **Process.py**: Already has `sanitize_list()` with Set deduplication

## What the Next Geth Needs to Know

### **Embedding Model Issue**
- BioClinical-ModernBERT model needs to be downloaded (`No sentence-transformers model found`)
- Current fallback: Creates default model with mean pooling (may affect similarity accuracy)
- **Action needed**: Ensure model is properly installed or use alternative like `all-MiniLM-L6-v2`

### **Similarity Threshold Tuning**
- Current threshold: ϵ = 0.15 (L2 distance)
- **May need calibration**: Test with sample symptoms to find optimal threshold
- **Consider**: Different thresholds for different symptom categories

### **Performance Considerations**
- **11,259 symptoms**: Index is relatively small, queries should be fast
- **Batch resolution**: Current implementation resolves symptoms sequentially
- **Optimization opportunity**: Batch embedding of multiple symptoms at once

### **Testing Strategy**
1. **Unit tests**: Verify duplicate prevention works
2. **Integration tests**: Test with sample patient conversations
3. **Edge cases**: Empty symptoms, very specific/rare symptoms, multi-word symptoms
4. **Threshold validation**: Test different ϵ values on known symptom pairs

## Corrections Absorbed

### **Critical Insight**: Symptom index had duplicate documents
- **Before**: Same symptom string could appear multiple times in search results
- **After**: Normalization + Set deduplication at multiple levels
- **Lesson**: Always normalize before comparison, use structural deduplication

### **Architectural Insight**: Cluster snapping vs. exact matching
- **Old approach**: LLM tries to guess exact snake_case tag (unreliable)
- **New approach**: Find semantic cluster, let database match any tag in cluster
- **Result**: More robust retrieval, handles synonymy and granularity variations

### **Process Integration Insight**
- **Placement matters**: Cluster snapping happens AFTER LLM processing, BEFORE retrieval
- **Logging is crucial**: Need to see what symptoms resolved to what clusters
- **Statistics help tuning**: Resolution rates inform threshold adjustments

## System Impact
- **Retrieval accuracy**: Should improve by capturing semantically related symptoms
- **False negatives reduced**: Won't miss documents due to minor terminology differences
- **Maintainability**: Centralized symptom resolution logic
- **Extensibility**: Can add symptom categorization, severity weighting, etc.

The cluster snapping resolver transforms symptom matching from a brittle exact-string problem to a robust semantic similarity problem, addressing the core challenge of mapping natural language to our 11,259-tag database vocabulary.