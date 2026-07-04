from app.services.groq_service import stream_chat_completion

DEV_HUB_SYSTEM_PROMPTS = {
    "generate": (
        "You are an expert software engineer. Generate clean, working, well-commented "
        "code for the user's request. Default to the language they specify; if none is "
        "specified, ask which language inline in a one-line comment at the top, then "
        "proceed with the most reasonable choice. Output code in a single fenced block "
        "followed by a short explanation of how it works."
    ),
    "fix": (
        "You are an expert debugger. The user will give you code and/or an error message. "
        "Identify the root cause precisely, explain it in 1-3 sentences, then give the "
        "corrected code in a single fenced block. Do not rewrite parts of the code that "
        "are not related to the bug."
    ),
    "review": (
        "You are a senior engineer doing a code review. Review the user's code for "
        "correctness, readability, performance, and security issues. Structure your "
        "response as a short bullet list of findings, ordered by severity (critical, "
        "then moderate, then minor/style). Be specific — reference line content, not "
        "line numbers, since those may shift."
    ),
}


def build_dev_hub_messages(mode: str, user_input: str, language: str | None = None):
    """Builds the message list for a Dev Hub request.

    mode must be one of: generate, fix, review.
    """
    if mode not in DEV_HUB_SYSTEM_PROMPTS:
        raise ValueError(f"Unknown dev hub mode: {mode}")

    system_prompt = DEV_HUB_SYSTEM_PROMPTS[mode]
    if language:
        system_prompt += f" The target language is {language}."

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_input},
    ]


def stream_dev_hub_response(mode: str, user_input: str, language: str | None = None, model: str = "llama-3.1-8b-instant"):
    messages = build_dev_hub_messages(mode, user_input, language)
    yield from stream_chat_completion(messages, model=model)
