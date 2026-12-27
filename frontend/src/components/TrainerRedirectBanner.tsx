import React from 'react';
import { ShieldAlert, PhoneCall } from 'lucide-react';

interface TrainerRedirectBannerProps {
  trainerInfo: {
    name: string;
    contact: string;
  };
  onEndAndGetFeedback: () => void;
  onStartNew: () => void;
}

export const TrainerRedirectBanner: React.FC<TrainerRedirectBannerProps> = ({
  trainerInfo,
  onEndAndGetFeedback,
  onStartNew,
}) => {
  return (
    <div
      role="alert"
      style={{
        background: '#fff7ed',
        border: '2px solid #f97316',
        borderRadius: 12,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#9a3412' }}>
        <ShieldAlert size={24} />
        <h3 style={{ margin: 0, fontSize: 17 }}>Simulation Paused — Support Available</h3>
      </div>

      <p style={{ margin: 0, fontSize: 14, color: '#7c2d12' }}>
        We stepped out of character because it sounded like you may be feeling distressed or overwhelmed.
        Your wellbeing comes first. Please take a break and connect with your trainer before continuing.
      </p>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid #fed7aa',
          borderRadius: 8,
          padding: 12,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 14,
          color: '#1e293b',
        }}
      >
        <PhoneCall size={18} color="#ea580c" />
        <div>
          <strong>{trainerInfo.name}:</strong> {trainerInfo.contact}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onEndAndGetFeedback}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#1e293b',
            fontWeight: 500,
            fontSize: 13,
          }}
        >
          View Session Summary
        </button>
        <button
          type="button"
          onClick={onStartNew}
          style={{
            padding: '8px 14px',
            borderRadius: 8,
            border: 'none',
            background: '#0f766e',
            color: '#ffffff',
            fontWeight: 500,
            fontSize: 13,
          }}
        >
          Start Fresh Session
        </button>
      </div>
    </div>
  );
};
