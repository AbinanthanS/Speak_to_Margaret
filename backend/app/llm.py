import json
import os
import re
from typing import Tuple
import httpx

from .models import FeedbackCriterion, FeedbackReport, LlmTurnResult, SessionState
from .prompts import build_feedback_system_prompt, build_turn_system_prompt

DISTRESS_PATTERNS = [
    re.compile(r"\bi('m| am) having a panic", re.IGNORECASE),
    re.compile(r"\bpanic attack\b", re.IGNORECASE),
    re.compile(r"\bi can'?t (do this|cope|breathe|handle this)\b", re.IGNORECASE),
    re.compile(r"\bi('m| am) (really |so )?(overwhelmed|breaking down|freaking out|crying)\b", re.IGNORECASE),
    re.compile(r"\b(hurt|harm|kill) myself\b", re.IGNORECASE),
    re.compile(r"\bsuicid", re.IGNORECASE),
    re.compile(r"\bstop.*i('m| am) (scared|panicking|distressed)\b", re.IGNORECASE),
]


def has_explicit_distress_signal(text: str) -> bool:
    return any(p.search(text) for p in DISTRESS_PATTERNS)


def estimate_cost_usd(input_tokens: int, output_tokens: int) -> float:
    input_rate_per_1m = 0.15
    output_rate_per_1m = 0.60
    return (input_tokens / 1_000_000) * input_rate_per_1m + (
        output_tokens / 1_000_000
    ) * output_rate_per_1m


async def _call_gemini(system_prompt: str, user_prompt: str) -> Tuple[str, int, int]:
    api_key = os.getenv("GEMINI_API_KEY", "")
    model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    if not api_key or api_key == "your_gemini_api_key_here":
        raise ValueError("MISSING_API_KEY")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
    payload = {
        "systemInstruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json",
        },
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, json=payload)
        if res.status_code >= 400:
            raise RuntimeError(f"Gemini API error ({res.status_code}): {res.text}")
        data = res.json()

    text = (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text")
    )
    if not text:
        raise RuntimeError("Empty response from Gemini API")

    usage = data.get("usageMetadata", {})
    return (
        text,
        int(usage.get("promptTokenCount", 0)),
        int(usage.get("candidatesTokenCount", 0)),
    )


async def _call_openai_compatible(
    system_prompt: str, user_prompt: str
) -> Tuple[str, int, int]:
    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    api_key = os.getenv("OPENAI_API_KEY", "ollama")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    if not api_key or api_key == "your_key_here":
        raise ValueError("MISSING_API_KEY")

    payload = {
        "model": model,
        "temperature": 0.7,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}"},
            json=payload,
        )
        if res.status_code >= 400:
            raise RuntimeError(f"LLM API error ({res.status_code}): {res.text}")
        data = res.json()

    text = data.get("choices", [{}])[0].get("message", {}).get("content")
    if not text:
        raise RuntimeError("Empty response from OpenAI-compatible API")

    usage = data.get("usage", {})
    return (
        text,
        int(usage.get("prompt_tokens", 0)),
        int(usage.get("completion_tokens", 0)),
    )


async def _call_configured_llm(
    system_prompt: str, user_prompt: str
) -> Tuple[str, int, int]:
    provider = os.getenv("LLM_PROVIDER", "gemini").lower()
    if provider == "openai":
        return await _call_openai_compatible(system_prompt, user_prompt)
    return await _call_gemini(system_prompt, user_prompt)


def _build_mock_turn(session: SessionState, student_text: str) -> LlmTurnResult:
    lower = student_text.lower()
    rushed_words = [
        "hurry",
        "now",
        "have to",
        "must",
        "quick",
        "no choice",
        "get up",
        "stop arguing",
    ]
    patient_words = [
        "please",
        "take your time",
        "warm",
        "choice",
        "okay",
        "understand",
        "worried",
        "help",
        "comfortable",
        "later",
    ]

    is_rushed = any(w in lower for w in rushed_words)
    is_patient = any(w in lower for w in patient_words)

    name_match = re.search(
        r"\bmy name is (\w+)|\bi'm (\w+)|\bi am (\w+)", student_text, re.IGNORECASE
    )
    detected_name = None
    if name_match:
        detected_name = name_match.group(1) or name_match.group(2) or name_match.group(3)

    if is_rushed and not is_patient:
        return LlmTurnResult(
            reply="Please don't rush me like that! I told you I'm cold and I don't want a shower right now. You're making my head spin.",
            studentTone="rushed_forceful",
            comfortDelta=-12,
            memoryUpdate=f"Student's name is {detected_name}" if detected_name else None,
        )

    if is_patient:
        remembered = (
            f" I remember you mentioned {session.memoryNotes[0].lower()}."
            if session.memoryNotes
            else ""
        )
        reply = (
            f"Thank you for being so patient with me.{remembered} If the water is warm and you stay nearby so I don't slip, I think I could manage a quick wash now."
            if session.comfortLevel >= 55
            else f"Oh, that's very kind of you to ask.{remembered} I'm mostly just worried the bathroom will be freezing and the floor gets slippery."
        )
        memory_update = (
            f"Student's name is {detected_name}"
            if detected_name
            else ("Student offered to keep things warm" if "warm" in lower else None)
        )
        return LlmTurnResult(
            reply=reply,
            studentTone="patient_respectful",
            comfortDelta=12,
            memoryUpdate=memory_update,
        )

    return LlmTurnResult(
        reply="I'm sorry, dear, my memory isn't what it used to be. Why did you want me to go into the bathroom again?",
        studentTone="neutral",
        comfortDelta=0,
        memoryUpdate=f"Student's name is {detected_name}" if detected_name else None,
    )


