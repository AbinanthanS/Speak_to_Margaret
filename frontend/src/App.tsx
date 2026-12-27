import React, { useCallback, useEffect, useState } from 'react';
import { ClipboardCheck, Eye, EyeOff, HeartHandshake, RotateCcw } from 'lucide-react';
import { FeedbackReport } from './components/FeedbackReport';
import { TrainerRedirectBanner } from './components/TrainerRedirectBanner';
import { Transcript } from './components/Transcript';
import { VoiceControls } from './components/VoiceControls';
import { useVoice } from './hooks/useVoice';
import { SessionState } from './types';

export function App() {
  const [session, setSession] = useState<SessionState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveAiConfigured, setLiveAiConfigured] = useState<boolean | null>(null);
  const [showTrainerTelemetry, setShowTrainerTelemetry] = useState(true);

  const handleVoiceTranscript = useCallback(
    (spokenText: string) => {
      void sendTurn(spokenText);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [session?.id, session?.mode]
  );

  const voice = useVoice(handleVoiceTranscript);

  const startNewSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    voice.stopSpeaking();
    try {
      const [healthRes, sessionRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/session', { method: 'POST' }),
      ]);
      if (healthRes.ok) {
        const health = (await healthRes.json()) as { liveAiConfigured: boolean };
        setLiveAiConfigured(health.liveAiConfigured);
      }
      if (!sessionRes.ok) {
        throw new Error('Failed to start simulation session');
      }
      const data = (await sessionRes.json()) as { session: SessionState };
      setSession(data.session);
      const opening = data.session.history[0];
      if (opening) {
        voice.speak(opening.text, 'margaret');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to backend');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void startNewSession();
  }, [startNewSession]);

  async function sendTurn(text: string) {
    if (!session || session.mode !== 'in_character') return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/session/${session.id}/turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as {
        session?: SessionState;
        latestReply?: { speaker: 'margaret' | 'facilitator'; text: string };
        error?: string;
      };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Failed to send turn');
      }
      setSession(data.session);
      if (data.latestReply) {
        voice.speak(
          data.latestReply.text,
          data.latestReply.speaker === 'facilitator' ? 'facilitator' : 'margaret'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error sending message');
    } finally {
      setLoading(false);
    }
  }

  async function endAndGetFeedback() {
    if (!session) return;
    setLoading(true);
    setError(null);
    voice.stopSpeaking();
    try {
      const res = await fetch(`/api/session/${session.id}/feedback`, {
        method: 'POST',
      });
      const data = (await res.json()) as { session?: SessionState; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Failed to generate feedback');
      }
      setSession(data.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error generating feedback');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px 16px 48px', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Header */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#0f766e' }}>
            <HeartHandshake size={24} />
            <h1 style={{ margin: 0, fontSize: 22 }}>Margaret — Care Communication Practice</h1>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: '#475569' }}>
            Scenario: Margaret (82) has mild memory loss and is reluctant to take a shower. Speak calmly, respect her choices, and build trust.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setShowTrainerTelemetry((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: 13,
            }}
          >
            {showTrainerTelemetry ? <EyeOff size={15} /> : <Eye size={15} />}
            {showTrainerTelemetry ? 'Hide Demo Telemetry' : 'Show Demo Telemetry'}
          </button>

          {session && session.mode === 'in_character' && (
            <button
              type="button"
              disabled={loading || session.history.length < 2}
              onClick={() => void endAndGetFeedback()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 8,
                border: 'none',
                background: '#1e293b',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              <ClipboardCheck size={15} />
              End & Get Feedback
            </button>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void startNewSession()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: 13,
            }}
          >
            <RotateCcw size={15} />
            Restart
          </button>
        </div>
      </header>

      {liveAiConfigured === false && (
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            color: '#1e40af',
            padding: '10px 14px',
            borderRadius: 10,
            fontSize: 13,
          }}
        >
          <strong>Demo Fallback Mode:</strong> No API key detected in <code>backend/.env</code>. Using built-in deterministic responses. Add a free <code>GEMINI_API_KEY</code> in <code>backend/.env</code> for full live AI responses.
        </div>
      )}

      {error && (
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: 12, borderRadius: 10, fontSize: 14 }}>
          {error}
        </div>
      )}

      {/* Optional Demo / Trainer Telemetry */}
      {session && showTrainerTelemetry && (
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ flex: '1 1 240px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
              <span>Margaret’s Comfort & Trust</span>
              <strong>{session.comfortLevel}/100</strong>
            </div>
            <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${session.comfortLevel}%`,
                  height: '100%',
                  background: session.comfortLevel >= 60 ? '#16a34a' : session.comfortLevel >= 35 ? '#0f766e' : '#dc2626',
                  transition: 'width 0.3s ease',
                }}
              />
            </div>
          </div>

          <div style={{ flex: '2 1 300px', fontSize: 13, color: '#475569' }}>
            <strong>Memory Notes:</strong>{' '}
            {session.memoryNotes.length > 0 ? session.memoryNotes.join(' · ') : 'None yet'}
          </div>
        </div>
      )}

      {/* Distress Redirect Banner */}
      {session?.mode === 'trainer_redirect' && (
        <TrainerRedirectBanner
          trainerInfo={session.trainerInfo}
          onEndAndGetFeedback={() => void endAndGetFeedback()}
          onStartNew={() => void startNewSession()}
        />
      )}

      {/* Conversation Transcript */}
      {session && (
        <Transcript history={session.history} showTrainerTelemetry={showTrainerTelemetry} />
      )}

      {/* Voice + Text Controls */}
      {session && session.mode === 'in_character' && (
        <VoiceControls
          disabled={loading}
          isListening={voice.isListening}
          isSpeaking={voice.isSpeaking}
          interimText={voice.interimText}
          voiceError={voice.voiceError}
          ttsEnabled={voice.ttsEnabled}
          speechSupported={voice.speechSupported}
          onToggleTts={() => voice.setTtsEnabled((v) => !v)}
          onStartListening={voice.startListening}
          onStopListening={voice.stopListening}
          onSendText={(text) => void sendTurn(text)}
        />
      )}

      {/* End-of-Session Feedback */}
      {session?.feedback && (
        <FeedbackReport
          feedback={session.feedback}
          usage={session.usage}
          onStartNew={() => void startNewSession()}
        />
      )}
    </div>
  );
}

export default App;
