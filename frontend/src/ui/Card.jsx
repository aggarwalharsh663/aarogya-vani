import React from 'react';
import { COLORS, RADIUS, ELEVATION, TYPE_SCALE } from './tokens';

export function Card({ children, title, isUrgent = false, elevation = 2, className = '' }) {
  const shadow = ELEVATION[elevation] || ELEVATION[2];

  return (
    <section
      style={{
        backgroundColor: isUrgent ? COLORS.dangerBg : COLORS.bgCard,
        borderRadius: RADIUS,
        padding: '1.35rem',
        boxShadow: shadow,
        border: `3px solid ${COLORS.ink}`,
        marginBottom: '1.25rem',
        fontFamily: TYPE_SCALE.fontFamily
      }}
      className={className}
    >
      {title && (
        <h3
          style={{
            margin: '0 0 0.9rem 0',
            fontFamily: TYPE_SCALE.displayFontFamily,
            fontSize: '1.25rem',
            fontWeight: '800',
            color: isUrgent ? COLORS.danger : COLORS.ink,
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
                border: `2px solid ${COLORS.ink}`,
                padding: '0.2rem 0.6rem',
                borderRadius: RADIUS,
                fontSize: '0.82rem',
                fontWeight: '800'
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
