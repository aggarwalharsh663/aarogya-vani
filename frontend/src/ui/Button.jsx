import React from 'react';

export function Button({ children, onClick, variant = 'primary', size = 'lg', disabled = false, fullWidth = false, className = '' }) {
  const baseStyle = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    borderRadius: '12px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    transition: 'all 0.2s ease',
    border: 'none',
    width: fullWidth ? '100%' : 'auto',
    textAlign: 'center',
    minHeight: size === 'xl' ? '68px' : size === 'lg' ? '54px' : '44px',
    padding: size === 'xl' ? '1rem 2rem' : '0.75rem 1.5rem',
    fontSize: size === 'xl' ? '1.35rem' : '1.1rem',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
  };

  const variants = {
    primary: { backgroundColor: '#0284c7', color: '#ffffff' },
    secondary: { backgroundColor: '#f1f5f9', color: '#1e293b', border: '2px solid #cbd5e1' },
    success: { backgroundColor: '#16a34a', color: '#ffffff' },
    danger: { backgroundColor: '#dc2626', color: '#ffffff' },
    warning: { backgroundColor: '#ea580c', color: '#ffffff' }
  };

  return (
    <button
      style={{ ...baseStyle, ...variants[variant] }}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {children}
    </button>
  );
}
