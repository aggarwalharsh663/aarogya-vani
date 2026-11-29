import React, { useState } from 'react';
import { Button, KeyButton, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';
import { createSession, deleteSession, getAuthSession } from './apiClient';

export function NurseScreen({ onStartIntake, onViewDoctorScreen, urgentSessions = [], activeSession = null }) {
  const [selectedLang, setSelectedLang] = useState('hi');
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState(null);
  const [correctionText, setCorrectionText] = useState('');
  const [typedFallback, setTypedFallback] = useState('');
  const [showTypingFallback, setShowTypingFallback] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState(null);
  const [localSession, setLocalSession] = useState(activeSession);

  const { isDemoMode, token } = getAuthSession();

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
        setLocalSession(sessionMeta);
      } catch (err) {
        setError(`Could not reach server (${err.message}); continuing in local intake mode.`);
      }
    }

    setIsStarting(false);
    onStartIntake?.(selectedLang, sessionMeta);
  };

  const handleDeleteSession = async () => {
    setError(null);
    const targetId = localSession?.sessionId;
    if (token && targetId) {
      try {
        await deleteSession(targetId);
      } catch (err) {
        setError(`Delete failed: ${err.message}`);
        setConfirmDelete(false);
        return;
      }
    }
    setLocalSession(null);
    setConfirmDelete(false);
    setDeleteMessage('Patient intake session data has been deleted.');
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '1.25rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, color: COLORS.textPrimary, fontSize: '1.65rem', fontWeight: '800' }}>Nurse Dashboard</h2>
          <span style={{ fontSize: '0.95rem', color: COLORS.textSecondary }}>Aarogya Sub-Centre • Shared Intake Phone</span>
        </div>
        <Button variant="secondary" size="lg" onClick={onViewDoctorScreen}>
          Doctor Screen
        </Button>
      </div>

      {isDemoMode && (
        <StatusBanner status="offline" message="Demo data only — DEMO_MODE is active." />
      )}
      {error && <StatusBanner status="error" message={error} />}
      {deleteMessage && <StatusBanner status="done" message={deleteMessage} />}

      {/* Red URGENT Banner (Text + Icon + Colour) */}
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
                padding: '0.85rem 1rem',
                backgroundColor: '#FEE2E2',
                borderRadius: '10px',
                border: `2px solid ${COLORS.danger}`,
                marginBottom: '0.5rem',
                color: COLORS.textPrimary,
                fontWeight: '700'
              }}
            >
              <span aria-hidden="true">🚨 </span>
              <strong>Token #{session.tokenNumber}:</strong> {session.reason}
            </div>
          ))}
        </Card>
      )}

      {/* Primary Action: Language Choice + Big New Patient Key */}
      <Card elevation={2} title="Start New Patient (Voice Primary)">
        <p style={{ color: COLORS.textSecondary, fontSize: '1.05rem', margin: '0 0 1.25rem 0' }}>
          Pick the patient&apos;s language with the large keys below, then tap <strong>New Patient</strong>:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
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

        <KeyButton
          tone="primary"
          fullWidth={true}
          disabled={isStarting}
          subLabel={selectedLang === 'ta' ? 'தொடங்கு — Hand phone to patient' : 'नया मरीज शुरू करें — Hand phone to patient'}
          onClick={handleStartNewPatient}
        >
          {isStarting ? 'Creating Session...' : 'New Patient'}
        </KeyButton>
      </Card>

      {/* Active Session Management: Transcript Correction, Fallback Typing, Delete Data */}
      <Card elevation={1} title="Active Session Controls & Fallback">
        <p style={{ color: COLORS.textSecondary, fontSize: '0.95rem', margin: '0 0 1rem 0' }}>
          Active Token: <strong>{localSession?.tokenNumber || 'None active'}</strong> • Voice is always primary. Use controls below only when assisting a patient.
        </p>

        {/* Transcript Correction */}
        <div style={{ marginBottom: '1rem' }}>
          <label htmlFor="nurse-correction-input" style={{ display: 'block', fontWeight: '700', marginBottom: '0.35rem', color: COLORS.textPrimary }}>
            Transcript Correction (if voice misheard a word):
          </label>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              id="nurse-correction-input"
              type="text"
              value={correctionText}
              onChange={(e) => setCorrectionText(e.target.value)}
              placeholder="Correct patient symptom text..."
              style={{ flex: 1, minWidth: '200px', minHeight: '56px', padding: '0.75rem', borderRadius: '10px', border: `1px solid ${COLORS.borderCard}`, fontSize: '1rem' }}
            />
            <Button
              variant="secondary"
              size="lg"
              onClick={() => {
                if (correctionText.trim()) {
                  setLocalSession(prev => ({ ...(prev || { tokenNumber: 'A-102' }), correctedTranscript: correctionText.trim() }));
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

        {/* Nurse-Assisted Typing Mode (Explicit Fallback Only) */}
        <div style={{ marginBottom: '1rem', paddingTop: '0.75rem', borderTop: `1px solid ${COLORS.borderCard}` }}>
          <Button
            variant="warning"
            size="lg"
            onClick={() => setShowTypingFallback(prev => !prev)}
          >
            {showTypingFallback ? 'Hide Nurse-Assisted Typing (Fallback)' : 'Open Nurse-Assisted Typing (Fallback Only)'}
          </Button>

          {showTypingFallback && (
            <div style={{ marginTop: '0.75rem', padding: '0.85rem', backgroundColor: COLORS.warningBg, borderRadius: '10px', border: `1px solid ${COLORS.warning}` }}>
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
                      setLocalSession(prev => ({ ...(prev || { tokenNumber: 'A-102' }), lastTypedFallback: typedFallback.trim() }));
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

        {/* Delete Data Button with Confirmation */}
        <div style={{ paddingTop: '0.75rem', borderTop: `1px solid ${COLORS.borderCard}` }}>
          {!confirmDelete ? (
            <Button
              variant="danger"
              size="lg"
              onClick={() => setConfirmDelete(true)}
            >
              Delete Patient Data
            </Button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', backgroundColor: COLORS.dangerBg, padding: '0.85rem', borderRadius: '10px', border: `1px solid ${COLORS.danger}` }}>
              <strong style={{ color: COLORS.danger }}>Confirm permanent deletion?</strong>
              <Button variant="danger" size="lg" onClick={handleDeleteSession}>
                Confirm Delete
              </Button>
              <Button variant="secondary" size="lg" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
