import React from 'react';

export function MicButton({ isListening, onClick, disabled = false, label = 'Tap to speak' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '1.5rem 0' }}>
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        style={{
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          border: isListening ? '6px solid #ef4444' : '6px solid #0284c7',
          backgroundColor: isListening ? '#fef2f2' : '#f0f9ff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: disabled ? 'not-allowed' : 'pointer',
          boxShadow: isListening ? '0 0 25px rgba(239, 68, 68, 0.6)' : '0 10px 15px -3px rgba(0,0,0,0.1)',
          animation: isListening ? 'pulse 1.5s infinite' : 'none',
          transition: 'all 0.3s ease'
        }}
      >
        <svg
          width="54"
          height="54"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isListening ? '#ef4444' : '#0284c7'}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" x2="12" y1="19" y2="22" />
        </svg>
      </button>
      <span style={{ marginTop: '0.75rem', fontSize: '1.2rem', fontWeight: '700', color: isListening ? '#dc2626' : '#334155' }}>
        {isListening ? 'Listening (सुन रहे हैं)...' : label}
      </span>
    </div>
  );
}
