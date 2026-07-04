from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import groq

from app.services.learning_service import generate_quiz, generate_flashcards

router = APIRouter(prefix="/api/learning", tags=["learning"])


class QuizRequest(BaseModel):
    notes: str
    num_questions: int = 5
    model: str = "llama-3.1-8b-instant"


class FlashcardRequest(BaseModel):
    notes: str
    num_cards: int = 10
    model: str = "llama-3.1-8b-instant"


def _handle_groq_errors(fn, *args, **kwargs):
    try:
        return fn(*args, **kwargs)
    except groq.AuthenticationError:
        raise HTTPException(status_code=401, detail="Invalid Groq API key")
    except groq.PermissionDeniedError:
        raise HTTPException(
            status_code=403,
            detail="Groq access denied — likely a regional or account-level restriction on this API key.",
        )
    except ValueError as e:
        raise HTTPException(status_code=502, detail=f"Model returned an unusable response: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Unexpected error: {str(e)}")


@router.post("/quiz")
async def quiz(req: QuizRequest):
    """Generates a multiple-choice quiz from notes. Returns structured JSON,
    not a stream — the frontend needs the full question set to render at once.
    """
    if not req.notes.strip():
        raise HTTPException(status_code=400, detail="notes cannot be empty")
    if not (1 <= req.num_questions <= 20):
        raise HTTPException(status_code=400, detail="num_questions must be between 1 and 20")

    questions = _handle_groq_errors(generate_quiz, req.notes, req.num_questions, req.model)
    return {"questions": questions}


@router.post("/flashcards")
async def flashcards(req: FlashcardRequest):
    """Generates flashcards from notes. Returns structured JSON."""
    if not req.notes.strip():
        raise HTTPException(status_code=400, detail="notes cannot be empty")
    if not (1 <= req.num_cards <= 30):
        raise HTTPException(status_code=400, detail="num_cards must be between 1 and 30")

    cards = _handle_groq_errors(generate_flashcards, req.notes, req.num_cards, req.model)
    return {"flashcards": cards}


@router.get("/health")
async def learning_health():
    return {"status": "ok", "service": "backend-py learning router"}
