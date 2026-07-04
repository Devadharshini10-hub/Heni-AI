from app.services.groq_service import stream_chat_completion

SYSTEM_PROMPT = """You are an expert presentation writer. Given a topic, generate a complete slide-by-slide outline.

Output strict Markdown using this exact structure for each slide:

## Slide N: <Slide Title>
- <bullet point>
- <bullet point>
- <bullet point>

Speaker notes: <1-2 sentences of speaker notes for this slide>

Rules:
- Start with a title slide (Slide 1) containing just the presentation title and a subtitle as the single bullet.
- End with a closing/summary slide.
- Use 3-5 bullets per content slide, each bullet a short phrase, not a full paragraph.
- Do not add any text before "## Slide 1" or after the final slide's speaker notes.
"""


def build_presentation_messages(
    topic: str,
    num_slides: int | None = None,
    audience: str | None = None,
    tone: str | None = None,
):
    system_prompt = SYSTEM_PROMPT
    if num_slides:
        system_prompt += f"\nTarget approximately {num_slides} slides total."
    if audience:
        system_prompt += f"\nThe audience is: {audience}."
    if tone:
        system_prompt += f"\nUse a {tone} tone throughout."

    return [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": topic},
    ]


def stream_presentation_response(
    topic: str,
    num_slides: int | None = None,
    audience: str | None = None,
    tone: str | None = None,
    model: str = "llama-3.1-8b-instant",
):
    messages = build_presentation_messages(topic, num_slides, audience, tone)
    yield from stream_chat_completion(messages, model=model)
