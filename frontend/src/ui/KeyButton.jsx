import React from 'react';
import { COLORS, TYPE_SCALE } from './tokens';

/**
 * Physical-key style button with a thick 6px bottom edge for YES/NO and Language choices.
 */
export function KeyButton({
  children,
  subLabel,
  onClick,
  tone = 'neutral', // 'neutral' | 'primary' | 'yes' | 'no'
  selected = false,
  disabled = false,
  fullWidth = false,
  ariaLabel,
  ariaPressed
}) {
  const tones = {
    neutral: {
      bg: selected ? '#E6F4F4' : COLORS.bgCard,
      lip: selected ? COLORS.primary : COLORS.secondaryLip,
      border: selected ? COLORS.primary : COLORS.borderCard,
      text: COLORS.textPrimary
    },
    primary: {
      bg: COLORS.primary,
      lip: COLORS.primaryLip,
      border: COLORS.primaryLip,
      text: '#FFFFFF'
    },
    yes: {
      bg: COLORS.success,
      lip: COLORS.successLip,
      border: COLORS.successLip,
      text: '#FFFFFF'
    },
    no: {
      bg: COLORS.danger,
      lip: COLORS.dangerLip,
      border: COLORS.dangerLip,
      text: '#FFFFFF'
    }
  };

  const t = tones[tone] || tones.neutral;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      className="av-key-btn"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        width: fullWidth ? '100%' : 'auto',
        minHeight: '76px',
        padding: '1rem 1.25rem',
        borderRadius: '16px',
        backgroundColor: t.bg,
        color: t.text,
        border: `2px solid ${t.border}`,
        boxShadow: `0 6px 0 ${t.lip}, 0 8px 16px rgba(28, 25, 23, 0.1)`,
        fontFamily: TYPE_SCALE.fontFamily,
        fontWeight: '800',
        fontSize: '1.35rem',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1
      }}
    >
      <span>{children}</span>
      {subLabel && (
        <span
          style={{
            marginTop: '0.25rem',
            fontSize: '0.95rem',
            fontWeight: '600',
            opacity: tone === 'neutral' ? 0.78 : 0.92
          }}
        >
          {subLabel}
        </span>
      )}
    </button>
  );
}
