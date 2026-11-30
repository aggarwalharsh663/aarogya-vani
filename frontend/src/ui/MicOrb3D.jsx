import React, { Suspense, useState, useEffect } from 'react';
import { COLORS, RADIUS, TYPE_SCALE } from './tokens';

const LazyMicOrb3DCanvas = React.lazy(() => import('./MicOrb3DCanvas'));

export function shouldUseCssMicFallback({ liteMode = false } = {}) {
  if (liteMode) return true;
  if (typeof window === 'undefined') return true;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return true;
  }
  if (typeof navigator !== 'undefined') {
    if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2) {
      return true;
    }
    if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) {
      return true;
    }
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
  } catch {
    return true;
  }
  return false;
}

function MicCssFallback({ status = 'idle', heightStyle = 'clamp(240px, 43vh, 344px)' }) {
  const isListening = status === 'listening';
  const isUrgent = status === 'urgent';
  const fill = isUrgent ? COLORS.danger : isListening ? COLORS.primary : COLORS.micTeal;
  const highlightFill = isUrgent ? '#F7A999' : isListening ? '#FFF3B8' : COLORS.micHighlight;
  const stroke = COLORS.ink;

  return (
    <div
      aria-hidden="true"
      className={isListening ? 'av-mic-css-listening' : ''}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: heightStyle,
        padding: '0.25rem 0 0.6rem 0'
      }}
    >
      <svg
        viewBox="0 0 80 100"
        style={{ height: '100%', width: 'auto', maxWidth: '100%', display: 'block' }}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Hard offset drop shadow (zero blur) */}
        <g transform="translate(5, 5)" fill={COLORS.ink}>
          <rect x="24" y="6" width="26" height="42" rx="13" />
          <path d="M15 36v5a22 22 0 0 0 44 0v-5" stroke={COLORS.ink} strokeWidth="5" fill="none" />
          <rect x="20" y="75" width="34" height="8" rx="4" />
        </g>

        {/* Brighter teal capsule with one hard highlight stripe */}
        <rect x="24" y="6" width="26" height="42" rx="13" fill={fill} stroke={stroke} strokeWidth="3.5" />
        <rect x="29" y="13" width="5.5" height="22" rx="2.75" fill={highlightFill} stroke="none" />

        {/* Cradle, stem, and flat base strictly in ink (#13221C) */}
        <path d="M15 36v5a22 22 0 0 0 44 0v-5" stroke={stroke} strokeWidth="4.2" fill="none" />
        <line x1="37" y1="63" x2="37" y2="75" stroke={stroke} strokeWidth="4.5" />
        <rect x="20" y="75" width="34" height="8" rx="4" fill={COLORS.ink} stroke={stroke} strokeWidth="2" />
      </svg>
    </div>
  );
}

const LOCALIZED_ORB_LABELS = {
  hi: {
    idle: 'बोलने के लिए दबाएं',
    listening: 'सुन रहे हैं...',
    thinking: 'समझ रहे हैं...',
    speaking: 'बोल रहे हैं...',
    urgent: 'अभी तुरंत नर्स को बताएं'
  },
  ta: {
    idle: 'பேச தொடுங்கள்',
    listening: 'கேட்கிறது...',
    thinking: 'சிந்திக்கிறது...',
    speaking: 'பேசுகிறது...',
    urgent: 'உடனடியாக செவிலியரிடம் சொல்லுங்கள்'
  }
};

export function MicOrb3D({
  status = 'idle',
  language,
  onClick,
  disabled = false,
  label = 'Tap to speak',
  ariaLabel,
  heightStyle = 'clamp(240px, 43vh, 344px)',
  liteMode: externalLiteMode = false,
  onToggleLiteMode,
  showLiteToggle = false,
  tokenChip = null,
  brandStamp = null,
  tokenHeader = null,
  tokenFooter = null
}) {
  const [internalLite, setInternalLite] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const liteMode = externalLiteMode || internalLite;
  const [useCss, setUseCss] = useState(true);

  useEffect(() => {
    setUseCss(webglFailed || shouldUseCssMicFallback({ liteMode }));
  }, [liteMode, webglFailed]);

  const isListening = status === 'listening';
  const isUrgent = status === 'urgent';

  let statusLabel = '';
  const langLabels = language ? LOCALIZED_ORB_LABELS[language] : null;
  if (langLabels) {
    statusLabel = langLabels[status] || langLabels.idle;
  } else if (label) {
    statusLabel = isUrgent
      ? 'URGENT'
      : isListening
      ? 'Listening...'
      : status === 'speaking'
      ? 'Speaking...'
      : status === 'thinking'
      ? 'Thinking...'
      : label;
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: TYPE_SCALE.fontFamily }}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel || statusLabel || 'Tap to speak'}
        className="av-tactile-btn av-token-slip"
        style={{
          minWidth: '164px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.65 : 1,
          backgroundColor: COLORS.bgCard,
          color: COLORS.ink,
          borderRadius: RADIUS,
          marginTop: brandStamp ? '0.65rem' : 0,
          paddingTop: brandStamp ? '1.15rem' : undefined
        }}
      >
        {brandStamp && (
          <span
            style={{
              position: 'absolute',
              top: '-15px',
              left: '14px',
              transform: 'rotate(-2deg)',
              backgroundColor: COLORS.bgCard,
              color: COLORS.ink,
              border: `3px solid ${COLORS.ink}`,
              padding: '0.15rem 0.65rem',
              fontFamily: TYPE_SCALE.displayFontFamily,
              fontWeight: '800',
              fontSize: '0.88rem',
              letterSpacing: '0.01em',
              lineHeight: 1.25,
              boxShadow: '2px 2px 0 #13221C'
            }}
          >
            {brandStamp}
          </span>
        )}
        {tokenChip && (
          <div style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', color: COLORS.textSecondary, marginBottom: '0.25rem' }}>
            {tokenChip}
          </div>
        )}
        <div className="av-token-perf-top" aria-hidden="true" />
        {tokenHeader}

        <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: '0.45rem' }}>
          {useCss ? (
            <MicCssFallback status={status} heightStyle={heightStyle} />
          ) : (
            <Suspense fallback={<MicCssFallback status={status} heightStyle={heightStyle} />}>
              <LazyMicOrb3DCanvas
                status={status}
                heightStyle={heightStyle}
                onContextLost={() => setWebglFailed(true)}
              />
            </Suspense>
          )}
        </div>

        {tokenFooter}

        {statusLabel && (
          <div
            role="status"
            aria-live="polite"
            style={{
              marginTop: '0.2rem',
              fontFamily: TYPE_SCALE.displayFontFamily,
              fontSize: '1.25rem',
              fontWeight: '800',
              color: isUrgent ? COLORS.danger : COLORS.ink,
              textAlign: 'center'
            }}
          >
            {statusLabel}
          </div>
        )}

        <div className="av-token-perf-bottom" aria-hidden="true" />
      </button>

      {showLiteToggle && (
        <button
          type="button"
          onClick={() => {
            if (onToggleLiteMode) onToggleLiteMode();
            else setInternalLite(prev => !prev);
          }}
          style={{
            marginTop: '0.6rem',
            minHeight: '40px',
            padding: '0.3rem 0.85rem',
            borderRadius: RADIUS,
            border: `2px solid ${COLORS.ink}`,
            backgroundColor: COLORS.bgCard,
            color: COLORS.ink,
            fontSize: '0.85rem',
            fontWeight: '700',
            cursor: 'pointer'
          }}
        >
          {liteMode ? 'Lite mode: ON (CSS)' : 'Lite mode: OFF (3D)'}
        </button>
      )}
    </div>
  );
}
