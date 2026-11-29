import React from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';

export function DoctorScreen({ summaries = [], onBackToNurse, isLoading = false, error = null }) {
  return (
    <div style={{ maxWidth: '820px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: COLORS.textPrimary, fontSize: '1.6rem', fontWeight: '800' }}>Doctor Intake Dashboard</h2>
          <span style={{ fontSize: '0.95rem', color: COLORS.textSecondary }}>
            Structured Pre-Consultation Summaries (Intake only — not medical advice)
          </span>
        </div>
        <Button variant="secondary" size="lg" onClick={onBackToNurse}>
          Nurse Station
        </Button>
      </div>

      {isLoading && <StatusBanner status="thinking" message="Loading confirmed patient summaries..." />}
      {error && <StatusBanner status="error" message={error} />}

      {!isLoading && summaries.length === 0 ? (
        <Card elevation={1} title="No Patient Summaries Yet">
          <StatusBanner status="idle" message="Waiting for the first confirmed patient intake from the Nurse Station." />
          <p style={{ color: COLORS.textSecondary, margin: '0 0 1rem 0' }}>
            Once a patient completes voice intake and confirms their readback, their structured English summary and token number will appear here.
          </p>
          <Button variant="primary" size="lg" onClick={onBackToNurse}>
            Go to Nurse Station
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {summaries.map((item, idx) => (
            <Card key={item.tokenNumber || idx} isUrgent={item.isUrgent} elevation={item.isUrgent ? 3 : 2} title={`Token #${item.tokenNumber}`}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Chief Complaint</span>
                  <strong style={{ fontSize: '1.1rem', color: COLORS.textPrimary }}>{item.chiefComplaint}</strong>
                </div>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Duration & Severity</span>
                  <span style={{ color: COLORS.textPrimary }}>{item.duration || 'Not specified'} • {item.severity || 'Not specified'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Body Location</span>
                  <span style={{ color: COLORS.textPrimary }}>{item.bodyLocation || 'Not specified'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Associated Symptoms</span>
                  <span style={{ color: COLORS.textPrimary }}>
                    Fever: {item.associatedSymptoms?.fever || 'None reported'} • Vomiting: {item.associatedSymptoms?.vomiting || 'None reported'}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Medicines Taken</span>
                  <span style={{ color: COLORS.textPrimary }}>{item.medicinesTaken || 'None reported'}</span>
                </div>
                <div>
                  <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Existing History & Language</span>
                  <span style={{ color: COLORS.textPrimary }}>
                    {item.existingIllnesses || 'None reported'} ({item.intakeLanguage === 'ta' ? 'Tamil' : 'Hindi'})
                  </span>
                </div>
              </div>

              <div style={{ backgroundColor: COLORS.bgInset, padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.85rem', color: COLORS.textSecondary, fontWeight: '600' }}>
                INTAKE SUMMARY ONLY — NOT A MEDICAL DIAGNOSIS OR PRESCRIPTION
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
