import React, { useState, useEffect } from 'react';
import { Button, KeyButton, StatusBanner, MicOrb3D, COLORS, RADIUS, TYPE_SCALE } from '../ui';
import { UnsupportedBrowserScreen } from './UnsupportedBrowserScreen';
import { LoginScreen } from './LoginScreen';
import { demoLogin } from './apiClient';

const WALL_GLYPHS = [
  'अ', 'ப', 'ब', 'ம', 'क', 'த',
  'வ', 'न', 'அ', 'स', 'ந', 'ह',
  'र', 'க', 'म', 'ல', 'ज', 'ச',
  'த', 'प', 'எ', 'द', 'ஆ', 'ग',
  'ल', 'உ', 'व', 'இ', 'त', 'ய'
];

export function LandingScreen({
  onStartDemo,
  onSelectSamplePatient,
  liteMode = false,
  onToggleLiteMode
}) {
  const [speechSupported, setSpeechSupported] = useState(true);
  const [showLogin, setShowLogin] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);
  const [demoError, setDemoError] = useState(null);

  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  const launchDemo = async (role = 'nurse', lang = null) => {
    setDemoError(null);
    setIsLoadingDemo(true);
    try {
      await demoLogin();
    } catch (err) {
      if (err?.status === 403) {
        setDemoError('Demo mode is disabled on the server. Please use Staff sign in.');
        setIsLoadingDemo(false);
        return;
      }
    }
    setIsLoadingDemo(false);
    onStartDemo?.(role, lang);
  };

  if (showLogin) {
    return (
      <LoginScreen
        isDemoMode={true}
        onLoginSuccess={(user) => onStartDemo?.(user?.role || 'nurse')}
        onBack={() => setShowLogin(false)}
      />
    );
  }

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        backgroundColor: COLORS.bgTable,
        fontFamily: TYPE_SCALE.fontFamily,
        padding: '0.85rem 1.15rem 1.5rem 1.15rem',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        overflowX: 'hidden'
      }}
    >
      {/* Decorative subtle clinic wall pattern on wide viewports (>= 900px) */}
      <div className="av-wall-glyphs" aria-hidden="true">
        {WALL_GLYPHS.map((glyph, idx) => (
          <span key={idx} style={{ transform: idx % 2 === 0 ? 'rotate(-6deg)' : 'rotate(6deg)' }}>
            {glyph}
          </span>
        ))}
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {/* Minimal top utility row: only a small Settings gear */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button
            type="button"
            aria-label="Settings"
            aria-expanded={showSettings}
            onClick={() => setShowSettings(prev => !prev)}
            className="av-gear-btn"
            style={{
              width: '56px',
              height: '56px',
              backgroundColor: showSettings ? COLORS.primary : COLORS.bgCard,
              color: COLORS.ink,
              border: `3px solid ${COLORS.ink}`,
              boxShadow: '4px 4px 0 #13221C',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z" />
            </svg>
          </button>
        </div>

        {/* Settings Drawer: houses Lite mode toggle */}
        {showSettings && (
          <div
            style={{
              backgroundColor: COLORS.bgCard,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: RADIUS,
              boxShadow: '4px 4px 0 #13221C',
              padding: '0.9rem 1rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <span style={{ fontWeight: '800', fontSize: '0.98rem', color: COLORS.ink }}>
              Low-power graphics (Lite mode)
            </span>
            <Button
              variant={liteMode ? 'success' : 'secondary'}
              size="lg"
              onClick={() => onToggleLiteMode?.()}
            >
              {liteMode ? 'Lite mode: ON' : 'Lite mode: OFF'}
            </Button>
          </div>
        )}

        {!speechSupported && (
          <UnsupportedBrowserScreen onTrySamplePatient={onSelectSamplePatient} />
        )}

        {/* Giant Native-Script Prompt */}
        <h1
          style={{
            margin: 0,
            textAlign: 'center',
            fontFamily: TYPE_SCALE.displayFontFamily,
            fontWeight: '800',
            fontSize: 'clamp(2.25rem, 8vw, 3.25rem)',
            lineHeight: 1.15,
            color: COLORS.ink,
            letterSpacing: '-0.01em'
          }}
        >
          बोलिए · பேசுங்கள்
        </h1>

        {demoError && <StatusBanner status="error" message={demoError} />}

        {/* Hero 3D Mic (~45vh inside tighter printed Token Slip) */}
        <MicOrb3D
          status="idle"
          showLiteToggle={false}
          liteMode={liteMode}
          onToggleLiteMode={onToggleLiteMode}
          onClick={() => launchDemo('nurse', 'hi')}
          heightStyle="clamp(250px, 43vh, 344px)"
          label=""
          ariaLabel="Aarogya Vani — Speak in Hindi or Tamil"
        />

        {/* Primary Actions: Two large (>=96px) yellow native Language Keys */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
          <KeyButton
            tone="primary"
            fullWidth={true}
            minHeight="104px"
            fontSize="1.85rem"
            disabled={isLoadingDemo}
            onClick={() => launchDemo('nurse', 'hi')}
          >
            हिन्दी
          </KeyButton>
          <KeyButton
            tone="primary"
            fullWidth={true}
            minHeight="104px"
            fontSize="1.85rem"
            disabled={isLoadingDemo}
            onClick={() => launchDemo('nurse', 'ta')}
          >
            தமிழ்
          </KeyButton>
        </div>

        {/* Smaller Secondary White Evaluator Key */}
        <Button
          variant="secondary"
          size="lg"
          fullWidth={true}
          disabled={isLoadingDemo}
          onClick={() => launchDemo('nurse')}
        >
          {isLoadingDemo ? 'Starting Demo...' : 'Try the demo'}
        </Button>

        {/* Small Clearly Secondary Sample Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            size="lg"
            onClick={() => onSelectSamplePatient?.('hindiFever')}
          >
            Sample patient
          </Button>
          <Button
            variant="danger"
            size="lg"
            onClick={() => onSelectSamplePatient?.('tamilEmergency')}
          >
            Urgent sample
          </Button>
        </div>

        {/* Plain Text Links: Staff sign in + About this prototype */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', flexWrap: 'wrap', paddingTop: '0.25rem' }}>
          <button
            type="button"
            className="av-link-btn"
            onClick={() => setShowLogin(true)}
            style={{
              background: 'none',
              border: 'none',
              minHeight: '56px',
              padding: '0 0.5rem',
              color: COLORS.ink,
              fontFamily: TYPE_SCALE.fontFamily,
              fontWeight: '800',
              fontSize: '1rem',
              textDecoration: 'underline',
              textUnderlineOffset: '4px',
              cursor: 'pointer'
            }}
          >
            Staff sign in
          </button>

          <button
            type="button"
            className="av-link-btn"
            aria-expanded={showAbout}
            onClick={() => setShowAbout(prev => !prev)}
            style={{
              background: 'none',
              border: 'none',
              minHeight: '56px',
              padding: '0 0.5rem',
              color: COLORS.textSecondary,
              fontFamily: TYPE_SCALE.fontFamily,
              fontWeight: '700',
              fontSize: '1rem',
              textDecoration: 'underline',
              textUnderlineOffset: '4px',
              cursor: 'pointer'
            }}
          >
            About this prototype
          </button>
        </div>

        {/* Judge Explanation Drawer */}
        {showAbout && (
          <section
            aria-label="About this prototype"
            style={{
              backgroundColor: COLORS.bgCard,
              border: `3px solid ${COLORS.ink}`,
              borderRadius: RADIUS,
              boxShadow: '4px 4px 0 #13221C',
              padding: '1rem 1.15rem',
              fontSize: '0.95rem',
              lineHeight: 1.55,
              color: COLORS.ink
            }}
          >
            <strong style={{ display: 'block', marginBottom: '0.35rem' }}>Aarogya Vani — Village Clinic Voice Intake</strong>
            Patients speak naturally in Hindi or Tamil (or mixed Hinglish/Tanglish). The system asks up to 8 adaptive follow-up questions aloud, flags chest-pain/breathing/fainting/bleeding emergencies to the nurse immediately, reads back a short summary for YES/NO confirmation, and saves an encrypted English record for the doctor. Live speech in Chrome sends audio to Google; offline mode and typing fallbacks keep clinics running.
          </section>
        )}

        {/* Strict One-Line Footer */}
        <footer style={{ textAlign: 'center', fontSize: '0.88rem', fontWeight: '700', color: COLORS.ink, paddingTop: '0.25rem' }}>
          Pre-consultation intake. Not medical advice. Demo data only.
        </footer>
      </div>
    </div>
  );
}
