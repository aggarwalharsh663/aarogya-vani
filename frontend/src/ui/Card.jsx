import React from 'react';
import { COLORS, ELEVATION, TYPE_SCALE } from './tokens';

export function Card({ children, title, isUrgent = false, elevation = 2, className = '' }) {
  const shadow = ELEVATION[elevation] || ELEVATION[2];

  return (
    <section
      style={{
        backgroundColor: isUrgent ? COLORS.dangerBg : COLORS.bgCard,
        borderRadius: '18px',
        padding: '1.5rem',
        boxShadow: shadow,
        border: isUrgent ? `2px solid ${COLORS.danger}` : `1px solid ${COLORS.borderCard}`,
        marginBottom: '1.25rem',
        fontFamily: TYPE_SCALE.fontFamily
      }}
      className={`av-card-surface ${className}`.trim()}
    >
      {title && (
        <h3
          style={{
            margin: '0 0 1rem 0',
            fontFamily: TYPE_SCALE.displayFontFamily,
            fontSize: '1.3rem',
            fontWeight: '700',
            color: isUrgent ? COLORS.danger : COLORS.textPrimary,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap'
          }}
        >
          <span>{title}</span>
          {isUrgent && (
            <span
              style={{
                backgroundColor: COLORS.danger,
                color: '#FFFFFF',
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.85rem',
                fontWeight: '800',
                letterSpacing: '0.03em'
              }}
            >
              URGENT / आपातकालीन
            </span>
          )}
        </h3>
      )}
      {children}
    </section>
  );
}
