from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import chat, devhub, knowledge, writer, email, internal, presentation, learning

app = FastAPI(title="HeniAI Workspace - AI Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this to your frontend origin before deploying
    allow_methods=["*"],
    allow_headers=["*"],
)

# Phase 1: AI Workspace Chat + Developer Hub
app.include_router(chat.router)
app.include_router(devhub.router)

# Phase 3 (built early, ahead of schedule): Knowledge Hub RAG.
# Real and working, but flagged here so it's not mistaken for Phase 1 scope.
app.include_router(knowledge.router)

# Phase 2: Content Studio (Writer) — blog post / social post / email generation.
app.include_router(writer.router)

# Phase 5: Smart Email Center — draft new emails + suggest replies to incoming ones.
app.include_router(email.router)

# Phase 5: Learning Hub — quiz/flashcard generation from notes.
app.include_router(learning.router)

# Phase 6: Presentation Studio — AI slide outline + content generation.
app.include_router(presentation.router)

# Internal, non-streaming completion endpoint for backend-node to call
# (meeting-note summaries, etc). Protected by INTERNAL_API_KEY, not public.
app.include_router(internal.router)

# Placeholder mounts for future AI modules — give each its own router file
# under app/routers/, following the same pattern as chat.py.


@app.get("/health")
async def health():
    return {"status": "ok", "service": "backend-py"}
