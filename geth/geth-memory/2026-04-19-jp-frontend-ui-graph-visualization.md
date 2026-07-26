# Session Log: Frontend UI — Graph Visualization in Nodebar

## What We Were Doing

JP wanted to explore an Obsidian-style node graph for the Nodebar, where diseases are neurons in a brain-like force-directed graph. The goal was to replace the placeholder `GraphView.tsx` with a living, interactive diagnostic visualization.

## What We Did

### 1. Five UI Explorations (`/test_1` through `/test_5`)
Created five sample pages to compare approaches:
- **test_1**: `react-force-graph-2d` — classic Obsidian force graph with glow
- **test_2**: `@xyflow/react` — structured neuron map with custom node types
- **test_3**: Pure D3 + SVG — organic brain with dendrites (JP's favorite aesthetic)
- **test_4**: D3 radial orbit — diseases in a ring, symptoms orbiting outward
- **test_5**: `react-force-graph-2d` sci-fi — particle streaks, pulsing rings, holographic glow

Installed: `react-force-graph-2d`, `@xyflow/react`, `d3`, `@types/d3`.
Shared mock data created: `frontend/lib/disease-graph-data.ts` with 7 diseases and realistic symptoms.

### 2. Hybrid Approach (`/test_6` → `/test`)
JP liked test_3's constrained layout AND test_5's Canvas beauty. We built a hybrid:
- `react-force-graph-2d` renderer (test_5's library)
- Bounded box with fixed patient center (test_3's constraints)
- Dot grid background + dashed boundary
- Dendrites drawn in `nodeCanvasObject`
- Zoom buttons (+ / − / reset)

### 3. Zoom Elimination
JP found zoom disorienting in a sidebar. Removed:
- Wheel zoom handler
- Zoom buttons
- Pan (fully locked via `enableZoomPanInteraction={false}`)
Camera is now permanently locked at center + zoom 1.

### 4. Integration into Nodebar (`GraphView.tsx`)
Replaced the static SVG placeholder with the full graph + detail panel:
- **Top half**: Force graph (~50% height)
- **Bottom half**: Detail panel
  - Default: Patient Profile summary (mock data matching `PatientProfile` schema)
  - Selected disease: name, confidence bar, description, symptom list

### 5. Iteration Polish
- **All diseases connected to patient** — unconditional links in `buildForceGraphNodes`
- **Click = highlight only** — symptom nodes completely hidden from graph (70+ symptoms rendered in text panel only)
- **Disease colors**: default `stone-100`, selected = **Claude orange** (`#D97757`)
- **Responsive boundary** — `getBoxSize(w, h)` adapts to container
- **Nodebar width toggle** — narrow `w-80` ↔ wide `w-[28rem]` via header button

### 6. Bug Fix: Accidental Resizable Split Pane
An earlier agent had added a `splitRatio` + resize handle to `AIAssistantUI.jsx`. This caused:
- A draggable "movable width line" between chat and Nodebar
- The Nodebar width being overridden by percentage-based flex
- Weird empty space as the split ratio fought the fixed width classes

**Removed**: all split/resize state, handlers, the resize handle div, and `style` props overriding Nodebar width.

### 7. Package Cleanup
Removed unused packages after deleting test_1–test_5:
- `@xyflow/react`
- `d3`
- `@types/d3`

Only `react-force-graph-2d` remains.

## What the Next Geth Needs to Know

- **Stable graph data is sacred** — `react-force-graph-2d` re-initializes its simulation when `graphData` changes. This causes camera zoom jumps and node flying. The fix: build data ONCE with `useMemo([], [])` and control visibility via canvas renderers reading a ref.
- **Symptoms are text-only** — never render symptom nodes in the graph. The detail panel shows them as color-coded tags (green=confirmed, red=denied, gray=unknown).
- **Patient Profile is the default view** — clicking the patient node deselects the disease and returns the panel to the mock profile.
- **No zoom, no pan** — camera is fully locked. Only node drag is allowed.
- **Nodebar width is self-contained** — `wide` state lives inside Nodebar. Toggle button is in the header next to the X.
- **Font matches** — Geist via `next/font/google`, canvas uses `Geist, sans-serif`.

## Corrections Absorbed

- **Do not add drag-to-resize to sidebars** — JP rejected it implicitly by calling it "weird" and "accidental." Fixed-width toggles are better.
- **Stable data > rebuilt data** — rebuilding `graphData` on click causes zoom chaos. Canvas renderers + refs are the correct pattern for toggle visibility.
- **Less is more in sidebars** — 70 symptom nodes in a 280px graph is unreadable. Text lists in the detail panel are cleaner.
- **JP screenshots are the fastest feedback loop** — every visual issue was resolved by looking at the screenshot, not by text description.
