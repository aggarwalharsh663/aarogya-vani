import React from 'react';
import { COLORS, RADIUS, TYPE_SCALE } from './tokens';

/**
 * Sticker & Keycap physical key: 3px near-black ink outline, 6px hard offset shadow, uniform 12px radius.
 */
export function KeyButton({
  children,
  subLabel,
  onClick,
  tone = 'neutral', // 'neutral' | 'primary' | 'yes' | 'no'
  selected = false,
  disabled = false,
  fullWidth = false,
  minHeight = '76px',
  fontSize = '1.35rem',
  ariaLabel,
  ariaPressed
}) {
  const tones = {
    neutral: {
      bg: selected ? COLORS.primary : COLORS.bgCard,
      text: COLORS.ink
    },
    primary: {
      bg: COLORS.primary,
      text: COLORS.ink
    },
    yes: {
      bg: COLORS.teal,
      text: '#FFFFFF'
    },
    no: {
      bg: COLORS.danger,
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
        minHeight,
        padding: '0.95rem 1.25rem',
        borderRadius: RADIUS,
        backgroundColor: t.bg,
        color: t.text,
        border: `3px solid ${COLORS.ink}`,
        boxShadow: '6px 6px 0 #13221C',
        fontFamily: TYPE_SCALE.displayFontFamily,
        fontWeight: '800',
        fontSize,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.6 : 1
      }}
    >
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>{children}</span>
      {subLabel && (
        <span
          style={{
            marginTop: '0.25rem',
            fontFamily: TYPE_SCALE.fontFamily,
            fontSize: '0.92rem',
            fontWeight: '700'
          }}
        >
          {subLabel}
        </span>
      )}
    </button>
  );
}
