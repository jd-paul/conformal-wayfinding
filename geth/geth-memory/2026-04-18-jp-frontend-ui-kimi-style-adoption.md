# Session Log: Frontend UI — Kimi Style Adoption

## What We Were Doing

JP wanted the frontend UI audited and then rebuilt to match Kimi's chat interface aesthetic — curved, floating, bordered, with a darker stone palette. The work spanned multiple rounds of visual refinement.

## What We Did

### 1. Frontend Audit
- Audited the entire `./frontend` Next.js 15 + React 19 codebase
- Found 10 critical issues, 24 warnings, 12 minor items
- Key criticals: `ignoreBuildErrors: true`, duplicate `next.config`, broken `useState` in `CreateTemplateModal`, dead edit/resend code, hydration mismatch in theme init, no API connection to backend

### 2. Kimi Style Adoption — Curved / Floating / Bordered
**Files touched:** `AIAssistantUI.jsx`, `Sidebar.jsx`, `Header.jsx`, `ChatPane.jsx`, `Composer.jsx`, `Message.jsx`, `ConversationRow.jsx`, `ThemeToggle.jsx`

Changes made across multiple iterations:
- **Rounded everything**: `rounded-xl` → `rounded-2xl` / `rounded-3xl` / `rounded-[2rem]`
- **Conversation rows**: Removed negative-margin hack, increased padding, made active state more prominent
- **Sidebar**: Softer sections, removed hard `border-b` dividers, integrated footer user pill
- **Theme toggle**: Full-width rounded row with avatar circle (mimicking Kimi's user section)
- **Composer**: `rounded-[2rem]` (32px), more internal padding, floating feel
- **Messages**: `rounded-3xl` bubbles, `rounded-xl` thinking blocks
- **Empty state**: Replaced dashed box with soft rounded placeholder + emoji

### 3. Floating Composer Overlay
- Restructured `ChatPane.jsx` so messages scroll **behind** the composer
- Composer + token bar live in an `absolute bottom-0` overlay
- Added `pb-48` to message list so last message isn't hidden
- Added `bg-linear-to-t from-stone-950 to-transparent` gradient fade

### 4. Bordered Inner Component Effect
- Added `rounded-2xl border border-stone-800` to `<main>` — chat feels like a contained card
- Removed `border-r` from sidebar — sidebar is now a plain dark panel
- Removed header `border-b` — header flows into content
- Sidebar and main are flush (no gap), main has `my-3 mr-3` margin

### 5. Removed Light Mode Entirely
- `layout.tsx`: Hardcoded `<html className="dark">`
- `AIAssistantUI.jsx`: Stripped all `theme` / `setTheme` state and effects
- `Sidebar.jsx`: Replaced `ThemeToggle` with user pill (avatar + "John Paul D.")
- `Header.jsx`: Removed `ThemeToggle` import and props, hardcoded dark values

### 6. Stripped All `dark:` Prefixes
- Wrote `strip-dark-prefixes.js` — bulk removed `dark:` from 35 files
- Manually fixed edge cases: `kbd.tsx` (`dark:[[...`), `Composer.jsx` (`hover:dark:border`)
- Only remaining `dark:` is `chart.tsx` JS object key (`{ light: '', dark: '.dark' }`) — intentional

### 7. Deduplicated Redundant Classes
- Wrote `dedupe-classes.js` — conservative deduplication of color conflicts
- Removed pairs like `bg-white bg-stone-900` → `bg-stone-900`
- Removed `hover:bg-stone-100 hover:bg-stone-800` → `hover:bg-stone-800`
- Script intentionally skipped non-color conflicts (`flex flex-1`, `text-sm text-left`, etc.)

### 8. Final Color Design Language
- **Outer wrapper**: `bg-stone-900`
- **Sidebar**: `bg-stone-900` (lighter panel)
- **Main chat area**: `bg-stone-950` (darkest — the "inner component")
- **Composer input**: `bg-stone-900` (contrast against main)
- **Borders**: `border-stone-800` (visible but not harsh)

## What the Next Geth Needs to Know

- The frontend is now **dark-only** — no light mode code exists
- No `dark:` prefixes remain in Tailwind classes (except `chart.tsx` JS object)
- The composer is an **absolute overlay** — messages scroll behind it. Any new content below messages needs `pb-48` or similar padding so it isn't hidden.
- The main chat area (`<main>`) is a bordered card with `my-3 mr-3` — the left edge is flush with the sidebar
- The sidebar has **no border or rounding** when expanded — it's a plain `bg-stone-900` panel
- The backend still has **no HTTP API** — `main.py` is CLI-only. The frontend API routes proxy to `localhost:8000` which is unreachable. The `sendMessage` function in `AIAssistantUI.jsx` still uses `setTimeout` to simulate responses. This must be addressed before the disease node graph can receive real data.
- The planned disease node graph needs a graph visualization library. `react-force-graph-2d` was recommended as the top candidate for Obsidian-style force-directed graphs.

## Corrections Absorbed

- **Don't kill the dev server** — JP explicitly called this out. Always check `tasklist` for running node processes before running builds.
- **Sidebar should not be a card** — initial iterations gave the sidebar `rounded-2xl border` which looked wrong. JP corrected this: sidebar is a plain panel, only the main chat area is a bordered card.
- **Color hierarchy matters** — JP specified the design language: sidebar/outer = stone-900, main chat = stone-950. The composer is stone-900 for contrast. This creates a clear visual depth.
