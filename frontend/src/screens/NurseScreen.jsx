import React, { useState } from 'react';
import { Button, Card } from '../ui';

export function NurseScreen({ onStartIntake, onViewDoctorScreen, urgentSessions = [] }) {
  const [selectedLang, setSelectedLang] = useState('hi');

  return (
    <div style={{ maxWidth: '650px', margin: '0 auto', padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Nurse Station</h2>
          <span style={{ fontSize: '0.95rem', color: '#64748b' }}>Aarogya Health Centre • Active Shift</span>
        </div>
        <Button variant="secondary" size="sm" onClick={onViewDoctorScreen}>
          Doctor View
        </Button>
      </div>

      {urgentSessions.length > 0 && (
        <Card isUrgent={true} title="URGENT PATIENT ALERTS">
          {urgentSessions.map((session, idx) => (
            <div key={idx} style={{ padding: '0.75rem', backgroundColor: '#fee2e2', borderRadius: '8px', marginBottom: '0.5rem' }}>
              <strong>Token #{session.tokenNumber}:</strong> {session.reason}
            </div>
          ))}
        </Card>
      )}

      <Card title="Start New Patient Intake">
        <p style={{ color: '#475569', fontSize: '1.1rem', marginBottom: '1.25rem' }}>
          Select the patient's comfortable language and hand over the phone:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <button
            onClick={() => setSelectedLang('hi')}
            style={{
              padding: '1.5rem 1rem',
              borderRadius: '12px',
              border: selectedLang === 'hi' ? '3px solid #0284c7' : '2px solid #cbd5e1',
              backgroundColor: selectedLang === 'hi' ? '#f0f9ff' : '#ffffff',
              cursor: 'pointer',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#0f172a' }}>हिन्दी</div>
            <div style={{ color: '#64748b', fontSize: '1rem', marginTop: '0.25rem' }}>Hindi</div>
          </button>

          <button
            onClick={() => setSelectedLang('ta')}
            style={{
              padding: '1.5rem 1rem',
              borderRadius: '12px',
              border: selectedLang === 'ta' ? '3px solid #0284c7' : '2px solid #cbd5e1',
              backgroundColor: selectedLang === 'ta' ? '#f0f9ff' : '#ffffff',
              cursor: 'pointer',
              textAlign: 'center'
            }}
          >
            <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#0f172a' }}>தமிழ்</div>
            <div style={{ color: '#64748b', fontSize: '1rem', marginTop: '0.25rem' }}>Tamil</div>
          </button>
        </div>

        <Button
          variant="primary"
          size="xl"
          fullWidth={true}
          onClick={() => onStartIntake(selectedLang)}
        >
          New Patient (मरीज शुरू करें / தொடங்கு)
        </Button>
      </Card>
    </div>
  );
}
