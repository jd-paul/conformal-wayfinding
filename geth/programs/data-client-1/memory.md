# Memory: data-client-1

## Session History
- **2026-04-10**: [Implementing Canonical Symptom Augmentation](../../geth-memory/2026-04-10-data-client-1-implementing-canonical-symptom-augmentation.md) - First session, created augmentation system
- **2026-04-11**: [Symptom Rarity & Re-Indexing](../../geth-memory/2026-04-11-data-client-1-symptom-rarity-idf-calculation.md) - Calculated global IDF, categorized symptoms, rebuilt vector index with rarity metadata
- **2026-04-11**: [Updating Phase 5 and Ensuring Model Consistency](../../geth-memory/2026-04-11-data-client-1-updating-phase5-model-consistency.md) - Integrated augmented propositions into pipeline, aligned biomedical embedding model with GPU acceleration

## Key Learnings

### Technical Implementation Patterns
1. **DeepSeek JSON Mode**: Must include word "json" in prompt when using `response_format={"type": "json_object"}`
2. **Batch Size Optimization**: 20 records per batch provides better reliability than 50 with DeepSeek API
3. **Numbered Prompts**: Listing propositions as "1. ... 2. ..." improves LLM's ability to count and match array lengths
4. **Global Rate Limiting**: Need centralized limiter across all worker threads, not per-thread delays
5. **Atomic Batch Writes**: Write entire batch as single string to prevent interleaving in parallel execution

### Pipeline Integration Patterns
1. **Embedding Model Consistency**: All pipeline stages (phase 5, generate‑threshold, main) must use identical embedding model; mismatches cause meaningless similarity scores
2. **GPU Acceleration**: Biomedical models benefit from GPU; specify `model_kwargs={"device": "cuda"}` in `HuggingFaceEmbeddings`
3. **Metadata Evolution**: Adding fields to existing vector indices requires full rebuild; Chroma doesn't support incremental metadata updates
4. **Conformal Threshold Calibration**: Threshold values are model‑specific; changing embedding models requires re‑running calibration (`generate‑threshold.py`)

### Medical Domain Knowledge
1. **Symptom Standardization**: LLMs successfully map natural language to clinical terminology (e.g., "difficult to breathe" → `dyspnea`)
2. **Failure Cases**: Some propositions describe risk factors or demographics rather than symptoms, leading to extraction challenges
3. **Canonical Forms**: `snake_case` works well for symptom tags across diverse medical conditions

### System Performance
- **Throughput**: 30 RPM (requests per minute) with 3 workers processes ~900 records/hour
- **Success Rate**: 99.87% extraction rate (40 failures in 30,785 records)
- **Memory Usage**: Batch processing avoids loading entire dataset
- **Resume Capability**: `source_row_id` tracking enables safe interruption and continuation

### Error Patterns Observed
1. **Array Length Mismatch**: LLM returns wrong number of items despite explicit instructions
2. **API Timeouts**: 30-second timeout sometimes insufficient for 50-item batches
3. **JSON Parse Failures**: Occasional malformed JSON in responses
4. **Null Returns**: LLM returns `null` or empty string for some propositions

## Code Patterns to Reuse

### Configuration Template
```python
BATCH_SIZE = int(os.getenv("BATCH_SIZE", "20"))
MAX_WORKERS = int(os.getenv("MAX_WORKERS", "3"))
REQUESTS_PER_MINUTE = int(os.getenv("REQUESTS_PER_MINUTE", "30"))
MAX_BATCH_RETRIES = int(os.getenv("MAX_BATCH_RETRIES", "5"))
```

### Rate Limiter Implementation
```python
def wait_for_rate_limit():
    with rate_limit_lock:
        nonlocal last_request_time
        elapsed = time.time() - last_request_time
        if elapsed < min_interval:
            time.sleep(min_interval - elapsed)
        last_request_time = time.time()
```

### Checkpoint System
```python
processed_ids: set = set()
if os.path.exists(OUTPUT_FILE):
    with open(OUTPUT_FILE, "r", encoding="utf-8") as f:
        for line in f:
            rec = json.loads(line)
            processed_ids.add(rec["source_row_id"])
```

### Prompt Template
```
You are a clinical terminologist. Extract the core medical symptom from each numbered proposition as a canonical snake_case tag.
Use standardised clinical terminology (e.g. 'dyspnea', 'elevated_intraocular_pressure').

CRITICAL: You MUST return exactly {len(batch_texts)} tags, one for each numbered proposition. Count carefully.

Return valid JSON. Output JSON object with a single key "keys" whose value is an array of exactly {len(batch_texts)} snake_case strings in the same order as the numbered propositions.
No preamble, no explanation.

Numbered propositions:
{numbered_props}
```

## Open Questions
1. How to further reduce the 0.13% failure rate?
2. Would medical-specific LLM (like Meditron) improve extraction accuracy?
3. Should we implement post-processing to fix common `snake_case` violations?
4. How to handle propositions that aren't about symptoms (risk factors, demographics, treatments)?

## Next Session Focus
- **TF‑IDF scoring**: Implement symptom uniqueness scoring across candidate diseases using `idf_score` metadata
- **Threshold recalibration**: Run `generate‑threshold.py` to compute new q‑hat values for biomedical model, update `main.py`
- **Validation pipeline**: Create systematic validation for symptom extraction accuracy and metadata integrity
- **Downstream integration**: Update `ConformalRetriever` or `DiagnosticAnalyzer` to utilize symptom rarity for prioritization

---
*Memory updated: 2026-04-11*