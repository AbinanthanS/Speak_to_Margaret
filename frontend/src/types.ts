export type SessionMode = 'in_character' | 'trainer_redirect' | 'completed';

export type StudentTone = 'patient_respectful' | 'rushed_forceful' | 'neutral';

export interface TurnRecord {
  id: string;
  speaker: 'student' | 'margaret' | 'facilitator';
  text: string;
  timestamp: string;
  tone?: StudentTone;
  comfortAfter?: number;
}

export interface UsageStats {
  inputTokens: number;
  outputTokens: number;
  turns: number;
  estimatedCostUsd: number;
}

export interface FeedbackCriterion {
  rating: 'Strong' | 'Developing' | 'Needs Attention';
  summary: string;
  evidence: string;
}

export interface FeedbackReport {
  communication: FeedbackCriterion;
  consent: FeedbackCriterion;
  dignity: FeedbackCriterion;
  overallTakeaway: string;
}

export interface SessionState {
  id: string;
  createdAt: string;
  mode: SessionMode;
  comfortLevel: number;
  memoryNotes: string[];
  history: TurnRecord[];
  usage: UsageStats;
  trainerInfo: {
    name: string;
    contact: string;
  };
  feedback?: FeedbackReport;
}
