import React, { useState, useEffect } from 'react';
import { Button, KeyButton, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { createSession, deleteSession, fetchSessionTranscript, translateTranscript, getAuthSession } from './apiClient';
import { renderQuestion, renderSlotValue, renderSummary } from '../../../voice-core/src/voiceCore.mjs';

const NURSE_VIEW_LANGS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' }
];

function StatusChip({ label, tone = 'active' }) {
  const styles = {
    active: { bg: COLORS.marigoldBg, border: COLORS.marigold, text: COLORS.marigoldText },
    completed: { bg: '#E5F2EC', border: COLORS.primary, text: COLORS.primary },
    urgent: { bg: COLORS.danger, border: COLORS.dangerLip, text: '#FFFFFF' },
    sample: { bg: COLORS.warning, border: COLORS.warningLip, text: '#FFFFFF' }
  };
  const s = styles[tone] || styles.active;
  return (
    <span
      style={{
        backgroundColor: s.bg,
        color: s.text,
        border: `1px solid ${s.border}`,
        padding: '0.2rem 0.65rem',
        borderRadius: '9999px',
        fontSize: '0.78rem',
        fontWeight: '800',
        letterSpacing: '0.02em'
      }}
    >
      {label}
    </span>
  );
}

export function getNextSelectableSession(summaries = [], deletedIds = new Set()) {
  if (!Array.isArray(summaries)) return null;
  return summaries.find((s) => s?.sessionId && !deletedIds.has(s.sessionId)) || null;
}

export function resolveDisplayedSession({
  localSession = null,
  visibleSummaries = [],
  activeSessionId = null,
  selectionCleared = false
} = {}) {
  if (selectionCleared) {
    return { sessionId: null, summary: null, sourceLanguage: null };
  }
  const summary = activeSessionId
    ? (visibleSummaries.find((s) => s?.sessionId === activeSessionId) || null)
    : (visibleSummaries[0] || null);

  if (localSession?.sessionId && localSession.sessionId === activeSessionId) {
    return {
      sessionId: localSession.sessionId,
      summary,
      sourceLanguage: localSession.language || localSession.intakeLanguage || summary?.intakeLanguage || summary?.language || null
    };
  }
  if (summary) {
    return {
      sessionId: summary.sessionId || activeSessionId || null,
      summary,
      sourceLanguage: summary.intakeLanguage || summary.language || null
    };
  }
  if (localSession) {
    return {
      sessionId: localSession.sessionId || null,
      summary: null,
      sourceLanguage: localSession.language || localSession.intakeLanguage || null
    };
  }
  return { sessionId: null, summary: null, sourceLanguage: null };
}

export function applySessionDeletion(state, deletedSessionId) {
  const nextDeleted = new Set(state.deletedIds || []);
  if (deletedSessionId) nextDeleted.add(deletedSessionId);

  const isDeletingActive =
    !deletedSessionId ||
    deletedSessionId === state.activeSessionId ||
    deletedSessionId === state.localSession?.sessionId;

  if (isDeletingActive) {
    return {
      deletedIds: nextDeleted,
      localSession: null,
      activeSessionId: null,
      transcriptTurns: [],
      translations: {},
      selectionCleared: true
    };
  }

  return {
    deletedIds: nextDeleted,
    localSession: state.localSession,
    activeSessionId: state.activeSessionId,
    transcriptTurns: state.transcriptTurns,
    translations: state.translations,
    selectionCleared: Boolean(state.selectionCleared)
  };
}

