# frontend-ui — Memory

## Institutional Knowledge

- **Do NOT kill running processes** — JP explicitly guards against this. A broad `Stop-Process` killed a $5 overnight experiment run. Always check `Get-WmiObject Win32_Process` for Python/Node processes before any process management.
- **Trace parameter flow end-to-end** before claiming a feature works. The `alpha` parameter in `runner.py` looked wired but died at `AutomatedTest.__init__` because `confidence_input` was hardcoded to `"95%"`.
- **JP prefers visual references** — screenshots of Kimi, Gemini, v0 App are the fastest way to align on styling. Text descriptions are secondary.
- **The composer must stay transparent** — JP rejected multiple attempts to add stone backgrounds back. `backdrop-blur` only.
- **Sidebar is a plain panel, not a card** — `rounded-2xl border` on the sidebar was rejected. Only the main chat area and floating elements (composer, nodebar) get cards.
- **Hook order matters** — `ChatPane.jsx` had a hooks bug from conditional return (`if (!conversation) return null;`) placed between hooks. Always put all hooks before any early returns.
- **Stable graph data is sacred** — `react-force-graph-2d` re-initializes its simulation when `graphData` changes, causing camera zoom jumps and nodes flying around. Build data ONCE with `useMemo` deps limited to `[graphData]` and control visibility via canvas renderers reading a ref. Never include `selectedDiseaseId` in the graph data `useMemo`.
- **Symptoms as selective graph nodes** — symptoms render as small colored shapes (green diamond = confirmed, red triangle = denied) with labels only when their parent disease is selected. This avoids the "70+ unreadable" problem while preserving visual diagnostic encoding. Hidden symptoms have tiny hit-areas so they don't block mouse clicks.
- **Do not add drag-to-resize to sidebars** — JP rejected a `splitRatio` + resize handle as "weird" and "accidental." Fixed-width toggles (`w-80` ↔ `w-[28rem]`) are the correct pattern.
- **Disease graph colors** — default `stone-100` (`#f5f5f4`), selected = **Claude orange** (`#D97757`). Patient node also turns orange when selected.
- **Graph border/physics must scale with container** — rectangular bounds (`dims.w/2`, `dims.h/2`) are correct. Fixed `BOX_SIZE` breaks resizing when the sidebar is widened.
- **Mock and real modes share the same container/physics** — the ONLY differences are data source, node/link colors, and detail panel content. Env var: `NEXT_PUBLIC_MOCK_GRAPH=true`.
- **Text truncation prevents layout-shift loops** — disease names, evidence summaries, and candidate names in the detail panel must never wrap. Use `truncate whitespace-nowrap` with `max-w` constraints, or `line-clamp-3` for paragraphs. A wrapping text element expands the flex panel, shrinks the graph, moves the mouse off the hovered node, collapses the text, and loops.
- **Rank-based sizing over score-based** — disease nodes use `rank` (1-5) to determine size (`16, 14, 12, 10, 8`) and color (`#f5f5f4` → `#a8a29e`). This makes ranking visually obvious without oversizing high-scoring nodes. Raw score still drives link thickness.
- **Two-step selector pattern** — `DomainSelector.jsx` uses a step-based dialog (domain → confidence). Reused for `SimulationSelector.jsx` (disease selection).
- **Simulation Mode streaming** — `POST /api/simulate/stream` returns SSE events (`patient`, `doctor`, `done`). Frontend uses `fetch()` + `ReadableStream` reader, NOT `EventSource` (only supports GET). Optimistic conversation creation is required for visual feedback.
- **`analysisHistory` must be mapped in every graphData path** — `loadConversations`, `sendMessage`, and simulation handlers all build `graphData`. Missing `analysisHistory` causes turn scrubbing to break on refresh.
- **Score is NOT a percentage for sizing** — use raw float values for canvas/renderer calculations. The UI can display `Math.round(score * 100)` for readability.

## Session History

- **2026-04-18** — Kimi style adoption: dark-only, rounded everything, floating composer, bordered main card, stripped `dark:` prefixes
- **2026-04-19 (morning)** — Backend integration: token counters, domain badges, dynamic padding, thinking persistence, composer text clear fix
- **2026-04-19 (afternoon)** — Polish + Nodebar: sidebar sort fix, unbounded assistant messages, Gemini-style thinking UI, mock backend mode, composer transparency, Nodebar scaffolding
- **2026-04-19 (evening)** — Graph visualization: 5 UI explorations, hybrid Canvas force graph, Nodebar integration, Patient Profile detail panel, zoom elimination, responsive boundary, width toggle, split-pane removal
- **2026-04-19 (night)** — Graph backend integration: extended `api.py` ChatResponse, real `scoredDiseases` wired into GraphView, `buildForceGraphNodesFromData`, turn header, mock mode toggle (`NEXT_PUBLIC_MOCK_GRAPH`), animation reset fix, patient node orange on select
- **2026-04-19 (late night)** — Conformal CP metrics + graph polish: two-step confidence selector (95%/90%/85%), CP metrics panel (alpha, q-hat, coverage, raw/filtered counts), uncertainty moved to patient profile, text truncation fix for layout-shift loop, unique symptoms replacing matching symptoms, tiered node/link sizing (strong/moderate/weak)
- **2026-04-19 (wind-down session)** — Full FastAPI integration complete:
  - `api.py` created with session persistence, domain-aware pipeline cache, all proxy endpoints
  - `AIAssistantUI.jsx` wired to real backend: `sendMessage` calls `/api/chat`, `createNewChat` shows `DomainSelector` then calls `/api/reset`, mount loads `/api/conversations`
  - `main.py` `process_turn` now returns `thinking` for frontend display
  - `test_main.py` fixed LLM-only `total_turns=0` bug and token accumulation bug
  - `run_experiments.py` and `runner.py` wired `--alpha` through Table 2, fixed `AutomatedTest` ignoring `confidence_input`
  - `--resume` flag implemented for batch-level session skipping
  - Data audit: 99 files, 60 unique, 39 duplicates. Table 1 complete. Table 2 missing alpha 0.10/0.15. Table 3 not started.

## Known Issues / Debt

- Mobile layout for Nodebar is `hidden lg:flex` — no mobile story yet
- `ChartNetwork` icon briefly existed before JP switched to chevrons
- Patient Profile `ruled_out_diseases` exists in schema but backend analyzer doesn't populate it yet — frontend handles it gracefully (collapsed section, hidden if empty)
- Real-mode graph fallback (no data yet) shows mock diseases with real renderer — acceptable but could show a cleaner placeholder
- History stepper exists in GraphView but `analysisHistory` accumulation in `AIAssistantUI.jsx` must be preserved across all graph data updates

## Standard References

- New retrieval module → `modules/retrieval.py`
- New analysis module → `modules/analyzer.py`
- New doctor agent → `modules/doctor.py`
- New configuration → `src/config.py`
- New frontend component → `frontend/components/ui/button.tsx`
- Graph visualization → `frontend/components/GraphView.tsx`
- Nodebar → `frontend/components/Nodebar.jsx`
- Domain + confidence selector → `frontend/components/DomainSelector.jsx`
