import React, { useState, useEffect, useRef } from 'react';
import { Button, KeyButton, StatusBanner, MicOrb3D, COLORS, RADIUS, TYPE_SCALE } from '../ui';
import { UnsupportedBrowserScreen } from './UnsupportedBrowserScreen';
import { LoginScreen } from './LoginScreen';
import { demoLogin } from './apiClient';

const LEFT_WALL_WORDS = [
  { text: 'नमस्ते', size: 'clamp(1.6rem, 2.5vw, 2.5rem)', rot: '-5deg' },
  { text: 'நலம்', size: 'clamp(1.9rem, 3vw, 2.9rem)', rot: '4deg' },
  { text: 'आरोग्य', size: 'clamp(1.5rem, 2.3vw, 2.35rem)', rot: '-4deg' },
  { text: 'வணக்கம்', size: 'clamp(1.35rem, 2vw, 2.05rem)', rot: '5deg' }
];

const RIGHT_WALL_WORDS = [
  { text: 'வணக்கம்', size: 'clamp(1.4rem, 2.1vw, 2.1rem)', rot: '5deg' },
  { text: 'स्वस्थ', size: 'clamp(1.85rem, 2.9vw, 2.8rem)', rot: '-5deg' },
  { text: 'ஆரோக்கியம்', size: 'clamp(1.2rem, 1.8vw, 1.85rem)', rot: '4deg' },
  { text: 'नमस्ते', size: 'clamp(1.65rem, 2.6vw, 2.55rem)', rot: '-4deg' }
];

