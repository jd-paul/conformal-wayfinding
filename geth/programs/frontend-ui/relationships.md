# frontend-ui — Relationships

## Upstream (specs from)

- **JP (Organic)** — direct product owner, provides screenshots and visual references
- **doctor-developer** — may request UI changes to display doctor agent outputs (thinking blocks, evidence scores, etc.)
- **analyzer-developer** — may request UI for diagnostic analysis results (DDx narrowing, confidence scores, unique symptoms)

## Downstream (consumes from)

- **data-client-1** — expects `medquad` data to be queryable via backend API
- **retrieval-improver** — retrieval results feed into chat responses displayed in the UI
- **Python backend** (`api.py`) — proxied via Next.js API routes; schema contract for conversations, chat, reset, simulate endpoints
  - `ChatResponse` includes: `response`, `mode`, `thinking`, `tokens_total`, `tokens_input`, `tokens_output`, `turn`
  - `ResetRequest` includes: `session_id`, `domain`
  - `SimulateRequest` includes: `session_id`, `disease`, `domain`, `confidence_input`, `persona`, `max_turns`
  - `ConversationMeta` includes: `id`, `title`, `updatedAt`, `messageCount`, `preview`, `pinned`, `folder`, `messages[]`
  - Backend persists sessions to `data/sessions/{session_id}.json`

## Peers (coordinates with)

- **server-*** — if backend schema changes, frontend API routes and `AIAssistantUI.jsx` state must update
- **deploy-*** — frontend build config, environment variables (`MOCK_BACKEND`, `BACKEND_URL`, `NEXT_PUBLIC_MOCK_GRAPH`)

## Consumers

- **JP's dissertation reviewers** — the frontend is the visible face of the project
- **Graph visualization** — now integrated into the Nodebar via `react-force-graph-2d`, no longer a future dependency
