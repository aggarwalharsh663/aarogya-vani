import React from 'react';
import { COLORS, TYPE_SCALE } from './tokens';

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  fullWidth = false,
  className = '',
  type = 'button',
  ariaLabel
}) {
  const variants = {
    primary: {
      backgroundColor: COLORS.primary,
      color: '#FFFFFF',
      boxShadow: `0 4px 0 ${COLORS.primaryLip}, 0 6px 12px rgba(28, 25, 23, 0.14)`,
      border: '1px solid rgba(255,255,255,0.18)'
    },
    secondary: {
      backgroundColor: COLORS.secondary,
      color: COLORS.textPrimary,
      boxShadow: `0 4px 0 ${COLORS.secondaryLip}, 0 6px 12px rgba(28, 25, 23, 0.08)`,
      border: `1px solid ${COLORS.borderCard}`
    },
    success: {
      backgroundColor: COLORS.success,
      color: '#FFFFFF',
      boxShadow: `0 4px 0 ${COLORS.successLip}, 0 6px 12px rgba(28, 25, 23, 0.14)`,
      border: '1px solid rgba(255,255,255,0.18)'
    },
    danger: {
      backgroundColor: COLORS.danger,
      color: '#FFFFFF',
      boxShadow: `0 4px 0 ${COLORS.dangerLip}, 0 6px 12px rgba(28, 25, 23, 0.14)`,
      border: '1px solid rgba(255,255,255,0.18)'
    },
    warning: {
      backgroundColor: COLORS.warning,
      color: '#FFFFFF',
      boxShadow: `0 4px 0 ${COLORS.warningLip}, 0 6px 12px rgba(28, 25, 23, 0.14)`,
      border: '1px solid rgba(255,255,255,0.18)'
    }
  };

  const selected = variants[variant] || variants.primary;

  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontFamily: TYPE_SCALE.fontFamily,
    fontWeight: '700',
    borderRadius: '14px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.55 : 1,
    width: fullWidth ? '100%' : 'auto',
    textAlign: 'center',
    minHeight: size === 'xl' ? '68px' : '56px', // Enforces >= 56px touch target
    padding: size === 'xl' ? '1rem 1.75rem' : '0.75rem 1.35rem',
    fontSize: size === 'xl' ? '1.25rem' : '1.05rem',
    lineHeight: 1.25
  };

  return (
    <button
      type={type}
      aria-label={ariaLabel}
      style={{ ...baseStyle, ...selected }}
      onClick={onClick}
      disabled={disabled}
      className={`av-tactile-btn ${className}`.trim()}
    >
      {children}
    </button>
  );
}
