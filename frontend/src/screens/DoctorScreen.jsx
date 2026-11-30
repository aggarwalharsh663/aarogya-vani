import React, { useState, useEffect } from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { fetchDoctorSummaries, fetchDoctorSummaryDetail, translateTranscript, getAuthSession } from './apiClient';
import { renderSummary, renderQuestion, renderSlotValue } from '../../../voice-core/src/voiceCore.mjs';

const VIEW_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' }
];

function formatCanonicalSlots(canonicalSlots, lang) {
  if (!canonicalSlots || typeof canonicalSlots !== 'object') return '';
  const parts = [];
  if (canonicalSlots.duration) parts.push(renderSlotValue('duration', canonicalSlots.duration, lang));
  if (canonicalSlots.severity) parts.push(renderSlotValue('severity', canonicalSlots.severity, lang));
  if (canonicalSlots.location) parts.push(renderSlotValue('bodyLocation', canonicalSlots.location, lang));
  if (canonicalSlots.fever) parts.push(`${renderSlotValue('fever', canonicalSlots.fever, lang)}`);
  if (canonicalSlots.vomiting) parts.push(`${renderSlotValue('vomiting', canonicalSlots.vomiting, lang)}`);
  if (canonicalSlots.medicinesTaken) parts.push(renderSlotValue('medicinesTaken', canonicalSlots.medicinesTaken, lang));
  if (canonicalSlots.existingIllnesses) parts.push(renderSlotValue('existingIllnesses', canonicalSlots.existingIllnesses, lang));
  return parts.filter(Boolean).join(' • ');
}

export function DoctorScreen({
  summaries = [],
  onBackToNurse,
  onLogout,
  isLoading: propLoading = false,
  error: propError = null
}) {
  const [apiSummaries, setApiSummaries] = useState([]);
  const [selectedToken, setSelectedToken] = useState(null);
  const [viewLang, setViewLang] = useState('en'); // 'en' | 'hi' | 'ta' (Doctor default: English)
  const [turnsBySession, setTurnsBySession] = useState({});
  const [translations, setTranslations] = useState({}); // key: `${sessionId}-${turnIndex}-${viewLang}` -> { text, error }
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

  useEffect(() => {
    let mounted = true;
    const sid = activeItem?.sessionId;
    if (!sid || !token || (user?.role !== 'doctor' && user?.role !== 'admin')) return;
    if (turnsBySession[sid]) return;
    fetchDoctorSummaryDetail(sid)
      .then((res) => {
        if (mounted && Array.isArray(res?.turns)) {
          setTurnsBySession(prev => ({ ...prev, [sid]: res.turns }));
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [activeItem?.sessionId, token, user?.role, turnsBySession]);

  const activeTurns = activeItem
    ? (turnsBySession[activeItem.sessionId] || activeItem.turns || [])
    : [];

  const renderedSummary = activeItem ? renderSummary(activeItem, viewLang) : null;
  const clinicalFields = renderedSummary ? [
    { label: renderedSummary.fields.chiefComplaint.label, value: renderedSummary.fields.chiefComplaint.value, strong: true },
    { label: renderedSummary.fields.duration.label, value: renderedSummary.fields.duration.value },
    { label: renderedSummary.fields.severity.label, value: renderedSummary.fields.severity.value },
    { label: renderedSummary.fields.bodyLocation.label, value: renderedSummary.fields.bodyLocation.value },
    { label: renderedSummary.fields.fever.label, value: renderedSummary.fields.fever.value },
    { label: renderedSummary.fields.vomiting.label, value: renderedSummary.fields.vomiting.value },
    { label: renderedSummary.fields.medicinesTaken.label, value: renderedSummary.fields.medicinesTaken.value },
    { label: renderedSummary.fields.existingIllnesses.label, value: renderedSummary.fields.existingIllnesses.value }
  ] : [];

  const handleTranslateTurn = async (turn) => {
    const key = `${activeItem?.sessionId || activeItem?.tokenNumber}-${turn.turnIndex}-${viewLang}`;
    try {
      const res = await translateTranscript(
        turn.originalTranscript,
        activeItem?.intakeLanguage || 'hi',
        viewLang
      );
      setTranslations(prev => ({
        ...prev,
        [key]: { text: res.translatedText, label: res.label || 'machine translated, verify with patient' }
      }));
    } catch (err) {
      const msg = err?.status === 501 || /key not set/i.test(err?.message || '')
        ? 'Machine translation not configured'
        : (err?.message || 'Machine translation not configured');
      setTranslations(prev => ({
        ...prev,
        [key]: { error: msg }
      }));
    }
  };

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
              color: COLORS.ink,
              border: `2px solid ${COLORS.ink}`,
              padding: '0.25rem 0.75rem',
              borderRadius: '12px',
              fontSize: '0.82rem',
              fontWeight: '800'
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

                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    {VIEW_LANGUAGES.map((l) => (
                      <Button
                        key={l.code}
                        variant={viewLang === l.code ? 'primary' : 'secondary'}
                        size="lg"
                        onClick={() => setViewLang(l.code)}
                      >
                        {l.label}
                      </Button>
                    ))}
                  </div>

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

                  {/* Full Conversation Turns */}
                  <div style={{ marginBottom: '1rem' }}>
                    <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.05rem', fontWeight: '800', color: COLORS.ink }}>
                      Conversation ({activeTurns.length})
                    </h2>
                    {activeTurns.length === 0 ? (
                      <p style={{ margin: 0, fontSize: '0.9rem', color: COLORS.textSecondary }}>
                        No individual voice turns recorded for this summary.
                      </p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        {activeTurns.map((t, idx) => {
                          const tKey = `${activeItem.sessionId || activeItem.tokenNumber}-${t.turnIndex}-${viewLang}`;
                          const tr = translations[tKey];
                          const structuredText = formatCanonicalSlots(t.canonicalSlots, viewLang);
                          return (
                            <div
                              key={`${t.turnIndex}-${idx}`}
                              style={{
                                padding: '0.75rem 0.9rem',
                                backgroundColor: COLORS.bgInset,
                                borderRadius: '10px',
                                border: `1px solid ${COLORS.borderCard}`
                              }}
                            >
                              <div style={{ fontSize: '0.86rem', fontWeight: '800', color: COLORS.textSecondary, marginBottom: '0.25rem' }}>
                                {idx + 1}. {renderQuestion(t.questionId, viewLang)}
                              </div>
                              <div style={{ fontSize: '0.98rem', fontWeight: '700', color: COLORS.ink }}>
                                <span style={{ color: COLORS.textSecondary }}>Patient said: </span>
                                {t.originalTranscript}
                              </div>
                              {structuredText && (
                                <div style={{ fontSize: '0.9rem', fontWeight: '700', color: COLORS.teal, marginTop: '0.25rem' }}>
                                  <span>{renderedSummary?.labels?.structuredValue || 'Structured'}: </span>
                                  {structuredText}
                                </div>
                              )}
                              <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                                <Button
                                  variant="secondary"
                                  size="lg"
                                  onClick={() => handleTranslateTurn(t)}
                                >
                                  Translate
                                </Button>
                                {tr?.error && (
                                  <span style={{ fontSize: '0.85rem', fontWeight: '700', color: COLORS.textSecondary }}>
                                    {tr.error}
                                  </span>
                                )}
                                {tr?.text && (
                                  <span style={{ fontSize: '0.9rem', fontWeight: '700', color: COLORS.ink }}>
                                    {tr.text} <em>({tr.label})</em>
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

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
