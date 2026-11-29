import React, { Suspense, useState, useEffect } from 'react';
import { COLORS, TYPE_SCALE } from './tokens';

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
  const bg = isUrgent ? COLORS.dangerBg : isSpeaking ? COLORS.marigoldBg : isListening ? '#E5F2EC' : COLORS.bgCard;
  const stroke = isUrgent ? COLORS.danger : isSpeaking ? COLORS.warning : COLORS.primary;
  const lip = isUrgent ? COLORS.dangerLip : isSpeaking ? COLORS.warningLip : COLORS.primaryLip;

  return (
    <div
      aria-hidden="true"
      className={isListening ? 'av-mic-css-listening' : ''}
      style={{
        width: '132px',
        height: '132px',
        borderRadius: '50%',
        backgroundColor: bg,
        border: `4px solid ${stroke}`,
        boxShadow: `inset 0 2px 0 rgba(255,255,255,0.7), 0 6px 0 ${lip}, 0 10px 18px rgba(28, 25, 23, 0.12)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <svg
        width="56"
        height="56"
        viewBox="0 0 24 24"
        fill="none"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" x2="12" y1="19" y2="22" />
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
  showLiteToggle = true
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
      ? 'URGENT — Tell the nurse now'
      : isListening
      ? 'Listening...'
      : status === 'speaking'
      ? 'Speaking aloud...'
      : status === 'thinking'
      ? 'Thinking...'
      : label;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '0.75rem 0', fontFamily: TYPE_SCALE.fontFamily }}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={statusLabel}
        className="av-tactile-btn"
        style={{
          minWidth: '164px',
          minHeight: '164px',
          padding: '0.5rem',
          borderRadius: '34px',
          border: `2px solid ${isUrgent ? COLORS.danger : COLORS.borderCard}`,
          backgroundColor: COLORS.bgCard,
          boxShadow: `inset 0 2px 0 rgba(255,255,255,0.9), 0 7px 0 ${COLORS.secondaryLip}, 0 12px 24px rgba(28, 25, 23, 0.1)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.6 : 1
        }}
      >
        {useCss ? (
          <MicCssFallback status={status} />
        ) : (
          <Suspense fallback={<MicCssFallback status={status} />}>
            <LazyMicOrb3DCanvas status={status} onContextLost={() => setWebglFailed(true)} />
          </Suspense>
        )}
      </button>

      <div
        role="status"
        aria-live="polite"
        style={{
          marginTop: '0.85rem',
          fontSize: '1.15rem',
          fontWeight: '700',
          color: isUrgent ? COLORS.danger : COLORS.textPrimary,
          textAlign: 'center'
        }}
      >
        {statusLabel}
      </div>

      {showLiteToggle && (
        <button
          type="button"
          onClick={() => {
            if (onToggleLiteMode) onToggleLiteMode();
            else setInternalLite(prev => !prev);
          }}
          style={{
            marginTop: '0.45rem',
            minHeight: '36px',
            padding: '0.2rem 0.75rem',
            borderRadius: '9999px',
            border: `1px solid ${COLORS.borderCard}`,
            backgroundColor: COLORS.bgInset,
            color: COLORS.textSecondary,
            fontSize: '0.8rem',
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
