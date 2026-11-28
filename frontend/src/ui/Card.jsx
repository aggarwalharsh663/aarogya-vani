import React from 'react';

export function Card({ children, title, isUrgent = false, className = '' }) {
  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        padding: '1.5rem',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
        border: isUrgent ? '3px solid #dc2626' : '1px solid #e2e8f0',
        marginBottom: '1.25rem'
      }}
      className={className}
    >
      {title && (
        <h3
          style={{
            margin: '0 0 1rem 0',
            fontSize: '1.3rem',
            color: isUrgent ? '#dc2626' : '#1e293b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <span>{title}</span>
          {isUrgent && (
            <span
              style={{
                backgroundColor: '#fee2e2',
                color: '#991b1b',
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.85rem',
                fontWeight: '800'
              }}
            >
              URGENT / आपातकालीन
            </span>
          )}
        </h3>
      )}
      {children}
    </div>
  );
}
