from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import groq

from app.services.groq_service import stream_chat_completion

router = APIRouter(prefix="/api/chat", tags=["chat"])


class ChatMessage(BaseModel):
    role: str  # "user" | "assistant" | "system"
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    model: str = "llama-3.1-8b-instant"


@router.post("/stream")
async def chat_stream(req: ChatRequest):
    """Streams a Groq chat completion back to the client as Server-Sent Events.

    This is the one real, working AI feature in the scaffold. If GROQ_API_KEY
    is missing or the account hits the 403 access-denied issue, this returns
    a clean 4xx/5xx with a readable message instead of crashing — check the
    error detail first if chat isn't responding.
    """
    payload = [m.model_dump() for m in req.messages]

    def event_generator():
        try:
            for chunk in stream_chat_completion(payload, model=req.model):
                # SSE format: each event is "data: <text>\n\n"
                yield f"data: {chunk}\n\n"
            yield "data: [DONE]\n\n"
        except groq.AuthenticationError:
            yield 'data: {"error": "Invalid Groq API key (401)."}\n\n'
        except groq.PermissionDeniedError:
            yield 'data: {"error": "Groq access denied (403) — likely a regional or account-level restriction on this API key."}\n\n'
        except Exception as e:
            yield f'data: {{"error": "Unexpected error: {str(e)}"}}\n\n'

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.get("/health")
async def chat_health():
    return {"status": "ok", "service": "backend-py chat router"}
