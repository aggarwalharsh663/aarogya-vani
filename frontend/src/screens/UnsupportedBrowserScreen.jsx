import React from 'react';
import { Button, Card, StatusBanner, COLORS, TYPE_SCALE } from '../ui';

export function UnsupportedBrowserScreen({ onTrySamplePatient }) {
  return (
    <div style={{ maxWidth: '640px', margin: '0 auto', padding: '1.5rem', fontFamily: TYPE_SCALE.fontFamily }}>
      <Card isUrgent={false} elevation={2} title="Browser Voice Support Notice">
        <StatusBanner
          status="unsupported"
          message="Please open this app in Google Chrome"
        />
        <p style={{ fontSize: '1.15rem', color: COLORS.textPrimary, fontWeight: '700', margin: '0 0 0.75rem 0' }}>
          Please open this app in Google Chrome
        </p>
        <p style={{ fontSize: '1rem', color: COLORS.textSecondary, lineHeight: 1.55, margin: '0 0 1.25rem 0' }}>
          Live rural Hindi and Tamil voice recognition uses the browser&apos;s Web Speech API, which is supported in Google Chrome. You can still test the complete symptom intake flow offline using a scripted sample patient below.
        </p>
        <Button
          variant="warning"
          size="xl"
          fullWidth={true}
          onClick={() => onTrySamplePatient?.('hindiFever')}
        >
          Try a sample patient
        </Button>
      </Card>
    </div>
  );
}
