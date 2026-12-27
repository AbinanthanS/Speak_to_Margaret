import React, { useEffect, useRef } from 'react';
import { TurnRecord } from '../types';

interface TranscriptProps {
  history: TurnRecord[];
  showTrainerTelemetry: boolean;
}

export const Transcript: React.FC<TranscriptProps> = ({ history, showTrainerTelemetry }) => {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history.length]);

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: 16,
        minHeight: 300,
        maxHeight: 420,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {history.map((turn) => {
        const isStudent = turn.speaker === 'student';
        const isFacilitator = turn.speaker === 'facilitator';

        return (
          <div
            key={turn.id}
            style={{
              alignSelf: isStudent ? 'flex-end' : 'flex-start',
              maxWidth: '82%',
              background: isFacilitator
                ? '#fff7ed'
                : isStudent
                  ? '#0f766e'
                  : '#f1f5f9',
              color: isStudent ? '#ffffff' : '#1e293b',
              border: isFacilitator ? '1px solid #fdba74' : 'none',
              padding: '10px 14px',
              borderRadius: 12,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                marginBottom: 4,
                opacity: 0.8,
              }}
            >
              {isStudent ? 'Student (You)' : isFacilitator ? 'Simulation Facilitator' : 'Margaret (82)'}
            </div>
            <div style={{ fontSize: 14 }}>{turn.text}</div>

            {showTrainerTelemetry && turn.tone && (
              <div style={{ marginTop: 6, fontSize: 11, opacity: 0.85 }}>
                Detected tone: <strong>{turn.tone.replace('_', ' / ')}</strong>
              </div>
            )}
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
};
