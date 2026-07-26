# 2026-04-19 — jp — frontend-ui — Conformal CP Metrics and Graph Polish

## What We Were Doing

JP wanted the frontend to properly showcase the pipeline's core differentiator — **Conformal Prediction (CP)** — and fix lingering UI polish issues in the GraphView. Specifically:
1. Expose CP metrics (alpha, q-hat, coverage, raw/filtered counts) in the API and GraphView
2. Let users choose conformal coverage (95%/90%/85%) at session creation
3. Fix a hover-glitch loop caused by long disease names wrapping in the detail panel
4. Move uncertainty from turn header to patient profile section
5. Replace "Matching Symptoms" with "Unique Symptoms" (symptoms no other top candidate shares)
6. Make patient→disease link thickness and node size clearly reflect disease score tiers

## What We Did

### Backend (`api.py`)
- `PipelineManager` cache key changed from `(domain)` → `(domain, confidence_input)` so pipelines are built per unique confidence level
- `POST /api/reset` accepts `confidence_input` (default "95%"), stores it in `PersistentSessionState` and `ConversationMeta`
- `POST /api/chat` returns new CP fields: `alpha`, `nominal_coverage`, `q_hat`, `db_b_raw_count`, `db_b_filtered_count`
- `GET /api/conversations` exposes `confidenceInput` on each conversation
- Fixed `SessionEntry.from_session_state()` to preserve `confidence_input` across rehydration
- Fixed `analysis_entry` ordering bug where `scored_diseases` was used before definition

### Frontend — New Chat Flow
- `DomainSelector.jsx` converted to a two-step dialog:
  1. Select medical domain
  2. Select conformal coverage (95% / 90% / 85%) with descriptions
- `AIAssistantUI.jsx` passes selected confidence to `/api/reset`, stores it in conversation state, includes CP fields in `graphData`
- `Header.jsx` shows a `CP 95%` badge next to the domain badge

### Frontend — GraphView Polish
- **Uncertainty moved to Patient Profile**: removed from turn header, now appears as a color-coded badge (`σ 0.42`) in the patient detail panel
- **Long disease name fix**: added `truncate whitespace-nowrap overflow-hidden` to all disease name elements (turn header, disease panel, top candidates list, mock panel). Evidence summary capped at 3 lines with `line-clamp-3`. This eliminates the layout-shift → hover-change → layout-shift loop.
- **Unique Symptoms**: computed via `useMemo` by filtering `matching_symptoms` against all other top candidates' matching symptoms. Replaced the "Matching Symptoms" section. Shows italic placeholder when none are unique.
- **CP metrics panel**: added to patient profile section showing Filter setting, Alpha, Nominal Coverage, q-hat threshold, and DB-B filtered/raw counts

### Frontend — Tiered Graph Sizing
Implemented a three-tier visual system for node size and link thickness:
- **≥ 0.70** (strong): large node, thick line, heavy physics mass
- **0.40 – 0.70** (moderate): medium node, medium line
- **< 0.40** (weak): small node, thin line

Values chosen so a 0.75 disease is visually distinct from a 0.45 disease without making everything oversized.

**`disease-graph-data.ts`:**
- Link value: tiered — strong=10+, moderate=5-9, weak=2
- Physics `val`: tiered — strong=12+, moderate=6-11, weak=3-5

**`GraphView.tsx` canvas renderer:**
- Node `baseR`: tiered — strong ~11-13px, moderate ~7-8px, weak ~4-6px

### Type Safety
- `graph-types.ts` extended with `confidenceInput`, `alpha`, `nominalCoverage`, `qHat`, `dbBRawCount`, `dbBFilteredCount`, plus `TurnSnapshot` and `analysisHistory` support

## What the Next Geth Needs to Know

- **PipelineManager now caches per (domain, confidence)** — if you add more confidence levels, just pass them through; no other backend changes needed
- **The two-step DomainSelector pattern is established** — if JP wants more session-start options (e.g., max turns, persona), extend the same step-based dialog
- **GraphView detail panel is stable** — truncation rules prevent layout shift. Any new text elements should follow the same `truncate whitespace-nowrap` pattern
- **Tiered sizing is explicit** — if JP wants different thresholds (e.g., 0.60 instead of 0.70), change the `>= 0.70` and `>= 0.40` checks in both `disease-graph-data.ts` and `GraphView.tsx`
- **Unique symptoms are frontend-computed** — no backend schema change needed. They derive from `matching_symptoms` across top candidates
- **Symptoms are still NOT rendered as graph nodes** in real mode — the detail panel is the correct place for them

## Corrections Absorbed

- **Do NOT use huge multipliers** (`* 20`) for graph sizing — makes everything oversized and loses subtlety. Tiered piecewise functions with moderate absolute sizes are the correct pattern.
- **Score is NOT a percentage** — when using it for sizing, use the raw float. The UI can still display percentages for readability.
- **Python parameter naming matters** — renaming `confidence_input` to `default_confidence_input` in `PipelineManager.__init__` broke the `lifespan` call. Always grep for all call sites when renaming constructor params.
- **Preserve existing fields in models** — when adding `confidence_input` to `PersistentSessionState`, my StrReplaceFile accidentally removed `analysis_history` because I matched the wrong anchor block. Always read the full target block before replacing.
