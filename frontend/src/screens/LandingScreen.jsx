import React, { useState, useEffect } from 'react';
import { Button, Card, StatusBanner, MicOrb3D, COLORS, TYPE_SCALE } from '../ui';
import { UnsupportedBrowserScreen } from './UnsupportedBrowserScreen';
import { LoginScreen } from './LoginScreen';
import { demoLogin } from './apiClient';

export function LandingScreen({ onStartDemo, onSelectSamplePatient }) {
  const [speechSupported, setSpeechSupported] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState(null);

  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  const handleTryDemo = async () => {
    setDemoError(null);
    setIsLoadingDemo(true);
    try {
      await demoLogin();
    } catch (err) {
      // If offline or server unreachable, still allow local demo nurse flow
      if (err?.status === 403) {
        setDemoError('Demo mode is disabled on the server. Please use Staff Sign In.');
        setIsLoadingDemo(false);
        return;
      }
    }
    setIsLoadingDemo(false);
    onStartDemo?.('nurse');
  };

  if (showLogin) {
    return (
      <LoginScreen
        isDemoMode={true}
        onLoginSuccess={(user) => onStartDemo?.(user?.role || 'nurse')}
        onBack={() => setShowLogin(false)}
      />
    );
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '1.5rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ marginBottom: '1rem' }}>
        <StatusBanner
          status="offline"
          message="Demo data only — Pre-consultation symptom intake (not medical advice)."
        />
      </div>

      {!speechSupported && (
        <div style={{ marginBottom: '1.25rem' }}>
          <UnsupportedBrowserScreen onTrySamplePatient={onSelectSamplePatient} />
        </div>
      )}

      {/* Distinctive Asymmetric Two-Column Layout with 3D Mic Visual Anchor */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
          alignItems: 'stretch'
        }}
      >
        {/* Left Column: Clinic Narrative & Primary Actions */}
        <Card elevation={2}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: COLORS.bgInset,
              color: COLORS.primaryLip,
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.85rem',
              fontWeight: '800',
              marginBottom: '0.75rem'
            }}
          >
            Ayushman Arogya Mandir • Village Health Intake
          </span>

          <h1 style={{ fontSize: '2.25rem', margin: '0 0 0.25rem 0', color: COLORS.textPrimary, fontWeight: '800', lineHeight: 1.15 }}>
            Aarogya Vani
          </h1>
          <p style={{ fontSize: '1.3rem', color: COLORS.primary, fontWeight: '700', margin: '0 0 0.85rem 0' }}>
            आरोग्य वाणी • ஆரோக்கிய வாணி
          </p>
          <p style={{ fontSize: '1.05rem', color: COLORS.textSecondary, margin: '0 0 1.25rem 0', lineHeight: 1.55 }}>
            A voice-first intake helper for rural clinics. Older patients speak naturally in Hindi or Tamil; doctors receive a structured English summary. Never diagnoses or prescribes.
          </p>

          {demoError && <StatusBanner status="error" message={demoError} />}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <Button
              variant="primary"
              size="xl"
              fullWidth={true}
              disabled={isLoadingDemo}
              onClick={handleTryDemo}
            >
              {isLoadingDemo ? 'Starting Demo Session...' : 'Try the demo'}
            </Button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => onSelectSamplePatient?.('hindiFever')}
              >
                Try a sample patient (Hindi)
              </Button>
              <Button
                variant="danger"
                size="lg"
                onClick={() => onSelectSamplePatient?.('tamilEmergency')}
              >
                Urgent Sample (Tamil)
              </Button>
            </div>

            <Button
              variant="secondary"
              size="lg"
              fullWidth={true}
              onClick={() => setShowLogin(true)}
            >
              Staff Sign In (Nurse / Doctor)
            </Button>
          </div>
        </Card>

        {/* Right Column: Tactile 3D Microphone Visual Anchor */}
        <Card elevation={3} title="Voice-First Intake Anchor">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.5rem 0' }}>
            <MicOrb3D
              status="idle"
              onClick={handleTryDemo}
              label="Tap to try voice intake"
            />
            <div
              style={{
                width: '100%',
                marginTop: '1rem',
                padding: '0.85rem 1rem',
                backgroundColor: COLORS.bgInset,
                borderRadius: '12px',
                border: `1px solid ${COLORS.borderCard}`,
                fontSize: '0.95rem',
                color: COLORS.textSecondary,
                lineHeight: 1.5
              }}
            >
              <strong style={{ color: COLORS.textPrimary, display: 'block', marginBottom: '0.25rem' }}>
                Built for Rural Shared Phones
              </strong>
              • Speaks slowly in Hindi &amp; Tamil<br />
              • Understands Hinglish / Tanglish &amp; medical terms<br />
              • Works offline with scripted sample flows
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
