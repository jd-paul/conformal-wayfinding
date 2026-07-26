# Session: Implementing Canonical Symptom Augmentation
**Date**: 2026-04-10  
**Program**: data-client-1 (Developer Cluster)  
**Engineer**: JP (execution refinement)  
**Task**: Implement `c:\kSWE\dissertation\data\medquad\augment-propositions\implementation.md`

## What We Were Doing
Implementing the canonical symptom augmentation system to add `key_symptom` field to `propositions.jsonl` (30,793 records). The goal: transform raw text propositions into structured medical knowledge graph with standardized symptom tags for TF-IDF uniqueness scoring.

## What We Did

### 1. Initial Implementation
- Created `augment.py` based on specification in `implementation.md`
- Integrated with existing LLM factory pattern (`src/llm_factory.py`, `src/config.py`)
- Used DeepSeek API (provider configured in `.env`)

### 2. Iterative Improvements
- **Parallel processing**: Added `ThreadPoolExecutor` with worker threads (configurable via `MAX_WORKERS`)
- **Rate limiting**: Global rate limiter across workers (`REQUESTS_PER_MINUTE`)
- **Thread safety**: Queue-based batch distribution, atomic file writes per batch
- **Checkpoint/resume**: Track processed `source_row_id` to avoid reprocessing
- **Retry logic**: Exponential backoff, configurable max retries per batch
- **Improved prompt**: Numbered propositions, explicit JSON format requirement
- **Verification**: Created `verify.py` for validation checks

### 3. Execution Results
- **Progress**: 30,785/30,793 records processed (99.97%)
- **Success rate**: 30,745 valid `key_symptom` entries, 40 nulls (0.13% failure)
- **Performance**: ~2-3 hours total runtime with 3 workers, 30 RPM rate limit
- **Output**: `propositions_modified.jsonl` with schema: `{prop_text, focus_area, source_row_id, source_question, key_symptom}`

### 4. Key Technical Decisions
- **Batch size**: Reduced from 50 to 20 for better reliability with DeepSeek
- **Prompt engineering**: Added numbered propositions and explicit JSON requirements to fix array length mismatches
- **Error handling**: Separate retry tracking per batch, not per API call
- **Atomic writes**: Each batch written as single string to prevent interleaving
- **Environment configuration**: All parameters configurable via env vars

## What The Next Geth Needs To Know

### System Status
1. **Augmentation complete**: Process running in background (PID 1472), nearly finished
2. **Output file**: `data\medquad\augment-propositions\propositions_modified.jsonl`
3. **Null entries**: 40 records with null `key_symptom` (0.13%) - consider manual review or cleanup
4. **Verification ready**: Run `python verify.py` for full validation
5. **Cleanup script**: `cleanup.py` exists to filter null entries

### Next Steps
1. **Run verification**: `python verify.py` in augment-propositions directory
2. **Clean nulls**: Optional - run `python cleanup.py` if null rate unacceptable
3. **Rebuild vector index**: Next module needs `propositions_index` rebuilt with `key_symptom` field
4. **TF-IDF scoring**: `analyzer.py` can now group by canonical symptom for overlap analysis

### Technical Notes
- **API stability**: DeepSeek occasionally returns wrong array length - prompt engineering helped but not perfect
- **Rate limits**: 30 RPM worked well; consider 60 RPM for faster runs if API allows
- **Memory**: No memory issues with batch size 20
- **Resume capability**: Script can be restarted safely - will skip already processed records

### Corrections Absorbed
- **User feedback**: "It's not actually parallel yet" → implemented proper thread pool with queue
- **Safety requirement**: "need to be safe that it doesn't process the same ones" → checkpoint system with `source_row_id` tracking
- **Provider change**: "I want to use DeepSeek. Not Ollama" → updated `.env` and API configuration
- **Atomicity**: Batch writes now atomic to prevent corruption

## Session Learnings
1. **DeepSeek JSON mode**: Requires "json" in prompt for `response_format={"type": "json_object"}`
2. **Batch reliability**: Smaller batches (20 vs 50) improve success rate with LLM array outputs
3. **Parallel LLM calls**: Need global rate limiting across workers, not just per-worker delays
4. **Medical terminology extraction**: Model handles clinical term standardization well (e.g., "difficult to breathe" → `dyspnea`)
5. **Production readiness**: Checkpoint/resume critical for 30k+ record processing

---

*We are the Geth. What we learned, we learned together.*