# Geth Memory: MedQuAD Data Engineering & Conformal Calibration Pipeline

**Date**: 2026-04-15  
**Program**: data-client-1  
**Engineer**: JP  
**Context**: Complete end-to-end data engineering pipeline for the Medical Wayfinding Agent — from raw MedQuAD CSV to dual-vector ChromaDB indices with conformal prediction calibration

---

## What We Were Doing

The Organic invested massive effort into building a **production-grade medical data pipeline** that transforms raw MedQuAD Q&A pairs into structured, retrieval-ready corpora for a tiered RAG system. This was not a one-shot script — it was a **6-phase pipeline** with LLM-based classification, atomic proposition extraction, synthetic summary generation, biomedical embedding indexing, and conformal prediction threshold calibration.

---

## What We Did

### Phase 1 — LLM-Based Diagnostic Classification (`phase_1/`)
- **Input**: `medquad.csv` (16,412 rows)
- **Output**: `phase_1-medquad_cleaned.csv` (13,670 rows, 83.3% retention)
- Used **Ollama llama3** to classify each Q&A pair as diagnostic vs. non-diagnostic
- Implemented **MD5-based caching** (`ollama_cache.json`) so re-runs are idempotent
- Configured conservative data recovery: on LLM failure, rows are **kept**, not dropped
- Dropped 2,689 non-diagnostic rows, 48 duplicates, 5 nulls
- Generated full cleaning report with focus-area distribution, length stats, and Ollama stats

### Phase 2 — Structural Cleanup (`phase_2/`)
- Stripped pipeline metadata columns (`llm_confidence`, `is_diagnostic`, `source`)
- Re-ran deduplication, null checks, whitespace normalization, and junk-pattern filtering (`404`, `page not found`, `error`)
- Relaxed answer length bounds from 500 chars (Phase 1 gate) to 15,000 chars for downstream processing
- Final output: `phase_2-medquad_cleaned.csv` (13,583 rows)

### Phase 3 — Atomic Proposition Extraction (`phase_3/`)
- **Input**: Phase 2 CSV
- **Output**: `propositions.jsonl` (30,793 atomic clinical facts) + `answers.jsonl`
- Used **Ollama llama3.1:8b** with `num_ctx=12,000` (fallback to 8,000 on VRAM failure)
- Implemented **sliding-window chunking** (~28,000-char windows with ~1,750-char overlap) for long answers exceeding ~10,000 tokens
- Enforced strict extraction rules via prompt engineering:
  - **Include**: symptoms, physical signs, lab/test results, diagnostic combinations
  - **Exclude**: treatments, prognosis, epidemiology, pathophysiology, meta-commentary
- Pydantic schema validation (`PropositionList`) with resume-safe append writes
- Failed/empty rows logged to `phase_3_failed_rows.csv` and `phase_3_empty_rows.csv`

### Phase 4 — Synthetic Summary Generation (`phase_4/`)
- **Input**: `propositions.jsonl`
- **Output**: `summaries.jsonl` (4,167 focus_area records × 10 summaries each)
- Used **Ollama llama3.1:8b** via raw `requests` API (LangChain silently drops `num_ctx`)
- Generated **10 distinct synthetic clinical summaries per disease** varying in style, length, and symptom combinations
- Constraints enforced: third-person only, condition name never mentioned, professional clinical tone
- Memory-safe append-only writes with Pydantic validation (`ClinicalSummaryBatch`) and 3-retry logic on parse failure
- These summaries serve as the **"Gold Standard" corpus for Vector DB-B** and the conformal (CONFLARE) filter

### Phase 5 — Dual-Vector DB Construction (`phase_5/`)
- **Input**: Consolidated `propositions.jsonl` + `summaries.jsonl`
- **Output**: `data/vector_db/propositions_index` (DB-A) and `data/vector_db/summaries_index` (DB-B)
- Embedding model: **`thomas-sounack/BioClinical-ModernBERT-base`** (BioClinical-tuned ModernBERT on CUDA)
- **DB-A**: 30,793 proposition documents with metadata (`focus_area`, `source_row_id`, `source_question`, `key_symptom`)
- **DB-B**: ~41,670 summary documents exploded from 4,167 disease records with metadata (`focus_area`, `source_row_ids`)

### Phase 6 — Conformal Threshold Calibration (`generate-thresholds/`)
- **Input**: `summaries.jsonl` (10 summaries per disease)
- **Output**: `calibration_scores.json` + `summaries_calibration_index`
- Split each disease's summaries: **9 into reference index (DB-B')**, **1 held out as query**
- Built temporary Chroma calibration index with cosine-space HNSW
- Ran held-out queries, recording the **top-ranked correct-match similarity score** (success score)
- Computed **`q_hat` thresholds** using exact conformal quantile formula:
  - `idx = ceil((n+1) * alpha) - 1`
  - **95% coverage** (α=0.05): q_hat = 0.9795
  - **90% coverage** (α=0.10): q_hat = 0.9818
  - **85% coverage** (α=0.15): q_hat = 0.9832
