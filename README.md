# HeniAI Workspace — Phase 1 Build

This is a **working build of Phase 1**, not the full 12-module platform from
the original product doc. Everything described as "working" below has been
syntax-checked, import-tested, and exercised with real HTTP requests against
a running FastAPI instance during development. Everything marked "not built"
is a literal placeholder card on the dashboard — no fake backend behind it.

## 6-Phase Roadmap

| Phase | Modules | Status |
|---|---|---|
| **1. Foundation** | AI Workspace (Chat) + Developer Hub | ✅ Built |
| **2. Content Creation** | Content Studio + Resume & Career Hub | Not built |
| **3. Knowledge Work** | Knowledge Hub (RAG) + Research Assistant | Knowledge Hub built early; Research Assistant not built |
| **4. Relationships** | CRM & Sales Hub + Calendar & Meetings | Not built |
| **5. Communication** | Smart Email Center + Learning Hub | Not built |
| **6. Operations** | Finance Hub + Presentation Studio | Not built |

Dropped from scope entirely (each is a platform-level, multi-month build on
its own, not a "module"): AI Agents Marketplace, Workflow Automation Builder,
Voice Assistant, real-time Team Collaboration.

## What's actually real here

- **Auth (Express + MongoDB)** — register, login, JWT-protected `/api/auth/me`.
  Passwords hashed with bcrypt.
- **AI Chat (FastAPI + Groq)** — real streaming chat completion over SSE,
  rendered live in the Next.js UI.
- **Developer Hub (FastAPI + Groq)** — three modes (generate / fix / review),
  same SSE streaming pattern as Chat, language-aware system prompts.
