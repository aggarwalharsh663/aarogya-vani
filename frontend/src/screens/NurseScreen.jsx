import React, { useState } from 'react';
import { Button, KeyButton, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';

export function NurseScreen({ onStartIntake, onViewDoctorScreen, urgentSessions = [] }) {
  const [selectedLang, setSelectedLang] = useState('hi');

  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: COLORS.textPrimary, fontSize: '1.6rem', fontWeight: '800' }}>Nurse Station</h2>
          <span style={{ fontSize: '0.95rem', color: COLORS.textSecondary }}>Aarogya Sub-Centre • Shared Intake Phone</span>
        </div>
        <Button variant="secondary" size="lg" onClick={onViewDoctorScreen}>
          Doctor Screen
        </Button>
      </div>

      {urgentSessions.length > 0 && (
        <Card isUrgent={true} elevation={3} title="URGENT PATIENT ALERTS">
          <StatusBanner status="urgent" message="Immediate nurse attention required for flagged patient(s)" />
          {urgentSessions.map((session, idx) => (
            <div
              key={idx}
              style={{
                padding: '0.85rem 1rem',
                backgroundColor: '#FEE2E2',
                borderRadius: '10px',
                border: `1px solid ${COLORS.danger}`,
                marginBottom: '0.5rem',
                color: COLORS.textPrimary,
                fontWeight: '600'
              }}
            >
              <strong>Token #{session.tokenNumber}:</strong> {session.reason}
            </div>
          ))}
        </Card>
      )}

      <Card elevation={2} title="New Patient — Pick Language">
        <p style={{ color: COLORS.textSecondary, fontSize: '1.05rem', margin: '0 0 1.25rem 0' }}>
          Tap the patient&apos;s language below, then tap <strong>New Patient</strong> and hand over the phone:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
          <KeyButton
            tone="neutral"
            selected={selectedLang === 'hi'}
            ariaPressed={selectedLang === 'hi'}
            subLabel="Hindi"
            onClick={() => setSelectedLang('hi')}
          >
            हिन्दी
          </KeyButton>

          <KeyButton
            tone="neutral"
            selected={selectedLang === 'ta'}
            ariaPressed={selectedLang === 'ta'}
            subLabel="Tamil"
            onClick={() => setSelectedLang('ta')}
          >
            தமிழ்
          </KeyButton>
        </div>

        <Button
          variant="primary"
          size="xl"
          fullWidth={true}
          onClick={() => onStartIntake(selectedLang)}
        >
          New Patient ({selectedLang === 'ta' ? 'தொடங்கு' : 'नया मरीज शुरू करें'})
        </Button>
      </Card>
    </div>
  );
}
