import React, { useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';

interface VoiceControlsProps {
  disabled: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  interimText: string;
  voiceError: string | null;
  ttsEnabled: boolean;
  speechSupported: boolean;
  onToggleTts: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onSendText: (text: string) => void;
}

export const VoiceControls: React.FC<VoiceControlsProps> = ({
  disabled,
  isListening,
  isSpeaking,
  interimText,
  voiceError,
  ttsEnabled,
  speechSupported,
  onToggleTts,
  onStartListening,
  onStopListening,
  onSendText,
}) => {
  const [draft, setDraft] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || disabled) return;
    onSendText(cleaned);
    setDraft('');
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 12,
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            disabled={disabled || !speechSupported}
            onClick={isListening ? onStopListening : onStartListening}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 18px',
              borderRadius: 999,
              border: 'none',
              background: isListening ? '#dc2626' : '#0f766e',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
            {isListening ? 'Stop Listening' : 'Speak to Margaret'}
          </button>

          <span style={{ fontSize: 13, color: '#64748b' }}>
            {isListening
              ? interimText
                ? `Hearing: "${interimText}"`
                : 'Listening... speak naturally'
              : isSpeaking
                ? 'Margaret is speaking...'
                : speechSupported
                  ? 'Click to speak, or type below'
                  : 'Voice input unavailable in this browser — type below'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTts}
          title={ttsEnabled ? 'Mute voice reply' : 'Enable voice reply'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 12px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            background: '#f8fafc',
            color: '#334155',
            fontSize: 13,
          }}
        >
          {ttsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          {ttsEnabled ? 'Voice On' : 'Voice Muted'}
        </button>
      </div>

      {voiceError && (
        <div style={{ fontSize: 13, color: '#b91c1c', background: '#fef2f2', padding: '8px 12px', borderRadius: 8 }}>
          {voiceError}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={draft}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Or type your response here (fallback)..."
          style={{
            flex: 1,
            padding: '10px 12px',
            borderRadius: 8,
            border: '1px solid #cbd5e1',
            fontSize: 14,
          }}
        />
        <button
          type="submit"
          disabled={disabled || !draft.trim()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#1e293b',
            color: '#ffffff',
            fontWeight: 500,
            fontSize: 14,
          }}
        >
          <Send size={15} />
          Send
        </button>
      </form>
    </div>
  );
};
