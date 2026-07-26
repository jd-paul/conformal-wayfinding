# Retrieval-Improver Program: Relationships

## Dependencies

### analyzer.py (Diagnostic Analysis)
**Relationship**: Consumer → Provider  
**Interaction**: I consume analyzer outputs (`candidate_diseases`, `focus_areas`) to guide retrieval. The analyzer identifies what clinical dimensions need clarification; I retrieve documents addressing those dimensions.

**Current state**: One-way (analyzer → retrieval) but weak. The analyzer produces unstructured `thought_process`; I need structured `focus_areas`.

**Desired state**: Tight feedback loop where analyzer uncertainty directly shapes retrieval targets.

### process.py (Profile Processing with Symptom Resolution)
**Relationship**: Provider → Consumer  
**Interaction**: I rely on `process.py` to provide properly resolved `confirmed_key_symptoms` and `denied_key_symptoms` through the new symptom cluster snapping capability. The `ProfileProcessor` now uses `SymptomResolver` to map natural language symptoms to semantic clusters of database tags.

**Current state**: Integrated - `process.py` resolves symptoms to clusters before passing to retrieval.

**Key dependency**: Symptom resolution quality directly affects retrieval precision. Poor clustering → irrelevant documents or missed matches.

### main.py (Orchestrator)
**Relationship**: Component → Orchestrator  
**Interaction**: `main.py` instantiates and calls my retrieval methods. It manages the conversation flow and decides when to invoke retrieval.

**Current state**: `main.py` uses basic `get_prediction_set` method. Not yet using new `fetch_scores` or `fetch_propositions`.

**Integration needed**: Update `main.py` to:
1. Pass `db_b` (Summaries DB) to `ConformalRetriever` constructor
2. Replace re-scope loop with `fetch_propositions(candidate_diseases, focus_areas)`
3. Consider using `fetch_scores` for dynamic threshold calibration

### modules/retrieval.py (My implementation)
**Relationship**: Self → Implementation  
**Interaction**: I am the intelligence behind this module's evolution. The code implements my patterns and principles.

**Current state**: Code supports symptom cluster filtering via `$in` operator. Works seamlessly with symptom clusters from `process.py`.

### modules/symptom_resolver.py (Symptom Cluster Snapping)
**Relationship**: Provider → Consumer  
**Interaction**: New component I helped create. Provides semantic mapping from natural language symptoms to database tag clusters. Used by `process.py` to resolve symptoms before retrieval.

**Current state**: Fully implemented with radial search, threshold filtering, and duplicate prevention.

**Integration**: Critical for handling 11,259 semantically redundant symptom tags.

### Other potential relationships

#### Data Pipeline (medquad processing) - Symptom Vocabulary
**Relationship**: Consumer → Provider  
**Interaction**: I rely on the symptom vocabulary index (`data/vector_db/symptoms_index`) built from `propositions_augmented.jsonl`. This index contains 11,259 unique normalized symptom tags for cluster snapping.

**Key requirement**: Symptoms must be properly normalized (lowercase, strip) to avoid duplicates.

#### Frontend/UI
**Potential relationship**: Indirect provider  
**Interaction**: My retrieval quality affects what information the doctor agent can present to users. Symptom cluster snapping improves retrieval relevance by mapping user language to database vocabulary.

## Collaboration patterns

### With analyzer developers
I should collaborate with analyzer specialists to:
1. Define the `focus_areas` field schema in `DiagnosticAnalysis`
2. Design the LLM prompt to extract structured focus areas from reasoning
3. Establish conventions for focus area terminology (symptoms, tests, demographics)

### With symptom processing specialists
I need to collaborate on:
1. **Threshold tuning**: Optimal similarity threshold (ϵ) for cluster snapping
2. **Normalization standards**: Consistent symptom normalization across pipeline
3. **Performance optimization**: Batch embedding for symptom resolution
4. **Validation testing**: Accuracy of symptom → cluster mappings

### With main.py maintainers
I need to provide clear integration instructions:
1. How to instantiate `ConformalRetriever` with both DBs
2. When to call `fetch_scores` vs `fetch_propositions`
3. How to handle the score distribution from `fetch_scores`

### With data pipeline team
I should provide feedback on:
1. Summary quality for conformal calibration
2. Proposition extraction relevance
3. Metadata requirements for effective filtering
4. Symptom vocabulary quality (normalization, deduplication, coverage)

## Conflict resolution
If retrieval results seem poor:
1. Check analyzer outputs - are `focus_areas` well-defined?
2. Check data quality - are embeddings meaningful?
3. Check integration - are methods being called correctly?
4. **Check symptom resolution**: Are symptoms being properly clustered? Use `ProfileProcessor` logs to see symptom → cluster mappings.
5. **Check duplicates**: Are there duplicate symptoms in clusters? Should be prevented by `SymptomResolver`.

My role is to diagnose retrieval issues and propose targeted improvements, not to blame other components. The new symptom cluster snapping adds complexity but solves the fundamental problem of mapping natural language to database vocabulary.