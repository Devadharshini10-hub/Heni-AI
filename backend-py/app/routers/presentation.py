from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import groq

from app.services.presentation_service import stream_presentation_response

router = APIRouter(prefix="/api/presentation", tags=["presentation"])


class PresentationRequest(BaseModel):
    topic: str
    num_slides: int | None = None
    audience: str | None = None
    tone: str | None = None
    model: str = "llama-3.1-8b-instant"


def _sse_event_generator(topic: str, num_slides, audience, tone, model: str):
    try:
        for chunk in stream_presentation_response(topic, num_slides, audience, tone, model):
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"
    except groq.AuthenticationError:
        yield 'data: {"error": "Invalid Groq API key (401)."}\n\n'
    except groq.PermissionDeniedError:
        yield 'data: {"error": "Groq access denied (403) \u2014 likely a regional or account-level restriction on this API key."}\n\n'
    except Exception as e:
        yield f'data: {{"error": "Unexpected error: {str(e)}"}}\n\n'


@router.post("/stream")
async def presentation_stream(req: PresentationRequest):
    """Streams a slide-by-slide presentation outline as SSE.

    Output is Markdown with a fixed "## Slide N: Title" structure per slide,
    bullets, and speaker notes — same streaming contract as the other
    Groq-backed routers (text chunks as `data: <text>`, then `data: [DONE]`).
    """
    return StreamingResponse(
        _sse_event_generator(req.topic, req.num_slides, req.audience, req.tone, req.model),
        media_type="text/event-stream",
    )


@router.get("/health")
async def presentation_health():
    return {"status": "ok", "service": "backend-py presentation router"}
