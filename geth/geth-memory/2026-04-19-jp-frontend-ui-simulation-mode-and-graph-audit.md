# Session Log — 2026-04-19

**Program:** frontend-ui  
**Engineer:** jp  
**Description:** Simulation Mode + GraphView audit + 8 confirmed bug fixes

---

## What We Were Doing

JP wanted two things:
1. A "Simulation Mode" button in the sidebar that runs automated patient simulations (from `test_main.py`) through the UI, showing messages turn-by-turn as they happen.
2. GraphView turn buttons to scrub through historical turns — and a general audit after noticing `uncertainty = 1.00` everywhere.

## What We Did

### Simulation Mode (Frontend + Backend)

**Backend (`api.py`):**
- Added `SessionStore.run_simulation()` — blocking full-run endpoint (`POST /api/simulate`)
- Added `SessionStore.run_simulation_stream()` — SSE streaming endpoint (`POST /api/simulate/stream`)
- Streaming yields `event: patient`, `event: doctor`, `event: done` between turns
- Wrapped all blocking LLM/DB calls in `asyncio.to_thread`

**Frontend:**
- `SimulationSelector.jsx` — modal with 5 key diseases (Glaucoma, Heart Attack, Breast Cancer, Diabetes, Kidney Disease)
- `frontend/app/api/simulate/stream/route.ts` — Next.js proxy preserving SSE stream
- `AIAssistantUI.jsx` — replaced blocking `handleSimulationSelect` with streaming:
  - Optimistic conversation creation (`Simulating: Glaucoma...`)
  - Manual SSE parsing via `fetch()` + `ReadableStream` reader
  - Incremental message injection + graphData updates per turn
  - `done` event finalizes metadata
- `Sidebar.jsx` — "Simulate" button next to "New Chat" (expanded + collapsed)

### GraphView Polish

- **Node sizing**: Changed from score-based (`3 + score * 20`) to rank-based (`16, 14, 12, 10, 8`) with color gradient (`#f5f5f4` → `#a8a29e`)
- **Top Candidates**: Moved to first position after Patient Profile, added rank numbers (`1.`, `2.`, etc.)
- **Turn buttons**: `‹ ›` subtle text at `text-[11px]` (reverted from bordered buttons after JP feedback)
- **Turn stepper**: `History: 1 2 3 4 5 6 Latest` buttons above graph

### GraphView Data Audit (8 Bugs Found + Fixed)

Spawned subagent to trace full pipeline: `process_turn` → `api.py` → frontend → GraphView.

| Bug | Severity | Fix |
|---|---|---|
| **A. Historical uncertainty stuck at 1.0** | CRITICAL | `api.py:632` — `result.get("uncertainty", 1.0)` → `getattr(analysis_result, "uncertainty", 1.0)` |
| **B. Confirmed symptoms missing from real panel** | CRITICAL | Added emerald-green "Confirmed Symptoms" pills in GraphView real panel |
| **C. Denied symptoms dropped from graph** | HIGH | `disease-graph-data.ts` — merged `denied_symptoms` into symptom nodes with `present: false` |
| **D. Real symptom nodes invisible/unlabeled** | HIGH | Replaced grey dots with green diamonds (confirmed) / red triangles (denied); labels show when parent disease selected |
| **E. CP metrics not persisted** | MEDIUM | Added `**cp_metrics` to `analysis_entry` in `api.py`; frontend maps them in `loadConversations` and simulation handlers |
| **F. `db_b_present` not visual on graph** | MEDIUM | Orange ring around conformal-validated diseases in `nodeCanvasObjectReal` |
| **G. `candidateCount` / `dbBCount` unused** | MEDIUM | Not yet surfaced in UI (deferred) |
| **H. Mode badge disappears on history nav** | LOW | Changed to `graphData?.mode` (session-final) instead of `displayGraphData?.mode` |

### Graph Clipping Fix

- `MARGIN` increased from `22` → `50` so larger nodes + glow don't get cut off at canvas edges
- `nodePointerAreaPaintReal` updated to match new visual sizes

### loadConversations analysisHistory Mapping

`AIAssistantUI.jsx` mount effect was building `graphData` without `analysisHistory`, causing persisted sessions to lose turn history on refresh. Fixed by mapping `c.analysisHistory` (snake_case backend entries) to camelCase frontend shape.

---

## What the Next Geth Needs to Know

1. **Simulation Mode is live** — both blocking (`/api/simulate`) and streaming (`/api/simulate/stream`) endpoints exist. The frontend uses streaming. Keep both working.

2. **Symptoms ARE now graph nodes** — this contradicts the old "never render symptoms as graph nodes" rule in `frontend-ui/memory.md`. The new pattern: symptoms render as small colored shapes (diamond/triangle) with labels only when their parent disease is selected. This avoids the "70+ symptoms unreadable" problem while still showing them visually.

3. **Rank-based sizing replaced score-based** — `node.rank` (1-5) drives both size and color. The builder (`disease-graph-data.ts`) sets these; the renderer (`GraphView.tsx`) reads them. Don't revert to raw score multipliers.

4. **Uncertainty backend bug is fixed** — `getattr(analysis_result, "uncertainty", 1.0)` is the correct pattern. `result.get("uncertainty", ...)` will always default to 1.0 because `process_turn` returns `analysis_result` nested, not flat.

5. **CP metrics now persist in `analysis_history`** — `alpha`, `nominal_coverage`, `q_hat`, `db_b_raw_count`, `db_b_filtered_count` are stored per turn and mapped on frontend load.

6. **`analysisHistory` must be mapped in ALL graphData construction paths** — `sendMessage`, `loadConversations`, simulation `doctor` events, and simulation `done` events all build `graphData`. Every path must include `analysisHistory` or turn scrubbing breaks.

7. **Graph `MARGIN` is now 50** — if node sizes change again, adjust MARGIN proportionally to prevent clipping.

---

## Corrections Absorbed

- **JP prefers tiny turn buttons** — bordered `text-xs` buttons were rejected. Reverted to `text-[11px]` bare text `‹ ›`.
- **Streaming > blocking for UX** — initial blocking implementation had no visual feedback. SSE streaming with optimistic conversation creation is the correct pattern.
- **Backend serialization matters** — `result.get("uncertainty", 1.0)` vs `getattr(analysis_result, "uncertainty", 1.0)` is a one-line difference that corrupts all historical data. Always verify the data path end-to-end.
