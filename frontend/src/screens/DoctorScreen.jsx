import React, { useState, useEffect } from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { fetchDoctorSummaries, getAuthSession } from './apiClient';
import { buildReadback } from '../../../voice-core/src/voiceCore.mjs';

export function DoctorScreen({ summaries = [], onBackToNurse, isLoading: propLoading = false, error: propError = null }) {
  const [apiSummaries, setApiSummaries] = useState([]);
  const [selectedToken, setSelectedToken] = useState(null);
  const [viewMode, setViewMode] = useState('en'); // 'en' | 'regional'
  const [isLoading, setIsLoading] = useState(propLoading);
  const [error, setError] = useState(propError);

  const { user, token, isDemoMode } = getAuthSession();

  useEffect(() => {
    let mounted = true;
    if (token && (user?.role === 'doctor' || user?.role === 'admin')) {
      setIsLoading(true);
      fetchDoctorSummaries()
        .then((rows) => {
          if (mounted && Array.isArray(rows)) {
            setApiSummaries(rows);
          }
        })
        .catch((err) => {
          if (mounted) setError(err.message);
        })
        .finally(() => {
          if (mounted) setIsLoading(false);
        });
    }
    return () => { mounted = false; };
  }, [token, user?.role]);

  const combinedSummaries = [...summaries, ...apiSummaries];
  const activeItem = combinedSummaries.find(s => s.tokenNumber === selectedToken) || combinedSummaries[0] || null;

  return (
    <div style={{ maxWidth: '880px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: COLORS.textPrimary, fontSize: '1.6rem', fontWeight: '800' }}>Doctor Intake Dashboard</h2>
          <span style={{ fontSize: '0.95rem', color: COLORS.textSecondary, fontWeight: '600' }}>
            This is intake, not medical advice — Pre-consultation symptom summaries only
          </span>
        </div>
        <Button variant="secondary" size="lg" onClick={onBackToNurse}>
          Nurse Station
        </Button>
      </div>

      {isDemoMode && (
        <StatusBanner status="offline" message="Demo data only — DEMO_MODE is active." />
      )}
      {isLoading && <StatusBanner status="thinking" message="Loading confirmed patient summaries..." />}
      {error && <StatusBanner status="error" message={error} />}

      {!isLoading && combinedSummaries.length === 0 ? (
        <Card elevation={1} title="No Patient Summaries Yet">
          <StatusBanner status="idle" message="Waiting for confirmed patient summaries." />
          <p style={{ color: COLORS.textSecondary, margin: '0 0 1rem 0' }}>
            Once a patient completes voice intake and confirms their readback, their structured summary will appear here listed by token number.
          </p>
          <Button variant="primary" size="lg" onClick={onBackToNurse}>
            Go to Nurse Station
          </Button>
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 260px) 1fr', gap: '1.25rem', alignItems: 'start' }}>
          {/* Flat Token List (Subtle Depth Only, No 3D Object) */}
          <Card elevation={1} title="Confirmed Tokens">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {combinedSummaries.map((item, idx) => {
                const isSelected = activeItem && activeItem.tokenNumber === item.tokenNumber;
                return (
                  <button
                    key={item.tokenNumber || idx}
                    type="button"
                    onClick={() => setSelectedToken(item.tokenNumber)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      width: '100%',
                      minHeight: '56px',
                      padding: '0.75rem 1rem',
                      borderRadius: '10px',
                      border: isSelected ? `2px solid ${COLORS.primary}` : `1px solid ${COLORS.borderCard}`,
                      backgroundColor: item.isUrgent ? COLORS.dangerBg : isSelected ? '#E6F4F4' : '#FFFFFF',
                      color: COLORS.textPrimary,
                      fontWeight: '800',
                      fontSize: '1.05rem',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span>
                      Token #{item.tokenNumber}
                      {item.isSample && (
                        <span
                          style={{
                            marginLeft: '0.4rem',
                            backgroundColor: COLORS.warning,
                            color: '#FFFFFF',
                            padding: '0.1rem 0.45rem',
                            borderRadius: '9999px',
                            fontSize: '0.7rem',
                            fontWeight: '800'
                          }}
                        >
                          SAMPLE DATA
                        </span>
                      )}
                    </span>
                    {item.isUrgent && <span style={{ color: COLORS.danger, fontSize: '0.85rem' }}>🚨 URGENT</span>}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Subtle Flat Clinical Detail View */}
          {activeItem && (
            <Card
              elevation={1}
              isUrgent={activeItem.isUrgent}
              title={`Token #${activeItem.tokenNumber}${activeItem.isSample ? ' — SAMPLE DATA' : ''}`}
            >
              {activeItem.isSample && (
                <StatusBanner
                  status="offline"
                  message="SAMPLE DATA — Generated from a scripted sample patient flow, not real patient intake."
                />
              )}
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <Button
                  variant={viewMode === 'en' ? 'primary' : 'secondary'}
                  size="lg"
                  onClick={() => setViewMode('en')}
                >
                  English Summary
                </Button>
                <Button
                  variant={viewMode === 'regional' ? 'primary' : 'secondary'}
                  size="lg"
                  onClick={() => setViewMode('regional')}
                >
                  Regional ({activeItem.intakeLanguage === 'ta' ? 'தமிழ்' : 'हिन्दी'})
                </Button>
              </div>

              {viewMode === 'regional' ? (
                <div style={{ padding: '1rem', backgroundColor: COLORS.bgInset, borderRadius: '10px', marginBottom: '1rem', lineHeight: 1.6, fontSize: '1.15rem', color: COLORS.textPrimary }}>
                  {buildReadback(activeItem, activeItem.intakeLanguage || 'hi').spokenText}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Chief Complaint</span>
                    <strong style={{ fontSize: '1.1rem', color: COLORS.textPrimary }}>{activeItem.chiefComplaint}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Duration &amp; Severity</span>
                    <span style={{ color: COLORS.textPrimary }}>{activeItem.duration || 'Not specified'} • {activeItem.severity || 'Not specified'}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Body Location</span>
                    <span style={{ color: COLORS.textPrimary }}>{activeItem.bodyLocation || activeItem.location || 'Not specified'}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Associated Symptoms</span>
                    <span style={{ color: COLORS.textPrimary }}>
                      {typeof activeItem.associatedSymptoms === 'string'
                        ? activeItem.associatedSymptoms
                        : `Fever: ${activeItem.associatedSymptoms?.fever || 'None reported'} • Vomiting: ${activeItem.associatedSymptoms?.vomiting || 'None reported'}`}
                    </span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Medicines Taken</span>
                    <span style={{ color: COLORS.textPrimary }}>{activeItem.medicinesTaken || 'None reported'}</span>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.85rem', color: COLORS.textSecondary, display: 'block', fontWeight: '700' }}>Existing History</span>
                    <span style={{ color: COLORS.textPrimary }}>{activeItem.existingIllnesses || activeItem.history || 'None reported'}</span>
                  </div>
                </div>
              )}

              <div style={{ backgroundColor: COLORS.bgInset, padding: '0.65rem 0.9rem', borderRadius: '8px', fontSize: '0.85rem', color: COLORS.textSecondary, fontWeight: '700' }}>
                This is intake, not medical advice. No diagnosis or prescription is generated.
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