- **Knowledge Hub (FastAPI + FAISS + sentence-transformers)** — upload a PDF,
  it's chunked and embedded locally (no API cost for embeddings), then
  questions are answered by Groq grounded ONLY in retrieved chunks, with a
  distance-threshold fallback so it says "not found" instead of hallucinating.
  This was built ahead of its Phase 3 slot — included because it already
  works, not because Phase 3 is "done" (Research Assistant, its pair, isn't built).
- **4-container Docker Compose**: mongo, backend-node, backend-py, frontend.

## What's NOT built

Content Studio, Resume & Career Hub, Research Assistant, CRM, Calendar, Email,
Learning Hub, Finance Hub, Presentation Studio — all greyed-out dashboard
cards only.

## About the Groq 403

This build does **not** fix the access-denied error you confirmed via curl
outside Docker. That's regional/account-level on Groq's side, not a Docker
networking issue. Until it's resolved, Chat, Dev Hub, and Knowledge Hub's
`/ask` endpoint will all surface a clear "access denied" error in the UI
instead of failing silently.

## Running it (Windows / cmd.exe)

1. Copy env templates and fill in real values:
   ```
   copy backend-node\.env.example backend-node\.env
   copy backend-py\.env.example backend-py\.env
   ```
   Edit `backend-node\.env` — set `JWT_SECRET` to any long random string.
   Edit `backend-py\.env` — set `GROQ_API_KEY` to your real key.

2. Build and start everything:
   ```
   docker-compose up --build
   ```
   First build will take longer than before — the FastAPI image now
   pre-downloads the `all-MiniLM-L6-v2` embedding model at build time so
   container startup stays fast.

3. Open:
   - Frontend: http://localhost:3000
   - Node API health check: http://localhost:5000/health
   - FastAPI health check: http://localhost:8000/health
   - FastAPI interactive docs: http://localhost:8000/docs

4. Register an account, land on `/dashboard`, then try:
   - **AI Chat** (`/chat`)
   - **Developer Hub** (`/devhub`) — pick generate/fix/review, optionally name a language
   - **Knowledge Hub** (`/knowledge`) — upload a PDF, ask it questions

## Folder structure

```
HeniAI-phase1/
├── docker-compose.yml
├── frontend/                  # Next.js 14, App Router, Tailwind
│   ├── app/
│   │   ├── page.tsx            # login/register
│   │   ├── dashboard/          # module overview
│   │   ├── chat/                # working: AI Chat
│   │   ├── devhub/              # working: Developer Hub
│   │   └── knowledge/           # working: Knowledge Hub RAG
│   └── lib/api.ts              # fetch helpers incl. SSE stream parser
├── backend-node/               # Express auth + future CRUD modules
│   └── src/
│       ├── models/User.js
│       ├── routes/auth.js
│       └── middleware/auth.js
├── backend-py/                 # FastAPI AI service
│   └── app/
│       ├── routers/
│       │   ├── chat.py          # working: Chat SSE endpoint
│       │   ├── devhub.py        # working: Dev Hub SSE endpoint
│       │   └── knowledge.py     # working: RAG upload/ask endpoints
│       └── services/
│           ├── groq_service.py
│           ├── devhub_service.py
│           └── rag_service.py
└── mongo-init/                 # creates the HeniAI DB on first boot
```

## Adding the next module

Follow whichever pattern matches the module:

**Text-generation pattern** (Content Studio, Resume Hub, Research Assistant) —
copy `devhub.py` + `devhub_service.py`: new system prompts, same SSE plumbing.

**CRUD + data pattern** (CRM, Calendar) — copy `backend-node/src/routes/auth.js`'s
structure: a Mongoose model, a router with `requireAuth`, mount in `server.js`.

**File-handling pattern** (anything else needing uploads) — copy `knowledge.py` +
`rag_service.py`'s extract → chunk → store flow.

Frontend: new folder under `app/`, call the new API from `lib/api.ts`, flip
the dashboard card from greyed-out to a working link.

## Changelog

**This build:**
- **Full visual redesign — "Glow Tech" dark theme.** Replaced the plain
  light theme app-wide with an obsidian (`#0B0F19`) background, soft radial
  mesh gradients, and glassmorphic cards (`backdrop-filter: blur`). Added
  Plus Jakarta Sans for headings, Framer Motion stagger-in animations on
  every page, and per-module glow accent colors (cyan, emerald, lavender,
  amber, rose) carried consistently from the dashboard card into each
  module's own page.
- **Dashboard rebuilt** with a search bar + phase filter pills, a
  `FeatureCard` component with hover-lift and glow-shadow micro-animations,
  and staggered fade-in on load.
- **New floating AI mascot ("Tech Buddy").** Persistent bottom-right widget
  with an idle float animation, blinking neon eyes, a hover speech bubble,
  and a click-to-open chat drawer. The drawer is wired to the real
  `/api/chat/stream` endpoint — same Groq-backed chat as the AI Chat hub,
  not a mockup. Hidden automatically on the login page (checks for the auth
  token before rendering).
- **Resume & Career Hub removed** from the roadmap entirely — no longer
  appears anywhere, including the dashboard's not-built section. Research
  Assistant (Knowledge Hub's original pair module) is now the only
  remaining not-built placeholder.
- All 11 existing pages (Chat, Dev Hub, Knowledge Hub, Writer, Email, CRM,
  Calendar, Learning Hub, Finance, Presentation Studio, login/register)
  restyled to match — same logic and API calls untouched, only the visual
  layer changed.

**Previous build:**
- **Phase 4 — CRM & Sales Hub, now built.** Full lead CRUD with a 6-stage
  pipeline (new → contacted → qualified → proposal → won/lost), notes per
  lead, and a stats endpoint (total leads, open pipeline value, won value).
  Lives in `backend-node` (Express + Mongoose), scoped per-user via
  `requireAuth`. Frontend at `/crm`.
- **Phase 4 — Calendar & Meetings, now built.** Event CRUD with
  start/end/location/attendees, a free-text meeting-notes field, and
  AI-generated note summaries (key decisions / action items / open
  questions) via a new internal call from `backend-node` into `backend-py`.
  Frontend at `/calendar`.
- **Phase 6 — Finance Hub, now built.** Expense CRUD with categories, a
  per-category monthly budget you can set, a spend-vs-budget summary view,
  and on-demand AI spending insights (pattern flags + 2-3 actionable
  suggestions) grounded only in your actual logged expenses. Frontend at
  `/finance`.
- **Phase 5 — Learning Hub, now built.** Save notes, then generate a
  multiple-choice quiz or a flashcard set from them with one click. Quizzes
  are interactive (take it, get scored, best score tracked); flashcards
  have a flip-to-reveal review mode. Generation happens in `backend-py`
  (structured JSON output, validated before being trusted), storage and
  scoring live in `backend-node`. Frontend at `/learning`.
- **Phase 6 — Presentation Studio, now built.** Generate a full slide-by-slide
  outline (title + bullets + speaker notes per slide) from a topic, streamed
  live and parsed into slide cards, with a raw-Markdown toggle. Frontend at
  `/presentation`.
- **New internal service-to-service call path.** `backend-node` can now call
  `backend-py`'s Groq access for one-shot (non-streamed) completions — used
  by Calendar's note summarizer and Finance's insights generator. Protected
  by a shared `INTERNAL_API_KEY` env var (set the same value in both
  `backend-node/.env` and `backend-py/.env`) — this endpoint is not exposed
  to the browser.
- **Phase 2 — Content Studio (Writer), now built.** `/api/writer/stream`
  generates blog posts, social posts, or emails with tone/length/audience/
  keyword controls. Same SSE contract as Chat and Dev Hub. Frontend at
  `/writer`.
- **Phase 5 — Smart Email Center, now built.** `/api/email/stream` supports
  two modes: `draft` (new email from a goal/bullet points) and `reply`
  (1-3 labeled reply options for a pasted incoming email). Frontend at
  `/email`.
- **Fixed Groq `proxies` TypeError.** `groq==0.9.0` was incompatible with the
  `httpx` version pip resolved alongside it, causing
  `Client.__init__() got an unexpected keyword argument 'proxies'` on every
  Groq call. Bumped to `groq==1.5.0`.
- **Fixed `pip install` timing out on the torch download.** Switched to the
  CPU-only torch wheel (`--extra-index-url https://download.pytorch.org/whl/cpu`),
  cutting the download from ~780MB (with bundled CUDA libs nobody needs here)
  to ~190MB. Also added `--timeout 120 --retries 5` to the Dockerfile's pip
  install as a safety net against flaky connections.

**Only Resume & Career Hub (Phase 2) and Research Assistant (Phase 3) remain
unbuilt** — both still greyed-out dashboard cards.

### New setup step: INTERNAL_API_KEY

Both `backend-node/.env` and `backend-py/.env` now need a matching
`INTERNAL_API_KEY` value (any long random string — generate one the same way
you generated `JWT_SECRET`). It must be the **identical string in both
files**, since it's how `backend-node` authenticates itself when calling into
`backend-py` for meeting summaries and finance insights.
