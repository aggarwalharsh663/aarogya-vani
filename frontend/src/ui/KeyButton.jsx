import React from 'react';
import { COLORS, TYPE_SCALE } from './tokens';

/**
 * Thick clay-like physical key with top highlight, 6px bottom lip, and pressed state.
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
      bg: selected ? COLORS.marigoldBg : COLORS.bgCard,
      lip: selected ? COLORS.warning : COLORS.secondaryLip,
      border: selected ? COLORS.marigold : COLORS.borderCard,
      text: COLORS.textPrimary,
      highlight: 'rgba(255,255,255,0.85)'
    },
    primary: {
      bg: COLORS.primary,
      lip: COLORS.primaryLip,
      border: COLORS.primaryLip,
      text: '#FFFFFF',
      highlight: 'rgba(255,255,255,0.28)'
    },
    yes: {
      bg: COLORS.success,
      lip: COLORS.successLip,
      border: COLORS.successLip,
      text: '#FFFFFF',
      highlight: 'rgba(255,255,255,0.28)'
    },
    no: {
      bg: COLORS.danger,
      lip: COLORS.dangerLip,
      border: COLORS.dangerLip,
      text: '#FFFFFF',
      highlight: 'rgba(255,255,255,0.28)'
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
        borderRadius: '18px',
        backgroundColor: t.bg,
        color: t.text,
        border: `2px solid ${t.border}`,
        boxShadow: `inset 0 2px 0 ${t.highlight}, 0 6px 0 ${t.lip}, 0 10px 18px rgba(28, 25, 23, 0.1)`,
        fontFamily: TYPE_SCALE.fontFamily,
        fontWeight: '800',
        fontSize: '1.3rem',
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
            opacity: tone === 'neutral' ? 0.85 : 0.95
          }}
        >
          {subLabel}
        </span>
      )}
    </button>
  );
}
