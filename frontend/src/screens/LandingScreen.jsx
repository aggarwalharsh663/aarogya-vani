import React, { useState, useEffect } from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';

export function LandingScreen({ onStartDemo, onSelectSamplePatient }) {
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <Card elevation={2}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <span style={{ backgroundColor: COLORS.bgInset, color: COLORS.primaryLip, padding: '0.35rem 0.85rem', borderRadius: '9999px', fontWeight: '800', fontSize: '0.85rem' }}>
            Ayushman Arogya Mandir • Village Health Intake
          </span>
          <span style={{ fontSize: '0.85rem', fontWeight: '700', color: COLORS.textSecondary }}>
            Intake only — Not medical advice
          </span>
        </div>

        <h1 style={{ fontSize: '2.15rem', margin: '0 0 0.25rem 0', color: COLORS.textPrimary, fontWeight: '800' }}>
          Aarogya Vani
        </h1>
        <p style={{ fontSize: '1.35rem', color: COLORS.primary, fontWeight: '700', margin: '0 0 0.75rem 0' }}>
          आरोग्य वाणी • ஆரோக்கிய வாணி
        </p>
        <p style={{ fontSize: '1.05rem', color: COLORS.textSecondary, margin: '0 0 1.25rem 0', lineHeight: 1.5 }}>
          Voice-first symptom intake helper for village health centres. Patients speak comfortably in Hindi or Tamil; doctors receive a structured English intake summary.
        </p>

        {!speechSupported && (
          <div style={{ marginBottom: '1.25rem' }}>
            <StatusBanner status="unsupported" message="Please open this app in Google Chrome for live microphone speech recognition." />
            <Button
              variant="warning"
              size="xl"
              fullWidth={true}
              onClick={() => onSelectSamplePatient('hindiFever')}
            >
              Try a sample patient (Offline Demo)
            </Button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <Button
            variant="primary"
            size="xl"
            fullWidth={true}
            onClick={() => onStartDemo('nurse')}
          >
            Try the demo (Start Nurse Session)
          </Button>

          <Button
            variant="secondary"
            size="lg"
            fullWidth={true}
            onClick={() => onSelectSamplePatient('hindiFever')}
          >
            Try a sample patient: Hindi Fever & Cough (Offline)
          </Button>

          <Button
            variant="danger"
            size="lg"
            fullWidth={true}
            onClick={() => onSelectSamplePatient('tamilEmergency')}
          >
            Try a sample patient: Tamil Chest Pain Red Flag (Offline)
          </Button>
        </div>
      </Card>

      <p style={{ textAlign: 'center', fontSize: '0.9rem', color: COLORS.textSecondary, marginTop: '0.5rem' }}>
        Works with zero API keys • Uses Browser Web Speech API + Offline Scripted Mode
      </p>
    </div>
  );
}
