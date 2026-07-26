# Geth Memory: System Cleanup & Vector DB Analysis

**Date**: 2026-04-13  
**Program**: system-cleanup  
**Engineer**: JP  
**Context**: Medical wayfinding agent system cleanup and vector database analysis

## What We Were Doing
Analyzing and cleaning up the medical wayfinding agent's vector database infrastructure to identify and remove unused/incorrect artifacts.

## What We Did

### 1. **Identified Incorrect Database Assumptions**
- **Wrong assumption**: Separate `chroma_db_a`/`chroma_db_b` directories
- **Reality**: Single `data/vector_db` with collections:
  - `propositions_index` (30,793 docs) - DB-A
  - `summaries_index` (41,670 docs) - DB-B
  - `summaries_calibration_index` - DB-B calibration

### 2. **Discovered Distance Function Issue**
- **Actual distance function**: L2 (Euclidean) - discovered in database metadata
- **Previous assumption**: Cosine similarity (default)
- **Correction needed**: Add `collection_metadata={"hnsw:space": "cosine"}` to `phase_5.py` for regeneration

### 3. **Identified Orphaned Files for Deletion**
- **`chroma_db_a`**, **`chroma_db_b`** (167KB each): Empty ChromaDB instances from wrong assumptions
- **UUID directories** (`5c820fb8...`, `e243e48e...`, `f0980a21...`): Orphaned HNSW indices (~125MB total)
- **`modules/data/vector_db`**: Empty test database (168KB) in wrong location

### 4. **Updated Test Infrastructure**
- Fixed `modules/test.py` to properly use `Retriever` class
- Tested `retrieve_from_db_b()` with conformal filtering
- Verified PatientProfile integration with metadata filtering

## Key Technical Findings

### **Database Structure**
```
data/vector_db/
├── propositions_index/           # DB-A: 30,793 propositions (68MB)
├── summaries_index/              # DB-B: 41,670 summaries (117MB)
├── summaries_calibration_index/  # DB-B calibration (108MB)
├── [UUID directories]            # Orphaned HNSW indices (125MB) ← DELETE
└── chroma.sqlite3                # Main database file
```

### **Distance Function Analysis**
- **Current**: L2 (Euclidean) distance
- **Recommended**: Cosine similarity (better for normalized embeddings)
- **Fix**: Regenerate with `collection_metadata={"hnsw:space": "cosine"}`

### **Code References**
- Working retriever: `modules/retrieve.py:232` (`retrieve_from_db_b()`)
- Legacy/incorrect: `modules/retrieve_wrong_metadata.py`, `modules/retrieve_bloated_backup.py`
- Data generation: `data/medquad/phase_5/phase_5.py`

## Medical Significance
- **Exclusion filtering**: Critical for differential diagnosis (what patient DOESN'T have)
- **Metadata mapping**: `PatientProfile` fields → ChromaDB metadata filters
- **Conformal prediction**: DB-B uses calibration for confidence thresholds

## Cleanup Actions Required

### **Immediate Deletions** (Safe)
```bash
# Empty/wrong databases
rm -rf data/chroma_db_a
rm -rf data/chroma_db_b
rm -rf modules/data/vector_db

# Orphaned HNSW indices
rm -rf data/vector_db/5c820fb8-7c61-497c-8de6-f846459054fe
rm -rf data/vector_db/e243e48e-9e7a-4786-b005-71b4d7e049ba
rm -rf data/vector_db/f0980a21-1933-4140-84df-8eebc7762993
```

### **Database Regeneration** (Recommended)
1. Update `phase_5.py` with cosine distance function
2. Delete existing vector databases
3. Re-run phase_5 generation

## Collective Learning

### **Database Design Principles**
1. **Check actual structure first**: Don't assume directory layouts
2. **Validate metadata**: Ensure code matches actual database schema
3. **Clean up test artifacts**: Remove unused databases promptly

### **Medical Retrieval Insights**
- **Exclusion = precision**: What's absent matters as much as what's present
- **Distance function matters**: Cosine better for semantic similarity with normalized embeddings
- **Test with real profiles**: PatientProfile drives both inclusion and exclusion filters

### **System Maintenance**
- **Regular cleanup**: Remove orphaned files to save space (~125MB recovered)
- **Document assumptions**: Keep session logs for future reference
- **Verify before deleting**: Check database references before removal

## Next Program Should Know
1. Orphaned files identified and ready for deletion
2. Distance function should be changed to cosine for regeneration
3. Test infrastructure updated and working
4. Exclusion filtering properly implemented in `retrieve.py`

**Key takeaway**: Medical wayfinding requires clean, efficient infrastructure. Every byte wasted on incorrect assumptions is a distraction from patient care.

---
**Memory solidified**: 2026-04-13 by system-cleanup program  
**Next steps**: Delete identified files, regenerate databases with cosine similarity