export function NurseScreen({
  user: propUser = null,
  onStartIntake,
  onViewDoctorScreen,
  onLogout,
  urgentSessions = [],
  summaries = [],
  activeSession = null
}) {
  const [selectedLang, setSelectedLang] = useState('hi');
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState(null);
  const [correctionText, setCorrectionText] = useState('');
  const [typedFallback, setTypedFallback] = useState('');
  const [showTypingFallback, setShowTypingFallback] = useState(false);
  const [pendingDeleteTarget, setPendingDeleteTarget] = useState(null);
  const [deleteMessage, setDeleteMessage] = useState(null);
  const [localSession, setLocalSession] = useState(activeSession);
  const [deletedIds, setDeletedIds] = useState(() => new Set());
  const [selectionCleared, setSelectionCleared] = useState(false);
  const [viewLang, setViewLang] = useState(activeSession?.language || summaries[0]?.intakeLanguage || 'hi');
  const [transcriptState, setTranscriptState] = useState({ sessionId: null, turns: [] });
  const [translations, setTranslations] = useState({});

  const { isDemoMode, token, user: authUser } = getAuthSession();
  const displayUser = propUser || authUser;
  const nurseName = displayUser?.name || 'Nurse Station';

  const visibleSummaries = summaries.filter((s) => !s?.sessionId || !deletedIds.has(s.sessionId));
  const validLocalSession = localSession && (!localSession.sessionId || !deletedIds.has(localSession.sessionId))
    ? localSession
    : null;
  const activeSessionId = selectionCleared
    ? null
    : (validLocalSession?.sessionId || visibleSummaries[0]?.sessionId || null);
  const displayedSession = resolveDisplayedSession({
    localSession: validLocalSession,
    visibleSummaries,
    activeSessionId,
    selectionCleared
  });
  const transcriptTurns = transcriptState.sessionId === activeSessionId ? transcriptState.turns : [];

  useEffect(() => {
    let mounted = true;
    if (!activeSessionId) {
      setTranscriptState({ sessionId: null, turns: [] });
      return;
    }
    if (!token) return;
    const requestedSessionId = activeSessionId;
    fetchSessionTranscript(requestedSessionId)
      .then((res) => {
        if (mounted && Array.isArray(res?.turns)) {
          setTranscriptState({ sessionId: requestedSessionId, turns: res.turns });
        }
      })
      .catch(() => {});
    return () => { mounted = false; };
  }, [activeSessionId, token]);

  const handleTranslateTurn = async (turn) => {
    const key = `${displayedSession.sessionId || 'local'}-${turn.turnIndex}-${viewLang}`;
    if (!displayedSession.sourceLanguage) {
      setTranslations(prev => ({ ...prev, [key]: { error: 'Source language unknown' } }));
      return;
    }
    try {
      const res = await translateTranscript(
        turn.originalTranscript,
        displayedSession.sourceLanguage,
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
      setTranslations(prev => ({ ...prev, [key]: { error: msg } }));
    }
  };

  const handleStartNewPatient = async () => {
    setError(null);
    setIsStarting(true);
    let sessionMeta = { language: selectedLang };

    if (token && (typeof navigator === 'undefined' || navigator.onLine)) {
      try {
        const created = await createSession(selectedLang);
        sessionMeta = {
          language: selectedLang,
          sessionId: created.sessionId,
          tokenNumber: created.tokenNumber
        };
        setSelectionCleared(false);
        setLocalSession(sessionMeta);
      } catch (err) {
        setError(`Could not reach server (${err.message}); continuing in local intake mode.`);
      }
    }

    setIsStarting(false);
    onStartIntake?.(selectedLang, sessionMeta);
  };

  const handleDeleteSession = async (targetSessionId = null) => {
    setError(null);
    const targetId = targetSessionId ?? validLocalSession?.sessionId ?? activeSessionId ?? null;
    if (token && targetId) {
      try {
        await deleteSession(targetId);
      } catch (err) {
        setError(`Delete failed: ${err.message}`);
        setPendingDeleteTarget(null);
        return;
      }
    }
    const next = applySessionDeletion(
      { deletedIds, localSession: validLocalSession, activeSessionId, transcriptTurns, translations, selectionCleared },
      targetId
    );
    setDeletedIds(next.deletedIds);
    setLocalSession(next.localSession);
    if (next.selectionCleared) {
      setTranscriptState({ sessionId: null, turns: [] });
    }
    setTranslations(next.translations);
    setSelectionCleared(next.selectionCleared);
    setPendingDeleteTarget(null);
    setDeleteMessage('Patient intake session data has been deleted.');
  };

  const sessionRows = [];
  if (validLocalSession?.tokenNumber) {
    sessionRows.push({
      tokenNumber: validLocalSession.tokenNumber,
      language: validLocalSession.language || selectedLang,
      status: 'ACTIVE',
      isUrgent: false,
      isSample: Boolean(validLocalSession.isSample)
    });
  }
  for (const s of visibleSummaries) {
    if (s?.tokenNumber && !sessionRows.some(r => r.tokenNumber === s.tokenNumber)) {
      sessionRows.push({
        tokenNumber: s.tokenNumber,
        language: s.intakeLanguage || 'hi',
        status: 'COMPLETED',
        isUrgent: Boolean(s.isUrgent),
        isSample: Boolean(s.isSample)
      });
    }
  }
  for (const u of urgentSessions) {
    if (u?.sessionId && deletedIds.has(u.sessionId)) continue;
    if (u?.tokenNumber && !sessionRows.some(r => r.tokenNumber === u.tokenNumber)) {
      sessionRows.push({
        tokenNumber: u.tokenNumber,
        language: 'hi',
        status: 'URGENT',
        isUrgent: true,
        isSample: Boolean(u.isSample)
      });
    }
  }

  return (
    <div style={{ minHeight: '100vh', fontFamily: TYPE_SCALE.fontFamily }}>
      {/* Proper Top Bar with Role and Logout (No Dev Nav) */}
      <header
        style={{
          backgroundColor: COLORS.bgCard,
          borderBottom: `1px solid ${COLORS.borderCard}`,
          padding: '0.85rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          boxShadow: '0 2px 8px rgba(28, 25, 23, 0.05)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h1 style={{ margin: 0, fontFamily: TYPE_SCALE.displayFontFamily, fontSize: '1.45rem', fontWeight: '700', color: COLORS.textPrimary }}>
            Nurse Dashboard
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
            Role: Nurse • {nurseName}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Button variant="secondary" size="lg" onClick={onViewDoctorScreen}>
            Doctor Screen
          </Button>
          {onLogout && (
            <Button variant="secondary" size="lg" onClick={onLogout}>
              Log Out
            </Button>
          )}
        </div>
      </header>

      <div style={{ maxWidth: '980px', margin: '0 auto', padding: '1.5rem 1.25rem' }}>
        {isDemoMode && (
          <StatusBanner status="offline" message="Demo data only — DEMO_MODE is active." />
        )}
        {error && <StatusBanner status="error" message={error} />}
        {deleteMessage && <StatusBanner status="done" message={deleteMessage} />}

        {/* Red / Terracotta URGENT Alert Banner */}
        {urgentSessions.length > 0 && (
          <Card isUrgent={true} elevation={3} title="🚨 URGENT PATIENT ALERT">
            <StatusBanner
              status="urgent"
              message="URGENT: Patient reported red-flag symptoms — please attend immediately."
            />
            {urgentSessions.map((session, idx) => (
              <div
                key={idx}
                style={{
                  padding: '0.9rem 1rem',
                  backgroundColor: COLORS.dangerBg,
                  borderRadius: '12px',
                  border: `2px solid ${COLORS.danger}`,
                  marginBottom: '0.5rem',
                  color: COLORS.textPrimary,
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  flexWrap: 'wrap'
                }}
              >
                <span>🚨 <strong>Token #{session.tokenNumber}:</strong> {session.reason}</span>
                <StatusChip label="URGENT" tone="urgent" />
              </div>
            ))}
          </Card>
        )}

        {/* Clinic Counter Two-Column Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem',
            alignItems: 'start',
            marginBottom: '1.25rem'
          }}
        >
          {/* Left: Language Choice + Huge New Patient Physical Key */}
          <Card elevation={2} title="Start New Patient">
            <p style={{ color: COLORS.textSecondary, fontSize: '1rem', margin: '0 0 1.15rem 0', lineHeight: 1.5 }}>
              Select the patient&apos;s spoken language, then tap <strong>New Patient</strong> and hand over the shared phone:
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1.25rem' }}>
              <KeyButton
                tone="neutral"
                selected={selectedLang === 'hi'}
                ariaPressed={selectedLang === 'hi'}
                subLabel="Hindi"
                onClick={() => setSelectedLang('hi')}
              >
                {selectedLang === 'hi' ? '✓ हिन्दी' : 'हिन्दी'}
              </KeyButton>

              <KeyButton
                tone="neutral"
                selected={selectedLang === 'ta'}
                ariaPressed={selectedLang === 'ta'}
                subLabel="Tamil"
                onClick={() => setSelectedLang('ta')}
              >
                {selectedLang === 'ta' ? '✓ தமிழ்' : 'தமிழ்'}
              </KeyButton>
            </div>

            <KeyButton
              tone="primary"
              fullWidth={true}
              disabled={isStarting}
              subLabel={`Start voice intake (${selectedLang === 'ta' ? 'Tamil' : 'Hindi'})`}
              onClick={handleStartNewPatient}
            >
              {isStarting ? 'Starting Session...' : 'New Patient'}
            </KeyButton>
          </Card>

          {/* Right: Active Sessions with Status Chips */}
          <Card elevation={1} title="Active & Recent Sessions">
            {sessionRows.length === 0 ? (
              <div style={{ padding: '1rem', backgroundColor: COLORS.bgInset, borderRadius: '12px', color: COLORS.textSecondary }}>
                No active patient sessions yet. Tap <strong>New Patient</strong> to begin voice intake.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {sessionRows.map((row) => (
                  <div
                    key={row.tokenNumber}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.85rem 1rem',
                      borderRadius: '12px',
                      backgroundColor: row.isUrgent ? COLORS.dangerBg : COLORS.bgInset,
                      border: `1px solid ${row.isUrgent ? COLORS.danger : COLORS.borderCard}`,
                      gap: '0.5rem',
                      flexWrap: 'wrap'
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '1.05rem', color: COLORS.textPrimary }}>Token #{row.tokenNumber}</strong>
                      <span style={{ display: 'block', fontSize: '0.85rem', color: COLORS.textSecondary }}>
                        Language: {row.language === 'ta' ? 'Tamil' : 'Hindi'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {row.isSample && <StatusChip label="SAMPLE DATA" tone="sample" />}
                      {row.isUrgent && <StatusChip label="URGENT" tone="urgent" />}
                      {!row.isUrgent && (
                        <StatusChip label={row.status} tone={row.status === 'COMPLETED' ? 'completed' : 'active'} />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Separate Controls Panel (No Nested Cards) */}
        <Card elevation={1} title="Session Controls & Nurse Fallback">
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="nurse-correction-input" style={{ display: 'block', fontWeight: '700', marginBottom: '0.4rem', color: COLORS.textPrimary }}>
              Transcript Correction (if voice misheard a word):
            </label>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                id="nurse-correction-input"
                type="text"
                value={correctionText}
                onChange={(e) => setCorrectionText(e.target.value)}
                placeholder="Correct patient symptom text..."
                style={{ flex: 1, minWidth: '200px', minHeight: '56px', padding: '0.75rem', borderRadius: '12px', border: `1px solid ${COLORS.borderCard}`, fontSize: '1rem' }}
              />
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  if (correctionText.trim()) {
                    setLocalSession(prev => ({ ...(prev || { language: selectedLang }), correctedTranscript: correctionText.trim() }));
                    setCorrectionText('');
                  }
                }}
              >
                Save Correction
              </Button>
            </div>
            {localSession?.correctedTranscript && (
              <p style={{ margin: '0.4rem 0 0 0', fontSize: '0.9rem', color: COLORS.success, fontWeight: '700' }}>
                Saved correction: &ldquo;{localSession.correctedTranscript}&rdquo;
              </p>
            )}
          </div>

          <div style={{ marginBottom: '1rem', paddingTop: '0.85rem', borderTop: `1px solid ${COLORS.borderCard}` }}>
            <Button
              variant="warning"
              size="lg"
              onClick={() => setShowTypingFallback(prev => !prev)}
            >
              {showTypingFallback ? 'Hide Nurse-Assisted Typing (Fallback)' : 'Open Nurse-Assisted Typing (Fallback Only)'}
            </Button>

            {showTypingFallback && (
              <div style={{ marginTop: '0.75rem', padding: '0.85rem', backgroundColor: COLORS.warningBg, borderRadius: '12px', border: `1px solid ${COLORS.warning}` }}>
                <label htmlFor="nurse-fallback-typing" style={{ display: 'block', fontWeight: '700', color: COLORS.warningLip, marginBottom: '0.4rem' }}>
                  Fallback Typing (use only after 2 recognition failures or mic denial):
                </label>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    id="nurse-fallback-typing"
                    type="text"
                    value={typedFallback}
                    onChange={(e) => setTypedFallback(e.target.value)}
                    placeholder="Type patient response..."
                    style={{ flex: 1, minWidth: '200px', minHeight: '56px', padding: '0.75rem', borderRadius: '10px', border: `1px solid ${COLORS.warning}`, fontSize: '1rem' }}
                  />
                  <Button
                    variant="primary"
                    size="lg"
                    onClick={() => {
                      if (typedFallback.trim()) {
                        setLocalSession(prev => ({ ...(prev || { language: selectedLang }), lastTypedFallback: typedFallback.trim() }));
                        setTypedFallback('');
                      }
                    }}
                  >
                    Record Fallback
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div style={{ paddingTop: '0.85rem', borderTop: `1px solid ${COLORS.borderCard}` }}>
            {!pendingDeleteTarget ? (
              <Button
                variant="danger"
                size="lg"
                onClick={() => {
                  const capturedId = validLocalSession?.sessionId || activeSessionId || null;
                  const capturedToken = validLocalSession?.tokenNumber || displayedSession.summary?.tokenNumber || null;
                  setPendingDeleteTarget({ sessionId: capturedId, tokenNumber: capturedToken });
                }}
              >
                Delete Patient Data
              </Button>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', backgroundColor: COLORS.dangerBg, padding: '0.85rem', borderRadius: '12px', border: `1px solid ${COLORS.danger}` }}>
                <strong style={{ color: COLORS.danger }}>
                  Confirm permanent deletion{pendingDeleteTarget.tokenNumber ? ` for Token #${pendingDeleteTarget.tokenNumber}` : ''}?
                </strong>
                <Button
                  variant="danger"
                  size="lg"
                  onClick={() => {
                    const tid = pendingDeleteTarget.sessionId;
                    const stillValid = tid === null
                      ? Boolean(validLocalSession || activeSessionId === null)
                      : (!deletedIds.has(tid) && (validLocalSession?.sessionId === tid || visibleSummaries.some((s) => s?.sessionId === tid)));
                    if (!stillValid) {
                      setPendingDeleteTarget(null);
                      return;
                    }
                    handleDeleteSession(tid);
                  }}
                >
                  Confirm Delete
                </Button>
                <Button variant="secondary" size="lg" onClick={() => setPendingDeleteTarget(null)}>
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </Card>

        {/* Full Conversation & Structured Summary for Nurse's Own Session */}
        {!selectionCleared && (transcriptTurns.length > 0 || visibleSummaries.length > 0) && (() => {
          const activeSummary = displayedSession.summary;
          const displayTurns = transcriptTurns.length > 0 ? transcriptTurns : (activeSummary?.turns || []);
          const rendered = activeSummary ? renderSummary(activeSummary, viewLang) : null;
          return (
            <div style={{ marginTop: '1.25rem' }}>
              <Card elevation={1} title={`Session Conversation${activeSummary?.tokenNumber ? ` — Token #${activeSummary.tokenNumber}` : ''}`}>
                <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                  {NURSE_VIEW_LANGS.map((l) => (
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

                {rendered && (
                  <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.65rem', margin: '0 0 1rem 0' }}>
                    {Object.values(rendered.fields).map((f) => (
                      <div key={f.label} style={{ padding: '0.55rem 0.75rem', backgroundColor: COLORS.bgInset, borderRadius: '8px', border: `1px solid ${COLORS.borderCard}` }}>
                        <dt style={{ fontSize: '0.75rem', fontWeight: '800', color: COLORS.textSecondary }}>{f.label}</dt>
                        <dd style={{ margin: '0.15rem 0 0 0', fontSize: '0.95rem', fontWeight: '700', color: COLORS.ink }}>{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                {displayTurns.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {displayTurns.map((t, idx) => {
                      const tKey = `${activeSessionId || 'local'}-${t.turnIndex}-${viewLang}`;
                      const tr = translations[tKey];
                      const slotParts = t.canonicalSlots
                        ? Object.entries(t.canonicalSlots).map(([k, v]) => renderSlotValue(k === 'location' ? 'bodyLocation' : k, v, viewLang)).filter(Boolean)
                        : [];
                      return (
                        <div key={`${t.turnIndex}-${idx}`} style={{ padding: '0.75rem', backgroundColor: COLORS.bgInset, borderRadius: '10px', border: `1px solid ${COLORS.borderCard}` }}>
                          <div style={{ fontSize: '0.85rem', fontWeight: '800', color: COLORS.textSecondary, marginBottom: '0.2rem' }}>
                            {idx + 1}. {renderQuestion(t.questionId, viewLang)}
                          </div>
                          <div style={{ fontSize: '0.98rem', fontWeight: '700', color: COLORS.ink }}>
                            <span style={{ color: COLORS.textSecondary }}>Patient said: </span>
                            {t.originalTranscript}
                          </div>
                          {slotParts.length > 0 && (
                            <div style={{ fontSize: '0.88rem', fontWeight: '700', color: COLORS.teal, marginTop: '0.2rem' }}>
                              {rendered?.labels?.structuredValue || 'Structured'}: {slotParts.join(' • ')}
                            </div>
                          )}
                          <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                            <Button
                              variant="secondary"
                              size="lg"
                              disabled={!displayedSession.sourceLanguage}
                              onClick={() => handleTranslateTurn(t)}
                            >
                              Translate
                            </Button>
                            {!displayedSession.sourceLanguage && (
                              <span style={{ fontSize: '0.85rem', fontWeight: '700', color: COLORS.textSecondary }}>
                                Source language unknown
                              </span>
                            )}
                            {tr?.error && <span style={{ fontSize: '0.85rem', fontWeight: '700', color: COLORS.textSecondary }}>{tr.error}</span>}
                            {tr?.text && <span style={{ fontSize: '0.88rem', fontWeight: '700', color: COLORS.ink }}>{tr.text} <em>({tr.label})</em></span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
