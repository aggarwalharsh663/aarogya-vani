import React from 'react';
import { COLORS, TYPE_SCALE } from './tokens';

const STATUS_META = {
  idle: { icon: '🎙️', label: 'Ready to listen', bg: COLORS.bgInset, border: COLORS.borderCard, color: COLORS.textPrimary },
  listening: { icon: '🎙️', label: 'Listening now...', bg: '#E5F2EC', border: COLORS.primary, color: COLORS.primary },
  thinking: { icon: '⏳', label: 'Processing your words...', bg: COLORS.bgInset, border: COLORS.borderCard, color: COLORS.textPrimary },
  speaking: { icon: '🔊', label: 'Speaking aloud...', bg: COLORS.marigoldBg, border: COLORS.marigold, color: COLORS.marigoldText },
  urgent: { icon: '🚨', label: 'URGENT: Tell the nurse right now', bg: COLORS.dangerBg, border: COLORS.danger, color: COLORS.danger },
  confirming: { icon: '✓', label: 'Please confirm your summary', bg: COLORS.bgInset, border: COLORS.primary, color: COLORS.textPrimary },
  done: { icon: '✅', label: 'Intake saved', bg: '#E5F2EC', border: COLORS.primary, color: COLORS.primary },
  error: { icon: '⚠️', label: 'Attention needed', bg: COLORS.warningBg, border: COLORS.warning, color: COLORS.warningLip },
  unsupported: { icon: '🌐', label: 'Please open this app in Google Chrome', bg: COLORS.warningBg, border: COLORS.warning, color: COLORS.warningLip },
  offline: { icon: '📴', label: 'Offline mode active', bg: COLORS.warningBg, border: COLORS.warning, color: COLORS.warningLip }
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
        padding: '0.85rem 1rem',
        borderRadius: '14px',
        backgroundColor: meta.bg,
        border: `2px solid ${meta.border}`,
        color: meta.color,
        fontFamily: TYPE_SCALE.fontFamily,
        fontWeight: '700',
        fontSize: '1rem',
        marginBottom: '1rem'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span aria-hidden="true" style={{ fontSize: '1.2rem' }}>{meta.icon}</span>
        <span>{displayText}</span>
      </div>
      {isOffline && (
        <span
          style={{
            backgroundColor: COLORS.warning,
            color: '#FFFFFF',
            padding: '0.2rem 0.6rem',
            borderRadius: '9999px',
            fontSize: '0.8rem',
            fontWeight: '800'
          }}
        >
          OFFLINE
        </span>
      )}
    </div>
  );
}
