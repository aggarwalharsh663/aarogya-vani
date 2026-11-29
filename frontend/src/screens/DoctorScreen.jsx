import React, { useState, useEffect } from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { fetchDoctorSummaries, getAuthSession } from './apiClient';
import { buildReadback } from '../../../voice-core/src/voiceCore.mjs';

export function DoctorScreen({
  summaries = [],
  onBackToNurse,
  onLogout,
  isLoading: propLoading = false,
  error: propError = null
}) {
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

  // Urgent summaries always sorted first
  const combinedSummaries = [...summaries, ...apiSummaries].sort((a, b) => {
    if (a?.isUrgent && !b?.isUrgent) return -1;
    if (!a?.isUrgent && b?.isUrgent) return 1;
    return 0;
  });

  const activeItem = combinedSummaries.find(s => s.tokenNumber === selectedToken) || combinedSummaries[0] || null;

  const clinicalFields = activeItem ? [
    { label: 'Chief Complaint', value: activeItem.chiefComplaint || 'Not reported', strong: true },
    { label: 'Duration', value: activeItem.duration || 'Not specified' },
    { label: 'Severity', value: activeItem.severity || 'Not specified' },
    { label: 'Body Location', value: activeItem.bodyLocation || activeItem.location || 'Not specified' },
    {
      label: 'Associated Symptoms',
      value: typeof activeItem.associatedSymptoms === 'string'
        ? activeItem.associatedSymptoms
        : `Fever: ${activeItem.associatedSymptoms?.fever || 'None reported'} • Vomiting: ${activeItem.associatedSymptoms?.vomiting || 'None reported'}`
    },
    { label: 'Medicines Taken', value: activeItem.medicinesTaken || 'None reported' },
    { label: 'Existing History', value: activeItem.existingIllnesses || activeItem.history || 'None reported' }
  ] : [];

  return (
    <div style={{ minHeight: '100vh', fontFamily: TYPE_SCALE.fontFamily }}>
      {/* Calm Clinical Top Bar with Role and Logout (No Dev Nav) */}
      <header
        style={{
          backgroundColor: COLORS.bgCard,
          borderBottom: `1px solid ${COLORS.borderCard}`,
          padding: '0.85rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontFamily: TYPE_SCALE.displayFontFamily, fontSize: '1.45rem', fontWeight: '700', color: COLORS.textPrimary }}>
            Doctor Intake Dashboard
          </h1>
          <span
            style={{
              backgroundColor: COLORS.bgInset,
              color: COLORS.primary,
              border: `1px solid ${COLORS.borderCard}`,
              padding: '0.25rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.82rem',
              fontWeight: '700'
            }}
          >
            Role: Doctor • {user?.name || 'OPD Consultation'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="lg" onClick={onBackToNurse}>
            Nurse Station
          </Button>
          {onLogout && (
            <Button variant="secondary" size="lg" onClick={onLogout}>
              Log Out
            </Button>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '1040px', margin: '0 auto', padding: '1.25rem' }}>
        <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.92rem', color: COLORS.textSecondary, fontWeight: '600' }}>
          This is intake, not medical advice — Pre-consultation structured symptom records sorted with urgent cases first.
        </p>

        {isDemoMode && (
          <StatusBanner status="offline" message="Demo data only — DEMO_MODE is active." />
        )}
        {isLoading && <StatusBanner status="thinking" message="Loading confirmed patient summaries..." />}
        {error && <StatusBanner status="error" message={error} />}

        {!isLoading && combinedSummaries.length === 0 ? (
          <Card elevation={1} title="No Patient Summaries Yet">
            <StatusBanner status="idle" message="Waiting for confirmed patient summaries." />
            <p style={{ color: COLORS.textSecondary, margin: '0 0 1rem 0' }}>
              Once a patient completes voice intake and confirms their read-back, their structured summary appears here listed by token number.
            </p>
            <Button variant="primary" size="lg" onClick={onBackToNurse}>
              Go to Nurse Station
            </Button>
          </Card>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', alignItems: 'start' }}>
            {/* Calm Flat Queue List (Urgent First) */}
            <Card elevation={1} title="Confirmed Queue">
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
                        padding: '0.7rem 0.95rem',
                        borderRadius: '10px',
                        border: isSelected ? `2px solid ${COLORS.primary}` : `1px solid ${COLORS.borderCard}`,
                        backgroundColor: item.isUrgent ? COLORS.dangerBg : isSelected ? '#E5F2EC' : COLORS.bgCard,
                        color: COLORS.textPrimary,
                        fontWeight: '700',
                        fontSize: '0.98rem',
                        cursor: 'pointer',
                        textAlign: 'left',
                        gap: '0.5rem'
                      }}
                    >
                      <span>Token #{item.tokenNumber}</span>
                      <span style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                        {item.isSample && (
                          <span
                            style={{
                              backgroundColor: COLORS.warning,
                              color: '#FFFFFF',
                              padding: '0.12rem 0.45rem',
                              borderRadius: '9999px',
                              fontSize: '0.72rem',
                              fontWeight: '800'
                            }}
                          >
                            SAMPLE DATA
                          </span>
                        )}
                        {item.isUrgent && (
                          <span style={{ color: COLORS.danger, fontSize: '0.8rem', fontWeight: '800' }}>🚨 URGENT</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Calm Dense Clinical Summary Sheet (Minimal Depth) */}
            {activeItem && (
              <div style={{ gridColumn: 'span 2 / auto' }}>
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
                    <div
                      style={{
                        padding: '1rem',
                        backgroundColor: COLORS.bgInset,
                        borderRadius: '10px',
                        marginBottom: '1rem',
                        lineHeight: 1.65,
                        fontSize: '1.15rem',
                        fontWeight: '600',
                        color: COLORS.textPrimary
                      }}
                    >
                      {buildReadback(activeItem, activeItem.intakeLanguage || 'hi').spokenText}
                    </div>
                  ) : (
                    <dl
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: '0.85rem',
                        margin: '0 0 1rem 0'
                      }}
                    >
                      {clinicalFields.map((field) => (
                        <div
                          key={field.label}
                          style={{
                            padding: '0.65rem 0.85rem',
                            backgroundColor: COLORS.bgInset,
                            borderRadius: '10px',
                            border: `1px solid ${COLORS.borderCard}`
                          }}
                        >
                          <dt style={{ fontSize: '0.78rem', color: COLORS.textSecondary, fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                            {field.label}
                          </dt>
                          <dd style={{ margin: '0.2rem 0 0 0', fontSize: field.strong ? '1.08rem' : '0.98rem', fontWeight: field.strong ? '700' : '600', color: COLORS.textPrimary }}>
                            {field.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}

                  <div
                    style={{
                      backgroundColor: COLORS.bgInset,
                      padding: '0.65rem 0.9rem',
                      borderRadius: '8px',
                      fontSize: '0.85rem',
                      color: COLORS.textSecondary,
                      fontWeight: '700'
                    }}
                  >
                    This is intake, not medical advice. No diagnosis or prescription is generated.
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
