import React from 'react';
import { COLORS, RADIUS, TYPE_SCALE } from './tokens';

export function Button({
  children,
  onClick,
  variant = 'primary',
  size = 'lg',
  disabled = false,
  fullWidth = false,
  fontSize,
  className = '',
  type = 'button',
  ariaLabel
}) {
  const variants = {
    primary: {
      backgroundColor: COLORS.primary, // Turmeric yellow primary key
      color: COLORS.ink
    },
    secondary: {
      backgroundColor: COLORS.bgCard,
      color: COLORS.ink
    },
    success: {
      backgroundColor: COLORS.teal,
      color: '#FFFFFF'
    },
    danger: {
      backgroundColor: COLORS.danger,
      color: '#FFFFFF'
    },
    warning: {
      backgroundColor: COLORS.primary,
      color: COLORS.ink
    }
  };

  const selected = variants[variant] || variants.primary;

  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5rem',
    fontFamily: TYPE_SCALE.fontFamily,
    fontWeight: '800',
    borderRadius: RADIUS,
    border: `3px solid ${COLORS.ink}`,
    boxShadow: '4px 4px 0 #13221C',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.55 : 1,
    width: fullWidth ? '100%' : 'auto',
    textAlign: 'center',
    minHeight: size === 'xl' ? '64px' : '56px',
    padding: size === 'xl' ? '0.9rem 1.5rem' : '0.7rem 1.25rem',
    fontSize: fontSize || (size === 'xl' ? '1.2rem' : '1rem'),
    lineHeight: 1.2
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
