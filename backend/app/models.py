from typing import Literal, Optional
from pydantic import BaseModel

SessionMode = Literal["in_character", "trainer_redirect", "completed"]
StudentTone = Literal["patient_respectful", "rushed_forceful", "neutral"]
Speaker = Literal["student", "margaret", "facilitator"]


class TurnRecord(BaseModel):
    id: str
    speaker: Speaker
    text: str
    timestamp: str
    tone: Optional[StudentTone] = None
    comfortAfter: Optional[int] = None


class UsageStats(BaseModel):
    inputTokens: int = 0
    outputTokens: int = 0
    turns: int = 0
    estimatedCostUsd: float = 0.0


class FeedbackCriterion(BaseModel):
    rating: Literal["Strong", "Developing", "Needs Attention"]
    summary: str
    evidence: str


class FeedbackReport(BaseModel):
    communication: FeedbackCriterion
    consent: FeedbackCriterion
    dignity: FeedbackCriterion
    overallTakeaway: str


class TrainerInfo(BaseModel):
    name: str
    contact: str


class SessionState(BaseModel):
    id: str
    createdAt: str
    mode: SessionMode
    comfortLevel: int
    memoryNotes: list[str]
    history: list[TurnRecord]
    usage: UsageStats
    trainerInfo: TrainerInfo
    feedback: Optional[FeedbackReport] = None


class LlmTurnResult(BaseModel):
    reply: str
    studentTone: StudentTone
    comfortDelta: int
    memoryUpdate: Optional[str] = None
    distressDetected: bool = False
    outOfCharacter: bool = False


class TurnRequest(BaseModel):
    text: str
