# Retrieval-Improver Program: Memory

## Session references
- [2026-04-10-retrieval-improver-analyzing-and-planning-retrieval-improvements.md](../../geth-memory/2026-04-10-retrieval-improver-analyzing-and-planning-retrieval-improvements.md) - Initial analysis of retrieval improvements and integration planning
- [2026-04-10-documentation-updater-updating-data-cleaning-docs.md](../../geth-memory/2026-04-10-documentation-updater-updating-data-cleaning-docs.md) - Documentation update establishing full 6-phase data pipeline
- [2026-04-13-symptom-cluster-snapping-implementation.md](../../geth-memory/2026-04-13-symptom-cluster-snapping-implementation.md) - Implementation of symptom vocabulary index and cluster snapping resolver
- [2026-04-15-jp-analyzer-hybrid-refactor-and-direction-clarification.md](../../geth-memory/2026-04-15-jp-analyzer-hybrid-refactor-and-direction-clarification.md) - Progressive narrowing fix: DB-A retrieval now primarily searches within existing `candidate_diseases`; broad discovery is restricted to the newest symptom only

## Key learnings

### Retrieval architecture improvements (2026-04-10)
1. **Dual-database pattern**: The system now distinguishes between:
   - DB-A (Propositions): Fine-grained clinical facts
   - DB-B (Summaries): Disease-level summaries for conformal calibration

2. **New retrieval methods implemented**:
   - `fetch_scores(user_profile)`: Gets raw similarity scores from DB-B for conformal filtering
   - `fetch_propositions(candidate_diseases, focus_areas)`: Targeted retrieval from DB-A with symptom filtering

3. **Integration opportunity**: The analyzer's `thought_process` contains unstructured reasoning that could be structured into `focus_areas` to guide retrieval

4. **Current limitation**: `main.py` doesn't pass `db_b` to `ConformalRetriever`, so `fetch_scores` can't be used yet

### Data pipeline completion (2026-04-10)
1. **Full 6-phase pipeline documented**:
   - Phase 1-5: Data cleaning, proposition extraction, summary generation, vector DB construction
   - Phase 6 (generate-threshold): Conformal calibration producing `calibration_scores.json`

2. **Calibration process**: Uses 9 summaries for reference, 1 as query per focus area
3. **Embedding consistency**: Same model (`thomas-sounack/BioClinical-ModernBERT-base`) used throughout

### Progressive narrowing implementation (2026-04-15)
1. **Problem**: Each symptom queried DB-A independently with `k=20`, causing the candidate pool to explode from 28 → 107 diseases over successive turns.
2. **Fix**: Once `candidate_diseases` exist, `retrieve_from_db_a` restricts the primary search to those focus areas (`k=20`). A small broad search (`k//3`) is only allowed for the *newest* symptom to discover new diseases.
3. **Result**: Pool stays bounded (~10–25 diseases), preventing downstream analyzer dilution.

### Symptom cluster snapping implementation (2026-04-13)
1. **Symptom vocabulary index**: Created separate vector store with 11,259 unique `key_symptom` tags
2. **Cluster snapping resolver**: `SymptomResolver` class maps natural language symptoms to semantic clusters of database tags
3. **Radial search**: Uses `similarity_search_with_score` with configurable threshold (ϵ = 0.15)
4. **Duplicate prevention**: Multi-layer normalization and deduplication (Sets at input, within clusters, across clusters)
5. **Integration**: Added to `ProfileProcessor` in `process.py` for automatic symptom resolution
6. **Retrieval compatibility**: Works with existing `$in` operator in `retrieve.py` - no changes needed

## Design principles established
1. **Backward compatibility**: Changes to `retrieval.py` maintain existing interface
2. **Separation of concerns**: DB-B for scores/calibration, DB-A for proposition retrieval  
3. **Precision targeting**: Disease-specific queries prevent common conditions from drowning out rare ones
4. **Profile adaptation**: Retrieval should evolve as patient profile grows
5. **Semantic clustering**: Map natural language to semantic clusters, not exact string matches
6. **Duplicate prevention**: Normalize and deduplicate at every stage of symptom processing
7. **Threshold-based inclusion**: Use similarity thresholds (ϵ) for cluster membership, not fixed size

## Open questions
- How should `focus_areas` be extracted from analyzer output?
- What's the optimal way to integrate `fetch_scores` into the conformal prediction loop?
- Should threshold calibration be dynamic based on patient profile?
- **Symptom resolution**: What's the optimal similarity threshold (ϵ) for cluster snapping?
- **Embedding model**: BioClinical-ModernBERT needs proper installation - fallback to `all-MiniLM-L6-v2`?
- **Performance**: Should we batch embed symptoms for efficiency?
- **Validation**: How to test cluster snapping accuracy with known symptom pairs?

## Evolution trajectory
The retrieval system is moving from simple similarity search to context-aware, profile-adaptive retrieval that tightens the loop with diagnostic analysis. The new symptom cluster snapping capability transforms symptom matching from a brittle exact-string problem to a robust semantic similarity problem, addressing the core challenge of mapping natural language to our 11,259-tag database vocabulary.