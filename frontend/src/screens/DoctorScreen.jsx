import React from 'react';
import { Button, Card } from '../ui';

export function DoctorScreen({ summaries = [], onBackToNurse }) {
  const sampleSummaries = summaries.length > 0 ? summaries : [
    {
      tokenNumber: 'A-101',
      patientId: 'patient-8831',
      chiefComplaint: 'High fever and dry cough with body pain',
      duration: '2 days',
      severity: '7/10 (High)',
      bodyLocation: 'Throat and full body aches',
      associatedSymptoms: { fever: 'Reported with chills', vomiting: 'None' },
      medicinesTaken: 'Paracetamol 650mg OTC from local shop',
      existingIllnesses: 'Hypertension on daily medication',
      isUrgent: false,
      intakeLanguage: 'hi',
      timestamp: new Date().toLocaleTimeString()
    }
  ];

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ margin: 0, color: '#0f172a' }}>Doctor Intake Dashboard</h2>
          <span style={{ fontSize: '0.95rem', color: '#64748b' }}>Structured Pre-Consultation Summaries (Intake only, not advice)</span>
        </div>
        <Button variant="secondary" size="sm" onClick={onBackToNurse}>
          Nurse Station
        </Button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {sampleSummaries.map((item, idx) => (
          <Card key={idx} isUrgent={item.isUrgent} title={`Token #${item.tokenNumber}`}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Chief Complaint:</span>
                <strong style={{ fontSize: '1.1rem', color: '#0f172a' }}>{item.chiefComplaint}</strong>
              </div>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Duration & Severity:</span>
                <span style={{ color: '#0f172a' }}>{item.duration} • Severity: {item.severity}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Body Location:</span>
                <span style={{ color: '#0f172a' }}>{item.bodyLocation}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Medicines Taken:</span>
                <span style={{ color: '#0f172a' }}>{item.medicinesTaken}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Known History:</span>
                <span style={{ color: '#0f172a' }}>{item.existingIllnesses}</span>
              </div>
              <div>
                <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'block' }}>Intake Language:</span>
                <span style={{ color: '#0f172a' }}>{item.intakeLanguage === 'ta' ? 'Tamil' : 'Hindi'} ({item.timestamp})</span>
              </div>
            </div>

            <div style={{ backgroundColor: '#f1f5f9', padding: '0.5rem 0.75rem', borderRadius: '6px', fontSize: '0.8rem', color: '#475569' }}>
              ⚠️ NOTICE: Clinical intake record collected via voice. Not a medical diagnosis or treatment plan.
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
