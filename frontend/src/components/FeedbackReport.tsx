import React from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { FeedbackCriterion, FeedbackReport as FeedbackReportType, UsageStats } from '../types';

interface FeedbackReportProps {
  feedback: FeedbackReportType;
  usage: UsageStats;
  onStartNew: () => void;
}

const CriterionCard: React.FC<{ title: string; item: FeedbackCriterion }> = ({ title, item }) => {
  const badgeColor =
    item.rating === 'Strong'
      ? { bg: '#dcfce7', text: '#166534' }
      : item.rating === 'Developing'
        ? { bg: '#fef9c3', text: '#854d0e' }
        : { bg: '#fee2e2', text: '#991b1b' };

  return (
    <div
      style={{
        background: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        padding: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
        <strong style={{ fontSize: 15 }}>{title}</strong>
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: 999,
            background: badgeColor.bg,
            color: badgeColor.text,
          }}
        >
          {item.rating}
        </span>
      </div>
      <p style={{ margin: '0 0 6px 0', fontSize: 14, color: '#334155' }}>{item.summary}</p>
      <p style={{ margin: 0, fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>{item.evidence}</p>
    </div>
  );
};

export const FeedbackReport: React.FC<FeedbackReportProps> = ({ feedback, usage, onStartNew }) => {
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e' }}>
          <CheckCircle2 size={22} />
          <h2 style={{ margin: 0, fontSize: 18 }}>End-of-Session Feedback</h2>
        </div>

        <button
          type="button"
          onClick={onStartNew}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 8,
            border: 'none',
            background: '#0f766e',
            color: '#ffffff',
            fontWeight: 600,
            fontSize: 13,
          }}
        >
          <RotateCcw size={15} />
          New Practice Session
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <CriterionCard title="Communication" item={feedback.communication} />
        <CriterionCard title="Consent" item={feedback.consent} />
        <CriterionCard title="Dignity" item={feedback.dignity} />
      </div>

      <div
        style={{
          background: '#f0fdfa',
          border: '1px solid #99f6e4',
          borderRadius: 8,
          padding: 12,
          fontSize: 14,
          color: '#115e59',
        }}
      >
        <strong>Key Takeaway:</strong> {feedback.overallTakeaway}
      </div>

      <div style={{ fontSize: 12, color: '#64748b' }}>
        Session telemetry: {usage.turns} turns · {usage.inputTokens + usage.outputTokens} tokens · Estimated API cost: $
        {usage.estimatedCostUsd.toFixed(5)} USD
      </div>
    </div>
  );
};
