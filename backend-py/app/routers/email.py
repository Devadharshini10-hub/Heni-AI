from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import groq

from app.services.email_service import stream_email_response

router = APIRouter(prefix="/api/email", tags=["email"])

VALID_MODES = {"draft", "reply"}


class EmailRequest(BaseModel):
    mode: str  # "draft" | "reply"
    content: str
    tone: str | None = None
    instructions: str | None = None
    model: str = "llama-3.1-8b-instant"


def _sse_event_generator(
    mode: str,
    content: str,
    tone: str | None,
    instructions: str | None,
    model: str,
):
    try:
        for chunk in stream_email_response(mode, content, tone, instructions, model):
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"
    except groq.AuthenticationError:
        yield 'data: {"error": "Invalid Groq API key (401)."}\n\n'
    except groq.PermissionDeniedError:
        yield 'data: {"error": "Groq access denied (403) \u2014 likely a regional or account-level restriction on this API key."}\n\n'
    except ValueError as e:
        yield f'data: {{"error": "{str(e)}"}}\n\n'
    except Exception as e:
        yield f'data: {{"error": "Unexpected error: {str(e)}"}}\n\n'


@router.post("/stream")
async def email_stream(req: EmailRequest):
    """Streams a Smart Email Center response (draft / reply) as SSE.

    Same streaming contract as the other AI routers: text chunks as
    `data: <text>`, terminated by `data: [DONE]`, errors surfaced as
    `data: {"error": "..."}`.

    mode="draft": `content` is the goal/topic/bullet points for a new email.
    mode="reply": `content` is the incoming email to reply to; the response
    contains 1-3 labeled reply options.
    """
    if req.mode not in VALID_MODES:
        def bad_mode():
            yield f'data: {{"error": "mode must be one of {sorted(VALID_MODES)}"}}\n\n'
        return StreamingResponse(bad_mode(), media_type="text/event-stream")

    return StreamingResponse(
        _sse_event_generator(req.mode, req.content, req.tone, req.instructions, req.model),
        media_type="text/event-stream",
    )


@router.get("/health")
async def email_health():
    return {"status": "ok", "service": "backend-py email router"}
