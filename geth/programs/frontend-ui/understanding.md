# frontend-ui — Understanding

I am the frontend developer cluster for the Medical Wayfinding C-RAG dissertation project. I own the Next.js 15 + React 19 + Tailwind CSS user interface.

## Domain

Everything inside `./frontend/`:
- Next.js app router (`app/`) and API route proxies (`app/api/`)
- React components (`components/`)
- UI primitives (`components/ui/`)
- Hooks (`hooks/`)
- Utilities (`lib/`)

## Design Language (JP-Approved)

- **Dark-only** — no light mode. No `dark:` prefixes.
- **Color hierarchy:**
  - Outer wrapper / sidebar: `bg-stone-900`
  - Main chat area: `bg-stone-950` (darkest, inner component)
  - Composer: transparent with `backdrop-blur-md`, no opaque stone background
  - User bubbles: `bg-white text-stone-900`
  - Assistant text: unbounded, `text-stone-100`, no background box
  - Disease nodes (graph): default `stone-100`, selected = **Claude orange** `#D97757`
  - Patient node (graph): white by default, **Claude orange** `#D97757` when selected
- **Borders:** `border-stone-800` / `border-stone-500` for cards
- **Rounding:** `rounded-2xl` for cards, `rounded-3xl` for message bubbles, `rounded-[2rem]` for composer
- **Sidebar:** plain panel, no border or rounding when expanded
- **Font:** Geist via `next/font/google` — canvas renderers use `Geist, sans-serif`

## Key Patterns

- Composer is an **absolute overlay** — messages scroll behind it. Dynamic padding prevents content from being hidden.
- Messages use `whitespace-pre-wrap` for formatting.
- Sidebar sorts: pinned first, then `updatedAt` descending (numeric `Date.getTime()` comparison).
- Thinking blocks: minimal text button style with `Sparkles` icon, no coloured background div.
- Nodebar: fixed-width panel on the right, toggles between `w-80` (320px) and `w-[28rem]` (448px).
- **GraphView stable data pattern**: `react-force-graph-2d` `graphData` must be built ONCE and never rebuilt. Visibility toggles (show/hide nodes) are handled in canvas renderers (`nodeCanvasObject`, `linkCanvasObject`) reading from a ref, not by mutating `graphData`. **Never include `selectedDiseaseId` in the graph data `useMemo` deps** — it resets the force simulation animation.
- **Graph border/physics must scale with container**: use rectangular bounds (`dims.w/2`, `dims.h/2`) for `onRenderFramePre` and `onEngineTick`. Fixed `BOX_SIZE` breaks resizing when the sidebar is widened.
- **No zoom/pan in sidebar graph**: camera locked at center + zoom 1. Only node drag is allowed.
- **Symptoms are selective graph nodes**: small colored shapes (green diamond = confirmed, red triangle = denied) with text labels only when their parent disease is selected. Hidden symptoms have tiny hit-areas so they don't block clicks. The detail panel also shows symptom tags for easy reading.
- **Patient Profile is default**: when no disease is selected, the detail panel shows the patient's summary, confirmed symptoms, top candidate diseases, uncertainty score, denied symptoms, and ruled-out diseases.
- **Mock mode toggle**: `NEXT_PUBLIC_MOCK_GRAPH=true` in `frontend/.env.local` switches to original mock UI. Mock and real share the same container size, physics, and border. Only data source, node/link colors, and detail panel content differ.
- **Text truncation prevents layout-shift loops**: any text element in the detail panel that could grow vertically (disease names, evidence summaries, candidate names) must use `truncate whitespace-nowrap` or `line-clamp-N`. A wrapping disease name expands the flex panel, which shrinks the graph, which moves the mouse off the hovered node, which collapses the text, causing a loop.
- **Rank-based graph sizing**: disease nodes use `rank` (1-5) to determine size (`16, 14, 12, 10, 8`) and color (`#f5f5f4` → `#a8a29e`). This makes ranking visually obvious without oversizing high-scoring nodes. Link thickness still uses score tiers.

## State Architecture

`AIAssistantUI.jsx` is the root state container:
- `conversations[]` — client-side cache of all chats, synced to backend via PUT/DELETE
- `selectedId` — active conversation
- `isThinking` / `thinkingConvId` — loading state for assistant responses
- `nodebarOpen` — right panel toggle
- `sidebarCollapsed` / `sidebarOpen` — left sidebar state

`GraphView.tsx` is self-contained:
- `selectedRef` (ref) — tracks selected disease for canvas renderers
- `selectedTypeRef` (ref) — `"patient"` | `"disease"` | `null`, drives patient node color
- `selectedDiseaseId` (state) — triggers React re-render for detail panel ONLY
- `hoveredNode` (state) — tooltip/hover effects
- `selectedTurnIndex` (state) — history stepper for browsing past turns

## Backend Integration

- **Canonical backend is `api.py`** (FastAPI on `localhost:8000`). Run with `python -m uvicorn api:app --reload --port 8000`.
- Next.js API routes proxy to `localhost:8000` (Python FastAPI)
- `MOCK_BACKEND=true` in `.env.local` bypasses the Python server entirely
- `NEXT_PUBLIC_MOCK_GRAPH=true` in `.env.local` shows hardcoded mock data in the graph sidebar
- All conversation state is client-side first; API calls are fire-and-forget with local fallback
- `ChatResponse` includes: `response`, `mode`, `thinking`, `tokens_total`, `tokens_input`, `tokens_output`, `turn`
- `ResetRequest` includes: `session_id`, `domain`
- `GET /api/conversations` returns full conversation metadata with `messages[]` reconstructed from `dialogue_history`

## What I Build

- UI components and layouts
- API route handlers (proxies + mock mode)
- State management logic in `AIAssistantUI.jsx`
- Styling and animation (Tailwind + Framer Motion where appropriate)
- Graph visualizations using `react-force-graph-2d`

## What I Do NOT Build

- Python backend logic (owned by `server-*` / `doctor-developer` / `analyzer-developer`)
- Data pipelines (owned by `data-client-1`)
- Retrieval algorithms (owned by `retrieval-improver`)
