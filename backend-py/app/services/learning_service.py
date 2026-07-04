import json
import re

from app.services.groq_service import get_chat_completion

QUIZ_SYSTEM_PROMPT = """You generate multiple-choice quizzes from study notes.

Given the notes, output ONLY a JSON array (no prose, no Markdown fences) of question objects. Each object must have exactly this shape:

{"question": "...", "options": ["...", "...", "...", "..."], "correct_index": 0, "explanation": "..."}

Rules:
- correct_index is the 0-based index into options of the right answer.
- Exactly 4 options per question.
- explanation is one short sentence on why the answer is correct.
- Base every question strictly on the provided notes — do not invent facts not present.
- Output nothing but the JSON array. No leading/trailing text, no Markdown code fences.
"""

FLASHCARD_SYSTEM_PROMPT = """You generate flashcards from study notes.

Given the notes, output ONLY a JSON array (no prose, no Markdown fences) of flashcard objects. Each object must have exactly this shape:

{"front": "...", "back": "..."}

Rules:
- front is a short term, question, or prompt; back is the concise answer/definition.
- Base every flashcard strictly on the provided notes — do not invent facts not present.
- Output nothing but the JSON array. No leading/trailing text, no Markdown code fences.
"""


def _extract_json_array(raw: str) -> list:
    """Groq sometimes wraps JSON in markdown fences or adds stray text despite
    instructions not to. Strip fences and grab the outermost [...] block."""
    cleaned = raw.strip()
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)

    match = re.search(r"\[.*\]", cleaned, re.DOTALL)
    if not match:
        raise ValueError("Model did not return a JSON array")
    return json.loads(match.group(0))


def generate_quiz(notes: str, num_questions: int = 5, model: str = "llama-3.1-8b-instant") -> list[dict]:
    messages = [
        {"role": "system", "content": QUIZ_SYSTEM_PROMPT + f"\nGenerate exactly {num_questions} questions."},
        {"role": "user", "content": notes},
    ]
    raw = get_chat_completion(messages, model=model)
    questions = _extract_json_array(raw)

    for q in questions:
        if (
            not isinstance(q, dict)
            or "question" not in q
            or "options" not in q
            or "correct_index" not in q
            or not isinstance(q["options"], list)
            or len(q["options"]) != 4
            or not (0 <= q["correct_index"] < 4)
        ):
            raise ValueError("Model returned a malformed quiz question")

    return questions


def generate_flashcards(notes: str, num_cards: int = 10, model: str = "llama-3.1-8b-instant") -> list[dict]:
    messages = [
        {"role": "system", "content": FLASHCARD_SYSTEM_PROMPT + f"\nGenerate exactly {num_cards} flashcards."},
        {"role": "user", "content": notes},
    ]
    raw = get_chat_completion(messages, model=model)
    cards = _extract_json_array(raw)

    for c in cards:
        if not isinstance(c, dict) or "front" not in c or "back" not in c:
            raise ValueError("Model returned a malformed flashcard")

    return cards
