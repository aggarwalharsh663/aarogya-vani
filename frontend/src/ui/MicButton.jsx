import React from 'react';
import { MicOrb3D } from './MicOrb3D';

export function MicButton({ isListening, status, onClick, disabled = false, label = 'Tap to speak' }) {
  const derivedStatus = status || (isListening ? 'listening' : 'idle');
  return <MicOrb3D status={derivedStatus} onClick={onClick} disabled={disabled} label={label} />;
}
