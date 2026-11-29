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

function MicCssFallback({ status = 'idle' }) {
  const isListening = status === 'listening';
  const isSpeaking = status === 'speaking';
  const isUrgent = status === 'urgent';
  const fill = isUrgent ? COLORS.danger : isListening ? COLORS.primary : isSpeaking ? COLORS.teal : COLORS.teal;
  const stroke = COLORS.ink;

  return (
    <div
      aria-hidden="true"
      className={isListening ? 'av-mic-css-listening' : ''}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem'
      }}
    >
      <svg
        width="124"
        height="156"
        viewBox="0 0 64 80"
        fill="none"
        stroke={stroke}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="20" y="6" width="24" height="38" rx="12" fill={fill} />
        <path d="M12 34v4a20 20 0 0 0 40 0v-4" />
        <line x1="32" y1="58" x2="32" y2="72" />
        <rect x="18" y="70" width="28" height="6" rx="3" fill={COLORS.primary} />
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
    urgent: 'तुरंत नर्स को बताएं'
  },
  ta: {
    idle: 'பேச அழுத்தவும்',
    listening: 'கேட்கிறது...',
    thinking: 'சிந்திக்கிறது...',
    speaking: 'பேசுகிறது...',
    urgent: 'உடனடியாக செவிலியரிடம் கூறுங்கள்'
  }
};

export function MicOrb3D({
  status = 'idle',
  language,
  onClick,
  disabled = false,
  label = 'Tap to speak',
  liteMode: externalLiteMode = false,
  onToggleLiteMode,
  showLiteToggle = false,
  hero = true,
  tokenChip = null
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

  let statusLabel = label;
  if (language && LOCALIZED_ORB_LABELS[language]) {
    statusLabel = LOCALIZED_ORB_LABELS[language][status] || label || LOCALIZED_ORB_LABELS[language].idle;
  } else {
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
        aria-label={statusLabel}
        className="av-tactile-btn av-token-slip"
        style={{
          minHeight: hero ? '45vh' : '240px',
          minWidth: '164px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.65 : 1,
          backgroundColor: COLORS.bgCard,
          color: COLORS.ink,
          borderRadius: RADIUS
        }}
      >
        {tokenChip && (
          <div style={{ fontSize: '0.85rem', fontWeight: '800', letterSpacing: '0.08em', textTransform: 'uppercase', color: COLORS.textSecondary, marginBottom: '0.35rem' }}>
            {tokenChip}
          </div>
        )}
        <div className="av-token-perf-top" aria-hidden="true" />

        <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {useCss ? (
            <MicCssFallback status={status} />
          ) : (
            <Suspense fallback={<MicCssFallback status={status} />}>
              <LazyMicOrb3DCanvas status={status} onContextLost={() => setWebglFailed(true)} />
            </Suspense>
          )}
        </div>

        <div
          role="status"
          aria-live="polite"
          style={{
            marginTop: '0.5rem',
            fontFamily: TYPE_SCALE.displayFontFamily,
            fontSize: '1.25rem',
            fontWeight: '800',
            color: isUrgent ? COLORS.danger : COLORS.ink,
            textAlign: 'center'
          }}
        >
          {statusLabel}
        </div>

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
