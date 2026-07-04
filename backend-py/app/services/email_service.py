from app.services.groq_service import stream_chat_completion

EMAIL_MODES = {"draft", "reply"}

DRAFT_SYSTEM_PROMPT = (
    "You are an expert assistant for writing professional emails. The user will "
    "give you a goal, some bullet points, or a rough idea — turn it into a clear, "
    "well-structured email. Output a subject line on the first line prefixed with "
    "'Subject: ', then a blank line, then the email body with an appropriate "
    "greeting and sign-off. Output only the finished email — no meta-commentary."
)

REPLY_SYSTEM_PROMPT = (
    "You are an expert assistant for replying to emails. The user will paste an "
    "incoming email and tell you how they want to respond (or just give you the "
    "email and you should infer a sensible, helpful reply). Generate 1 to 3 reply "
    "options, clearly separated and labeled '--- Option 1 ---', '--- Option 2 ---', "
    "etc. Each option should be a complete, ready-to-send reply with an appropriate "
    "greeting and sign-off. Keep replies appropriately concise — don't pad them out."
)


def build_email_messages(
    mode: str,
    content: str,
    tone: str | None = None,
    instructions: str | None = None,
):
    """Builds the message list for a Smart Email Center request.

    mode must be one of: draft, reply.
    For 'draft', `content` is the topic/goal/bullet points for a new email.
    For 'reply', `content` is the incoming email being replied to.
    """
    if mode not in EMAIL_MODES:
        raise ValueError(f"Unknown email mode: {mode}")

    system_prompt = DRAFT_SYSTEM_PROMPT if mode == "draft" else REPLY_SYSTEM_PROMPT

    if tone:
        system_prompt += f" Write in a {tone} tone."
    if instructions:
        system_prompt += f" Additional instructions from the user: {instructions}"

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": content},
    ]


def stream_email_response(
    mode: str,
    content: str,
    tone: str | None = None,
    instructions: str | None = None,
    model: str = "llama-3.1-8b-instant",
):
    messages = build_email_messages(mode, content, tone, instructions)
    yield from stream_chat_completion(messages, model=model)