export function createLandingLaunchGuard({
  loginFn = demoLogin,
  onStartDemo,
  onSelectSamplePatient,
  onLoadingChange,
  onError,
  timeoutMs = 10000
} = {}) {
  let launchId = 0;
  let mounted = true;
  let inFlight = false;

  const isCurrent = (id) => mounted && id === launchId;

  const reset = () => {
    mounted = true;
  };

  const launchWithTimeout = async (fn) => {
    let timer;
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        const err = new Error('TIMEOUT');
        err.isTimeout = true;
        reject(err);
      }, timeoutMs);
    });
    try {
      return await Promise.race([fn(), timeoutPromise]);
    } finally {
      clearTimeout(timer);
    }
  };

  const launchDemo = async (role = 'nurse', lang = null) => {
    if (inFlight) return;
    inFlight = true;
    const id = ++launchId;
    onError?.(null);
    onLoadingChange?.(true);
    let success = false;
    try {
      await launchWithTimeout(() => loginFn());
      if (isCurrent(id)) {
        success = true;
        onStartDemo?.(role, lang);
      }
    } catch (err) {
      if (err?.status === 403) {
        onError?.('Demo mode is disabled on the server. Please use Staff sign in. / सर्वर पर डेमो मोड अक्षम है। / சர்வரில் டெமோ பயன்முறை முடக்கப்பட்டுள்ளது.');
      } else if (err?.isTimeout) {
        onError?.('Connection timed out. Please try again. / कनेक्शन समय समाप्त हो गया। कृपया पुनः प्रयास करें। / இணைப்பு நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்.');
      } else {
        onError?.('Unable to start intake session. Please check your connection and try again. / सत्र शुरू करने में असमर्थ। कृपया कनेक्शन जांचें और पुनः प्रयास करें। / அமர்வைத் தொடங்க முடியவில்லை. இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.');
      }
    } finally {
      inFlight = false;
      if (isCurrent(id) || !success) {
        onLoadingChange?.(false);
      }
    }
  };

  const launchSample = async (sampleKey) => {
    if (inFlight) return;
    inFlight = true;
    const id = ++launchId;
    onError?.(null);
    onLoadingChange?.(true);
    let success = false;
    try {
      await launchWithTimeout(() => loginFn());
      if (isCurrent(id)) {
        success = true;
        onSelectSamplePatient?.(sampleKey);
      }
    } catch (err) {
      if (err?.isTimeout) {
        onError?.('Connection timed out. Please try again. / कनेक्शन समय समाप्त हो गया। कृपया पुनः प्रयास करें। / இணைப்பு நேரம் முடிந்தது. மீண்டும் முயற்சிக்கவும்.');
      } else {
        onError?.('Unable to start sample patient. Please try again. / नमूना रोगी शुरू करने में असमर्थ। कृपया पुनः प्रयास करें। / மாதிரி நோயாளியைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.');
      }
    } finally {
      inFlight = false;
      if (isCurrent(id) || !success) {
        onLoadingChange?.(false);
      }
    }
  };

  const unmount = () => {
    mounted = false;
  };

  return { launchDemo, launchSample, unmount, reset };
}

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
  const launchGuardRef = useRef(null);
  if (!launchGuardRef.current) {
    launchGuardRef.current = createLandingLaunchGuard({
      onStartDemo: (role, lang) => onStartDemo?.(role, lang),
      onSelectSamplePatient: (key) => onSelectSamplePatient?.(key),
      onLoadingChange: (loading) => setIsLoadingDemo(loading),
      onError: (err) => setDemoError(err)
    });
  }

  useEffect(() => {
    launchGuardRef.current?.reset?.();
    return () => {
      launchGuardRef.current?.unmount();
    };
  }, []);

  useEffect(() => {
    const SpeechRecognition = typeof window !== 'undefined'
      ? (window.SpeechRecognition || window.webkitSpeechRecognition)
      : null;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
    }
  }, []);

  const launchDemo = (role = 'nurse', lang = null) => launchGuardRef.current.launchDemo(role, lang);
  const launchSample = (sampleKey) => launchGuardRef.current.launchSample(sampleKey);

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
      {/* Decorative subtle clinic wall words on wide viewports (>= 900px) with >=40px clearance around 520px stage */}
      <div className="av-wall-glyphs" aria-hidden="true">
        <div className="av-wall-rail">
          {LEFT_WALL_WORDS.map((item, idx) => (
            <span
              key={`l-${idx}`}
              style={{
                fontSize: item.size,
                transform: `rotate(${item.rot})`,
                whiteSpace: 'nowrap',
                lineHeight: 1.15
              }}
            >
              {item.text}
            </span>
          ))}
        </div>
        <div aria-hidden="true" />
        <div className="av-wall-rail">
          {RIGHT_WALL_WORDS.map((item, idx) => (
            <span
              key={`r-${idx}`}
              style={{
                fontSize: item.size,
                transform: `rotate(${item.rot})`,
                whiteSpace: 'nowrap',
                lineHeight: 1.15
              }}
            >
              {item.text}
            </span>
          ))}
        </div>
      </div>

      <div style={{ position: 'relative', zIndex: 1, width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {/* Minimal top utility row: Settings gear flush to column's top-right edge */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', width: '100%' }}>
          <button
            type="button"
            aria-label="Settings"
            aria-expanded={showSettings}
            onClick={() => setShowSettings(prev => !prev)}
            className="av-gear-btn"
            style={{
              width: '56px',
              height: '56px',
              margin: 0,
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

        {/* Hero 3D Mic (~45vh inside printed clinic Token Slip with stamped wordmark) */}
        <MicOrb3D
          status="idle"
          showLiteToggle={false}
          liteMode={liteMode}
          onToggleLiteMode={onToggleLiteMode}
          onClick={() => { if (!isLoadingDemo) launchDemo('nurse', 'hi'); }}
          heightStyle="clamp(250px, 43vh, 344px)"
          label=""
          ariaLabel="आरोग्य वाणी · Aarogya Vani — Speak in Hindi or Tamil"
          brandStamp="आरोग्य वाणी · Aarogya Vani"
          tokenHeader={
            <div
              aria-hidden="true"
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                padding: '0.1rem 0.25rem 0.2rem 0.25rem',
                color: COLORS.ink
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: '800', letterSpacing: '0.06em', color: COLORS.textSecondary }}>
                  टोकन · TOKEN
                </span>
                <span style={{ fontFamily: TYPE_SCALE.displayFontFamily, fontSize: '1.55rem', fontWeight: '800', lineHeight: 1 }}>
                  A-105
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: '700', color: COLORS.textSecondary }}>
                {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>
          }
          tokenFooter={<div className="av-token-barcode" aria-hidden="true" />}
        />

        {/* Primary Actions: Two large (>=96px) yellow native Language Keys with native subtitles */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem' }}>
          <KeyButton
            tone="primary"
            fullWidth={true}
            minHeight="104px"
            fontSize="1.85rem"
            subLabel="बोलकर शुरू करें"
            disabled={isLoadingDemo}
            onClick={() => { if (!isLoadingDemo) launchDemo('nurse', 'hi'); }}
          >
            हिन्दी
          </KeyButton>
          <KeyButton
            tone="primary"
            fullWidth={true}
            minHeight="104px"
            fontSize="1.85rem"
            subLabel="பேசி தொடங்குங்கள்"
            disabled={isLoadingDemo}
            onClick={() => launchDemo('nurse', 'ta')}
          >
            தமிழ்
          </KeyButton>
        </div>

        {/* Smaller Secondary White Evaluator Key (>= 18px label) */}
        <Button
          variant="secondary"
          size="lg"
          fontSize="1.1875rem"
          fullWidth={true}
          disabled={isLoadingDemo}
          onClick={() => launchDemo('nurse')}
        >
          {isLoadingDemo ? 'Starting...' : 'Try the demo'}
        </Button>

        {/* Small Clearly Secondary Sample Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <Button
            variant="secondary"
            size="lg"
            disabled={isLoadingDemo}
            onClick={() => launchSample('hindiFever')}
          >
            {isLoadingDemo ? 'Starting...' : 'Sample patient'}
          </Button>
          <Button
            variant="danger"
            size="lg"
            disabled={isLoadingDemo}
            onClick={() => launchSample('tamilEmergency')}
          >
            {isLoadingDemo ? 'Starting...' : 'Urgent sample'}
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
