import React from 'react';
import { COLORS, RADIUS, TYPE_SCALE } from './tokens';

const STATUS_META = {
  idle: { label: 'Ready to listen', bg: COLORS.bgCard, color: COLORS.ink },
  listening: { label: 'Listening now...', bg: COLORS.bgInset, color: COLORS.teal },
  thinking: { label: 'Processing your words...', bg: COLORS.bgCard, color: COLORS.ink },
  speaking: { label: 'Speaking aloud...', bg: COLORS.warningBg, color: COLORS.ink },
  urgent: { label: 'URGENT: Tell the nurse right now', bg: COLORS.dangerBg, color: COLORS.danger },
  confirming: { label: 'Please confirm your summary', bg: COLORS.bgInset, color: COLORS.ink },
  done: { label: 'Intake saved', bg: COLORS.bgInset, color: COLORS.teal },
  error: { label: 'Attention needed', bg: COLORS.warningBg, color: COLORS.ink },
  unsupported: { label: 'Please open this app in Google Chrome', bg: COLORS.warningBg, color: COLORS.ink },
  offline: { label: 'Offline mode active', bg: COLORS.warningBg, color: COLORS.ink }
};

export function StatusBanner({ status = 'idle', message, isOffline = false }) {
  const meta = STATUS_META[status] || STATUS_META.idle;
  const displayText = message || meta.label;
  const isUrgent = status === 'urgent';

  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        padding: '0.8rem 1rem',
        borderRadius: RADIUS,
        backgroundColor: meta.bg,
        border: `3px solid ${COLORS.ink}`,
        boxShadow: '4px 4px 0 #13221C',
        color: meta.color,
        fontFamily: TYPE_SCALE.fontFamily,
        fontWeight: '700',
        fontSize: '0.98rem',
        marginBottom: '1rem'
      }}
    >
      <span>{displayText}</span>
      {isOffline && (
        <span
          style={{
            backgroundColor: COLORS.primary,
            color: COLORS.ink,
            border: `2px solid ${COLORS.ink}`,
            padding: '0.15rem 0.55rem',
            borderRadius: RADIUS,
            fontSize: '0.78rem',
            fontWeight: '800',
            flexShrink: 0
          }}
        >
          OFFLINE
        </span>
      )}
    </div>
  );
}
