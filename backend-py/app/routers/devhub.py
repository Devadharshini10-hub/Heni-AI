from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import groq

from app.services.devhub_service import stream_dev_hub_response

router = APIRouter(prefix="/api/devhub", tags=["devhub"])

VALID_MODES = {"generate", "fix", "review"}


class DevHubRequest(BaseModel):
    mode: str  # "generate" | "fix" | "review"
    input: str
    language: str | None = None
    model: str = "llama-3.1-8b-instant"


def _sse_event_generator(mode: str, user_input: str, language: str | None, model: str):
    try:
        for chunk in stream_dev_hub_response(mode, user_input, language, model):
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
async def devhub_stream(req: DevHubRequest):
    """Streams a Dev Hub response (generate / fix / review) as SSE.

    Same streaming contract as /api/chat/stream: text chunks as `data: <text>`,
    terminated by `data: [DONE]`, errors surfaced as `data: {"error": "..."}`.
    """
    if req.mode not in VALID_MODES:
        def bad_mode():
            yield f'data: {{"error": "mode must be one of {sorted(VALID_MODES)}"}}\n\n'
        return StreamingResponse(bad_mode(), media_type="text/event-stream")

    return StreamingResponse(
        _sse_event_generator(req.mode, req.input, req.language, req.model),
        media_type="text/event-stream",
    )


@router.get("/health")
async def devhub_health():
    return {"status": "ok", "service": "backend-py devhub router"}
