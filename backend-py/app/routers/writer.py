from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import groq

from app.services.writer_service import stream_writer_response

router = APIRouter(prefix="/api/writer", tags=["writer"])

VALID_CONTENT_TYPES = {"blog_post", "social_post", "email"}


class WriterRequest(BaseModel):
    content_type: str  # "blog_post" | "social_post" | "email"
    topic: str
    tone: str | None = None
    length: str | None = None
    audience: str | None = None
    keywords: str | None = None
    model: str = "llama-3.1-8b-instant"


def _sse_event_generator(
    content_type: str,
    topic: str,
    tone: str | None,
    length: str | None,
    audience: str | None,
    keywords: str | None,
    model: str,
):
    try:
        for chunk in stream_writer_response(content_type, topic, tone, length, audience, keywords, model):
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
async def writer_stream(req: WriterRequest):
    """Streams a Content Studio response (blog post / social post / email) as SSE.

    Same streaming contract as /api/chat/stream and /api/devhub/stream: text
    chunks as `data: <text>`, terminated by `data: [DONE]`, errors surfaced as
    `data: {"error": "..."}`.
    """
    if req.content_type not in VALID_CONTENT_TYPES:
        def bad_type():
            yield f'data: {{"error": "content_type must be one of {sorted(VALID_CONTENT_TYPES)}"}}\n\n'
        return StreamingResponse(bad_type(), media_type="text/event-stream")

    return StreamingResponse(
        _sse_event_generator(
            req.content_type, req.topic, req.tone, req.length, req.audience, req.keywords, req.model
        ),
        media_type="text/event-stream",
    )


@router.get("/health")
async def writer_health():
    return {"status": "ok", "service": "backend-py writer router"}
