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
    <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '1.5rem 1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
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

      {/* Asymmetric Clinic Counter Layout with 3D Clay Mic Visual Anchor */}
      <div className="av-landing-grid">
        {/* Left Column (1.25fr): Display Narrative & Tactile Keys */}
        <Card elevation={2}>
          <span
            style={{
              display: 'inline-block',
              backgroundColor: COLORS.marigoldBg,
              color: COLORS.marigoldText,
              border: `1px solid ${COLORS.marigold}`,
              padding: '0.3rem 0.8rem',
              borderRadius: '9999px',
              fontSize: '0.82rem',
              fontWeight: '800',
              marginBottom: '0.85rem'
            }}
          >
            Ayushman Arogya Mandir • Shared Counter Phone
          </span>

          <h1
            style={{
              fontFamily: TYPE_SCALE.displayFontFamily,
              fontSize: 'clamp(2rem, 5vw, 2.75rem)',
              margin: '0 0 0.3rem 0',
              color: COLORS.textPrimary,
              fontWeight: '700',
              lineHeight: 1.1
            }}
          >
            Aarogya Vani
          </h1>
          <p
            style={{
              fontFamily: TYPE_SCALE.patientFontFamily,
              fontSize: '1.25rem',
              color: COLORS.primary,
              fontWeight: '700',
              margin: '0 0 0.85rem 0'
            }}
          >
            आरोग्य वाणी • ஆரோக்கிய வாணி
          </p>
          <p style={{ fontSize: '1.08rem', color: COLORS.textSecondary, margin: '0 0 1.4rem 0', lineHeight: 1.55, maxWidth: '48ch' }}>
            Voice-first symptom intake for Hindi and Tamil patients. Captures structured clinical notes for doctors — never diagnoses or suggests medicines.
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

        {/* Right Column (0.75fr): Clay 3D Mic Visual Anchor */}
        <Card elevation={3} title="Voice-First Intake Anchor">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '0.75rem 0 0.25rem 0' }}>
            <MicOrb3D
              status="idle"
              onClick={handleTryDemo}
              label="Tap to start intake"
            />
            <p style={{ margin: '0.75rem 0 0 0', textAlign: 'center', fontSize: '0.92rem', color: COLORS.textSecondary, lineHeight: 1.5 }}>
              Speaks slowly in Hindi &amp; Tamil with Hinglish/Tanglish support.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
