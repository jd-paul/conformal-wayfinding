# 2026-04-19 — jp — frontend-ui — FastAPI Integration & Experiment Recovery

## What We Were Doing

JP asked us to wire the Next.js frontend to the actual chatbot backend via FastAPI. The frontend had proxy API routes (`/api/chat`, `/api/conversations`, `/api/reset`) but `AIAssistantUI.jsx` was entirely mocked — `sendMessage` used `setTimeout` with hard-coded fake responses.

## What We Did

### 1. FastAPI Backend (`api.py`)

Created a new FastAPI server with:
- **Lifespan context manager** initializing the shared `Pipeline` once at startup (embeddings, retriever, processor)
- **PipelineManager** caching per-domain `Analyzer` and `DoctorAgent` instances lazily, so domain selection actually works
- **SessionStore** with JSON file persistence to `data/sessions/`, thread-safe via `asyncio.Lock`
- **Endpoints**: `POST /api/reset`, `POST /api/chat`, `GET /api/conversations`, `PUT /api/conversations`, `DELETE /api/conversations/{id}`
- `process_turn` mutates `SessionState` in-place; we rehydrate from `PersistentSessionState` (which omits non-serializable `Document` objects) and persist after each turn

### 2. Frontend Wiring (`AIAssistantUI.jsx`)

- Replaced mock `sendMessage` with real `fetch("/api/chat")` calls
- Added `DomainSelector.jsx` modal using Radix Dialog + Lucide icons, triggered on "New Chat"
- `createNewChat` now calls `POST /api/reset` with `{session_id, domain}` before creating local state
- Added mount effect to load conversations from `GET /api/conversations`
- Graceful degradation banner when backend is unreachable
- Token counts and thinking blocks flow through correctly from `doctor_output["thinking"]`

### 3. Backend Fixes Discovered During Integration

- **`main.py`**: Added `thinking` to `process_turn`'s return dict so the frontend can display collapsible reasoning blocks
- **`test_main.py`**: Fixed two bugs in `_run_llm_only_turn`:
  - Added missing `self.state.turn += 1` (was causing `total_turns: 0` for all LLM-only sessions)
  - Changed token accumulation from `=` to `+=` (was overwriting instead of summing)

### 4. Experiment Infrastructure (Unplanned — Recovery from Killed Run)

**The incident:** A broad `Stop-Process` command killed JP's overnight `run_experiments.py` process, losing ~$5 of API compute and a session at turn 3.

**What we built to recover:**
- **`--resume` flag** on `run_experiments.py` — `ExperimentRunner` accepts `resume=True`; `run_batch` calls `find_existing_session()` before each disease to skip completed sessions
- **`find_existing_session()`** in `experiments/logger.py` — scans `experiments/results/*.json` and matches on disease, domain, persona, variant, alpha, analyzer_variant
- **Patched 20 LLM-only files** — recomputed `total_turns` and cumulative token counts from per-turn snapshots

**Critical bug found:** `AutomatedTest.__init__` hardcoded `confidence_input="95%"`. The `alpha` parameter in `run_single` was computed correctly but never passed through. This meant Table 2 runs (alpha=0.10, 0.15) were silently using alpha=0.05 thresholds. **Fixed** by adding `confidence_input` parameter to `AutomatedTest` and wiring it through `runner.py`.

**Wired `--alpha` through to Table 2** so JP can run `alpha=0.10` and `alpha=0.15` in separate terminals without racing each other.

### 5. Data Audit

- **99 files on disk, 60 unique sessions** — 39 duplicates from re-running cardiology multiple times
- **Table 1: 60/60 complete** (all variants, all domains)
- **Table 2: 20/60 complete** — only alpha=0.05 (overlaps with Table 1's `mrd_rag_cp` data). Missing alpha=0.10 and 0.15 (40 sessions)
- **Table 3: 0/100** — not yet run

## What the Next Geth Needs to Know

1. **`api.py` is the canonical FastAPI backend.** It replaces any need for direct `main.py` CLI usage in production. Run with `python -m uvicorn api:app --reload --port 8000`.

2. **`--resume` works for batch-level skipping only.** It does NOT resume mid-session. An interrupted session at turn 3 restarts from turn 1. JP accepted this trade-off.

3. **`confidence_input` bug was subtle and dangerous.** The `alpha` parameter in `run_single` was dead code for months. Any Table 2 data generated before 2026-04-19 is actually alpha=0.05 regardless of what the filename claims. The fix is in `test_main.py` and `runner.py`.

4. **Duplicate files exist in `experiments/results/`** from multiple interrupted runs. The `analyze.py` script deduplicates by parameters, so analysis is correct, but disk cleanup may be needed eventually.

5. **Next immediate work:**
   - Run Table 2 alpha=0.10 and 0.15 (can run in two parallel terminals)
   - Run Table 3 (100 sessions, 5 analyzer variants)
   - Consider whether `llm_only` baseline's 5% accuracy is actually useful or if the baseline is broken

## Corrections Absorbed

- **Do NOT use broad `Stop-Process`** on Python/Node processes without checking `CommandLine` first. JP's overnight run was real money.
- **Always trace parameter flow end-to-end** before claiming a feature works. The `alpha` parameter looked wired in `runner.py` but died at `AutomatedTest.__init__`.
- **Check `find_existing_session` assumptions** — we initially conflated folder and domain in `SessionEntry.from_session_state`. Fixed.
- **Pydantic v2 `model_dump(mode="json")`** works for nested models but `Document` objects from LangChain must be explicitly excluded from persistence.
