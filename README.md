# Margaret — Aged Care Voice Simulation Prototype

A lightweight web prototype where a student speaks with **Margaret**, a fictional 82-year-old resident with mild memory loss who is reluctant to take a shower.

## Tech Stack
- **Frontend**: React + TypeScript + Vite (`frontend/`)
- **Voice I/O**: Browser Web Speech API (`SpeechRecognition` + `SpeechSynthesis`) at $0 cost in Chrome/Edge, with a text input fallback
- **Backend**: Python + FastAPI + Uvicorn (`backend/`)
- **AI Engine**: Google Gemini (`gemini-2.5-flash` free tier) or any OpenAI-compatible API, with a built-in deterministic demo fallback

## Features
- **In-Character Persona & Memory**: Margaret remembers earlier promises and details from the conversation while exhibiting realistic mild memory loss.
- **Tone Adaptation**: Responds defensively/anxiously to rushed or forceful language and warms up to patient, respectful, choice-based communication.
- **Safety Guardrail**: Steps out of character as a Simulation Facilitator if the student expresses genuine distress, pausing the session and directing them to a trainer.
- **End-of-Session Feedback**: Evaluates **Communication**, **Consent**, and **Dignity** with concrete evidence from the transcript, plus token/cost telemetry.

## Quick Start

### 1. Python Backend
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Add your free GEMINI_API_KEY from https://aistudio.google.com/ (optional: runs in demo fallback mode without a key)
uvicorn app.main:app --reload --port 3001
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge and allow microphone access.