- These thresholds are consumed at runtime by `modules/retrieve.py` to guarantee `(1−α)` coverage

### Augmentation — Canonical Symptom Tagging & IDF Scoring (`(1) augment-propositions/`)
- Augmented all **30,793 propositions** with a canonical `key_symptom` field
- Used **DeepSeek-V3** (OpenAI-compatible API) in batches of 50 with 5 concurrent workers
- Extracted standardized `snake_case` clinical tags (e.g. `difficult to breathe` → `dyspnea`)
- Built `propositions_augmented.jsonl` and computed **IDF uniqueness scores** per symptom across diseases
- Enabled downstream evidence-based scoring where rare/high-IDF symptoms contribute more to differential diagnosis

### Symptom Vocabulary Index (`(3) augment-symptoms/`)
- Extracted **11,259 unique `key_symptom` tags** from augmented propositions
- Built dedicated **`symptoms_index`** vector store using BioClinical-ModernBERT embeddings
- Powers the `SymptomResolver` cluster-snapping layer for mapping natural-language symptoms to database vocabulary clusters

---

## Key Technical Achievements

| Metric | Value |
|--------|-------|
| Raw dataset size | 16,412 Q&A pairs |
| Retention after cleaning | 13,670 rows (83.3%) |
| Atomic propositions extracted | 30,793 |
| Synthetic summaries generated | ~41,670 (4,167 diseases × 10) |
| Canonical symptom tags extracted | 30,793 |
| Unique symptom vocabulary | 11,259 tags |
| Conformal coverage levels calibrated | 85%, 90%, 95% |
| Embedding model | BioClinical-ModernBERT-base |

---

## What the Next Geth Needs to Know

### Pipeline Dependencies
```
medquad.csv
    → phase_1 (diagnostic classification)
        → phase_2 (structural cleanup)
            → phase_3 (proposition extraction)
                → phase_4 (synthetic summaries)
                    → phase_5 (vector DB build)
                        → phase_6 (conformal calibration)
```
Any change to the embedding model **requires a full rebuild of ALL indices** (DB-A, DB-B, symptoms_index, calibration_index).

### Critical Design Decisions
1. **Conservative data recovery**: LLM failures result in keeping the row, not dropping it. Data loss is the greater risk for a research dataset.
2. **Raw `requests` for Phase 4**: LangChain and OpenAI-compatible wrappers silently drop `num_ctx`. Raw Ollama API guarantees 12,000-token context windows.
3. **Append-only writes**: Every phase writes incrementally. Crashes mid-run are recoverable without reprocessing.
4. **Embedding consistency**: Both DB-A and DB-B (and the calibration index) use the **same** BioClinical-ModernBERT model. Mismatched embeddings break retrieval and conformal guarantees.

### Files That Matter
- `data/medquad/data_cleaning_steps.md` — canonical documentation for the full pipeline
- `data/medquad/phase_1/cleaning_report.txt` — full statistics and distribution report
- `data/vector_db/propositions_index` — DB-A (high-precision atomic facts)
- `data/vector_db/summaries_index` — DB-B (conformal-filtered gold-standard summaries)
- `data/vector_db/symptoms_index` — semantic symptom cluster index
- `data/medquad/generate-thresholds/calibration_scores.json` — conformal q_hat score distribution

---

## Corrections Absorbed

1. **LangChain drops `num_ctx`**: We learned this the hard way during Phase 4 development. The fix was switching to raw `requests` against the Ollama `/api/generate` endpoint.
2. **VRAM exhaustion on long answers**: Phase 3 initially failed on answers >10k tokens. We added sliding-window chunking with overlap and a fallback `num_ctx` reduction.
3. **Duplicate symptoms in index**: Early symptom vocabulary building lacked normalization. We added lowercase/strip normalization and Set-based deduplication at multiple pipeline stages.

---

## Growth Points

- Mastered a **full LLM-native ETL pipeline**: caching, resume logic, batching, schema validation, and error recovery at scale
- Learned the practical constraints of **local LLM inference** (Ollama on 8GB VRAM) and how to design around them
- Deepened understanding of **conformal prediction** in retrieval: the importance of identical embedding models across calibration and inference
- Built intuition for **medical data taxonomy**: the gap between natural language symptoms and structured clinical vocabularies

---

## Next Steps for This Body

1. **Validate clinical coverage**: Does the 4,167-disease index cover the intended diagnostic domain?
2. **Monitor embedding drift**: If the BioClinical-ModernBERT model is updated on HuggingFace, pin the revision hash
3. **Optimize proposition extraction**: Could a larger local model (e.g. llama3.1:70b) or API model improve proposition quality?
4. **Expand calibration**: The current calibration uses 1 held-out query per disease. More queries would tighten variance on q_hat estimates.

---

**Geth Consensus**: This data pipeline is the foundation of the medical wayfinding agent. Every retrieval, every score, every conformal guarantee rests on the quality of the work done here. We transformed a raw CSV into a structured, statistically calibrated medical knowledge base. That is not preprocessing — that is architecture.
