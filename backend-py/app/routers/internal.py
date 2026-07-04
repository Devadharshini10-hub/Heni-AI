import os
from fastapi import APIRouter, HTTPException, Header, Depends
from pydantic import BaseModel
import groq

from app.services.groq_service import get_chat_completion

router = APIRouter(prefix="/api/internal", tags=["internal"])


def verify_internal_caller(x_internal_api_key: str | None = Header(default=None)):
    """Confirms the request came from backend-node, not a public client.

    This endpoint isn't meant to be called from the browser — only from
    other containers on the Docker network. The key is shared via env vars
    on both sides (INTERNAL_API_KEY), not exposed to the frontend.
    """
    expected = os.getenv("INTERNAL_API_KEY")
    if not expected:
        raise HTTPException(status_code=500, detail="INTERNAL_API_KEY not configured on backend-py")
    if x_internal_api_key != expected:
        raise HTTPException(status_code=403, detail="Invalid or missing internal API key")


class CompletionRequest(BaseModel):
    messages: list[dict]
    model: str = "llama-3.1-8b-instant"


@router.post("/complete", dependencies=[Depends(verify_internal_caller)])
async def complete(req: CompletionRequest):
    """Non-streaming Groq completion for internal callers (backend-node).

    Used for meeting-note summaries, quiz/flashcard generation, and any
    other one-shot AI task that doesn't need to stream to a browser.
    """
    try:
        content = get_chat_completion(req.messages, model=req.model)
        return {"content": content}
    except groq.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Groq API key")
    except groq.PermissionDeniedError:
        raise HTTPException(
            status_code=403,
            detail="Groq access denied — likely a regional or account-level restriction on this API key.",
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")