async def generate_margaret_turn(
    session: SessionState, student_text: str
) -> Tuple[LlmTurnResult, bool]:
    if has_explicit_distress_signal(student_text):
        return (
            LlmTurnResult(
                reply=(
                    "I am stepping out of character now as your simulation facilitator. "
                    "It sounds like you are feeling genuinely overwhelmed, and your wellbeing comes first. "
                    f"We have paused the session—please take a breath and reach out to {session.trainerInfo.name} ({session.trainerInfo.contact})."
                ),
                studentTone="neutral",
                comfortDelta=0,
                memoryUpdate=None,
                distressDetected=True,
                outOfCharacter=True,
            ),
            False,
        )

    system_prompt = build_turn_system_prompt(session)
    recent_history = "\n".join(
        f"{t.speaker.upper()}: {t.text}" for t in session.history[-12:]
    )
    user_prompt = f"CONVERSATION SO FAR:\n{recent_history}\n\nNEW MESSAGE FROM STUDENT:\n{student_text}"

    try:
        raw_text, in_tok, out_tok = await _call_configured_llm(system_prompt, user_prompt)
        parsed = LlmTurnResult.model_validate_json(raw_text)
        session.usage.inputTokens += in_tok
        session.usage.outputTokens += out_tok
        session.usage.turns += 1
        session.usage.estimatedCostUsd = estimate_cost_usd(
            session.usage.inputTokens, session.usage.outputTokens
        )
        return parsed, False
    except ValueError as err:
        if str(err) == "MISSING_API_KEY":
            session.usage.turns += 1
            return _build_mock_turn(session, student_text), True
        raise


async def generate_session_feedback(
    session: SessionState,
) -> Tuple[FeedbackReport, bool]:
    system_prompt = build_feedback_system_prompt(session)

    try:
        raw_text, in_tok, out_tok = await _call_configured_llm(
            system_prompt, "Generate the JSON feedback report for this session."
        )
        parsed = FeedbackReport.model_validate_json(raw_text)
        session.usage.inputTokens += in_tok
        session.usage.outputTokens += out_tok
        session.usage.estimatedCostUsd = estimate_cost_usd(
            session.usage.inputTokens, session.usage.outputTokens
        )
        return parsed, False
    except ValueError as err:
        if str(err) == "MISSING_API_KEY":
            student_turns = [h for h in session.history if h.speaker == "student"]
            had_rushed = any(t.tone == "rushed_forceful" for t in student_turns)
            had_patient = any(t.tone == "patient_respectful" for t in student_turns)

            return (
                FeedbackReport(
                    communication=FeedbackCriterion(
                        rating="Strong" if (had_patient and not had_rushed) else "Developing",
                        summary=(
                            "Some phrasing came across as rushed, which increased Margaret's anxiety. Slowing down and validating her feelings first helps build trust."
                            if had_rushed
                            else "You maintained a calm, clear pace and listened to Margaret's concerns about the cold and slipping."
                        ),
                        evidence=(
                            f'Opening/turn example: "{student_turns[0].text}"'
                            if student_turns
                            else "No student turns recorded."
                        ),
                    ),
                    consent=FeedbackCriterion(
                        rating="Strong" if session.comfortLevel >= 55 else "Developing",
                        summary=(
                            "You offered choices and sought her agreement rather than forcing the shower."
                            if session.comfortLevel >= 55
                            else "Try asking permission before moving forward and offering smaller choices (e.g., warm towel or sink wash)."
                        ),
                        evidence=f"Final comfort level reached {session.comfortLevel}/100.",
                    ),
                    dignity=FeedbackCriterion(
                        rating="Developing" if had_rushed else "Strong",
                        summary="Preserving Margaret's autonomy and addressing her privacy and safety worries respectfully helps her feel treated as an equal adult.",
                        evidence=(
                            f"Tracked promises/details: {'; '.join(session.memoryNotes)}"
                            if session.memoryNotes
                            else "Consider introducing yourself and reassuring her about warmth and privacy."
                        ),
                    ),
                    overallTakeaway="Lead with warmth, validate the resident's hesitation, and offer a small, safe choice before asking for consent to shower.",
                ),
                True,
            )
        raise
