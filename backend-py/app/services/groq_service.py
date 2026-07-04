import os
from groq import Groq

_client = None


def get_client() -> Groq:
    """Lazily create the Groq client so a missing/bad key fails at request time
    with a clear error, not at import time and crashing the whole app."""
    global _client
    if _client is None:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            raise RuntimeError("GROQ_API_KEY is not set in environment variables")
        _client = Groq(api_key=api_key)
    return _client


def stream_chat_completion(messages: list[dict], model: str = "llama-3.1-8b-instant"):
    """Yields text chunks from Groq's streaming chat completion.

    Raises whatever the Groq SDK raises (e.g. 403 on access-denied accounts,
    401 on bad keys) — the router is responsible for turning that into a
    clean HTTP error instead of a stack trace leaking to the client.
    """
    client = get_client()
    stream = client.chat.completions.create(
        model=model,
        messages=messages,
        stream=True,
    )
    for chunk in stream:
        delta = chunk.choices[0].delta.content
        if delta:
            yield delta


def get_chat_completion(messages: list[dict], model: str = "llama-3.1-8b-instant") -> str:
    """Returns a single complete (non-streamed) response from Groq.

    Used for internal/service-to-service calls (e.g. backend-node calling in
    for a meeting-notes summary or a generated quiz) where the caller wants
    one JSON result back, not an SSE stream. Same exceptions as
    stream_chat_completion propagate to the caller.
    """
    client = get_client()
    completion = client.chat.completions.create(
        model=model,
        messages=messages,
        stream=False,
    )
    return completion.choices[0].message.content
