import React, { useState, useEffect } from 'react';
import { Button, Card } from '../ui';

export function LandingScreen({ onStartDemo, onSelectSamplePatient }) {
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  return (
    <div style={{ maxWidth: '650px', margin: '0 auto', padding: '1.5rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{ display: 'inline-block', backgroundColor: '#e0f2fe', color: '#0369a1', padding: '0.5rem 1rem', borderRadius: '9999px', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
          National Health Mission • Ayushman Arogya Mandir
        </div>
        <h1 style={{ fontSize: '2.5rem', margin: '0.25rem 0', color: '#0f172a' }}>
          Aarogya Vani
        </h1>
        <p style={{ fontSize: '1.4rem', color: '#0284c7', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
          आरोग्य वाणी • ஆரோக்கிய வாணி
        </p>
        <p style={{ fontSize: '1.1rem', color: '#64748b', margin: 0 }}>
          Voice-First Rural Symptom Intake Helper (Clinical Intake, Not Medical Advice)
        </p>
      </div>

      {!speechSupported && (
        <Card isUrgent={true} title="Browser Speech Notice">
          <p style={{ fontSize: '1.1rem', color: '#991b1b', margin: '0 0 1rem 0', fontWeight: '600' }}>
            Please open this app in Google Chrome for live Web Speech microphone support.
          </p>
          <p style={{ color: '#475569', margin: '0 0 1rem 0' }}>
            You can still test all intake flows immediately using our offline scripted simulation:
          </p>
          <Button
            variant="warning"
            size="xl"
            fullWidth={true}
            onClick={() => onSelectSamplePatient('hindiFever')}
          >
            Try a sample patient (Offline Demo)
          </Button>
        </Card>
      )}

      <Card title="Quick Start & Demos">
        <p style={{ color: '#475569', fontSize: '1.1rem', marginBottom: '1.5rem' }}>
          Designed for village health centres in India. Patients speak in Hindi or Tamil with rural accents; doctors receive a structured English summary.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Button
            variant="primary"
            size="xl"
            fullWidth={true}
            onClick={() => onStartDemo('nurse')}
          >
            Try the demo (Nurse Session)
          </Button>

          <Button
            variant="secondary"
            size="lg"
            fullWidth={true}
            onClick={() => onSelectSamplePatient('hindiFever')}
          >
            Run Scripted Sample: Fever & Cough (Hindi)
          </Button>

          <Button
            variant="danger"
            size="lg"
            fullWidth={true}
            onClick={() => onSelectSamplePatient('tamilEmergency')}
          >
            Run Scripted Sample: Chest Pain Red Flag (Tamil)
          </Button>
        </div>
      </Card>

      <div style={{ textAlign: 'center', fontSize: '0.85rem', color: '#94a3b8', marginTop: '1.5rem' }}>
        No cloud API key required • Uses Browser Web Speech API • Zero diagnostic advice
      </div>
    </div>
  );
}
