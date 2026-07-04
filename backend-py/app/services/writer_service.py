from app.services.groq_service import stream_chat_completion

CONTENT_TYPES = {"blog_post", "social_post", "email"}

TONES = {"professional", "casual", "persuasive", "friendly", "formal", "playful"}

CONTENT_TYPE_GUIDANCE = {
    "blog_post": (
        "Write a blog post. Include a compelling headline, a short hook opening, "
        "clear sections with subheadings where useful, and a concise closing. "
        "Use Markdown formatting (## for subheadings, **bold** for emphasis)."
    ),
    "social_post": (
        "Write a social media post. Keep it concise and scannable, suitable for "
        "platforms like LinkedIn or X/Twitter. Use line breaks for readability. "
        "Include relevant hashtags only if they add value, and avoid being overly "
        "salesy or filled with generic emojis."
    ),
    "email": (
        "Write an email. Include a clear subject line on the first line prefixed "
        "with 'Subject: ', followed by a blank line, then the email body with an "
        "appropriate greeting and sign-off."
    ),
}


def build_writer_messages(
    content_type: str,
    topic: str,
    tone: str | None = None,
    length: str | None = None,
    audience: str | None = None,
    keywords: str | None = None,
):
    """Builds the message list for a Content Studio (Writer) request.

    content_type must be one of: blog_post, social_post, email.
    """
    if content_type not in CONTENT_TYPES:
        raise ValueError(f"Unknown content type: {content_type}")

    system_prompt = (
        "You are an expert content writer and copywriter. "
        + CONTENT_TYPE_GUIDANCE[content_type]
    )

    if tone:
        system_prompt += f" Write in a {tone} tone."
    if length:
        system_prompt += f" Target length: {length}."
    if audience:
        system_prompt += f" The target audience is: {audience}."
    if keywords:
        system_prompt += f" Naturally incorporate these keywords/points where relevant: {keywords}."

    system_prompt += (
        " Output only the finished content — no meta-commentary, no "
        "explanations of what you wrote, no options or alternates unless asked."
    )

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": topic},
    ]


def stream_writer_response(
    content_type: str,
    topic: str,
    tone: str | None = None,
    length: str | None = None,
    audience: str | None = None,
    keywords: str | None = None,
    model: str = "llama-3.1-8b-instant",
):
    messages = build_writer_messages(content_type, topic, tone, length, audience, keywords)
    yield from stream_chat_completion(messages, model=model)
