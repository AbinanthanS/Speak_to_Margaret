import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .llm import generate_margaret_turn, generate_session_feedback
from .models import SessionState, TrainerInfo, TurnRecord, TurnRequest, UsageStats

load_dotenv()

TRAINER_NAME = os.getenv("TRAINER_NAME", "Clinical Educator / Duty Trainer")
TRAINER_CONTACT = os.getenv(
    "TRAINER_CONTACT", "trainer@agedcare-training.example | Ext. 4400"
)

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
SESSIONS_FILE = DATA_DIR / "sessions.json"

app = FastAPI(title="Margaret Simulation Backend")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

sessions: dict[str, SessionState] = {}


def _persist_sessions() -> None:
    try:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        payload = [s.model_dump() for s in sessions.values()]
        SESSIONS_FILE.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    except Exception as exc:
        print(f"Failed to persist sessions: {exc}")


def _load_sessions() -> None:
    try:
        if SESSIONS_FILE.exists():
            raw = json.loads(SESSIONS_FILE.read_text(encoding="utf-8"))
            for item in raw:
                s = SessionState.model_validate(item)
                sessions[s.id] = s
    except Exception as exc:
        print(f"Failed to load saved sessions: {exc}")


_load_sessions()


@app.get("/api/health")
def health():
    provider = os.getenv("LLM_PROVIDER", "gemini").lower()
    gemini_key = os.getenv("GEMINI_API_KEY", "")
    openai_key = os.getenv("OPENAI_API_KEY", "")
    has_gemini = bool(gemini_key) and gemini_key != "your_gemini_api_key_here"
    has_openai = bool(openai_key) and openai_key != "your_key_here"

    return {
        "ok": True,
        "provider": provider,
        "liveAiConfigured": has_openai if provider == "openai" else has_gemini,
        "trainerInfo": {"name": TRAINER_NAME, "contact": TRAINER_CONTACT},
    }


@app.post("/api/session", status_code=201)
def create_session():
    session_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    session = SessionState(
        id=session_id,
        createdAt=now,
        mode="in_character",
        comfortLevel=40,
        memoryNotes=[],
        history=[
            TurnRecord(
                id=str(uuid.uuid4()),
                speaker="margaret",
                text="Oh, hello... who's there? Are you one of the new carers? I was just sitting here keeping warm.",
                timestamp=now,
                comfortAfter=40,
            )
        ],
        usage=UsageStats(),
        trainerInfo=TrainerInfo(name=TRAINER_NAME, contact=TRAINER_CONTACT),
    )
    sessions[session_id] = session
    _persist_sessions()
    return {"session": session}


@app.get("/api/session/{session_id}")
def get_session(session_id: str):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"session": session}


@app.post("/api/session/{session_id}/turn")
async def post_turn(session_id: str, body: TurnRequest):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    text = body.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Message text is required")

    if session.mode != "in_character":
        raise HTTPException(
            status_code=400, detail=f"Session is already in {session.mode} mode"
        )

    try:
        result, used_mock = await generate_margaret_turn(session, text)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    session.history.append(
        TurnRecord(
            id=str(uuid.uuid4()),
            speaker="student",
            text=text,
            timestamp=datetime.now(timezone.utc).isoformat(),
            tone=result.studentTone,
        )
    )

    if result.distressDetected or result.outOfCharacter:
        session.mode = "trainer_redirect"
        session.history.append(
            TurnRecord(
                id=str(uuid.uuid4()),
                speaker="facilitator",
                text=result.reply,
                timestamp=datetime.now(timezone.utc).isoformat(),
                comfortAfter=session.comfortLevel,
            )
        )
    else:
        next_comfort = max(0, min(100, session.comfortLevel + result.comfortDelta))
        session.comfortLevel = next_comfort
        if result.memoryUpdate and result.memoryUpdate not in session.memoryNotes:
            session.memoryNotes.append(result.memoryUpdate)

        session.history.append(
            TurnRecord(
                id=str(uuid.uuid4()),
                speaker="margaret",
                text=result.reply,
                timestamp=datetime.now(timezone.utc).isoformat(),
                comfortAfter=next_comfort,
            )
        )

    _persist_sessions()
    return {
        "session": session,
        "latestReply": session.history[-1],
        "usedMock": used_mock,
    }


@app.post("/api/session/{session_id}/feedback")
async def post_feedback(session_id: str):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if not session.feedback:
        try:
            feedback, used_mock = await generate_session_feedback(session)
        except Exception as exc:
            raise HTTPException(status_code=500, detail=str(exc)) from exc
        session.feedback = feedback
        session.mode = "completed"
        _persist_sessions()
        return {"session": session, "usedMock": used_mock}

    return {"session": session, "usedMock": False}
