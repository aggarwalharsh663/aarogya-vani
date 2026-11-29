import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Button,
  KeyButton,
  Card,
  StatusBanner,
  MicOrb3D,
  shouldUseCssMicFallback,
  COLORS,
  TYPE_SCALE
} from './index.js';
import { LandingScreen } from '../screens/LandingScreen.jsx';
import { NurseScreen } from '../screens/NurseScreen.jsx';
import { DoctorScreen } from '../screens/DoctorScreen.jsx';

let total = 0;
let passed = 0;

function test(name, fn) {
  total++;
  try {
    fn();
    passed++;
    console.log(`  ✓ PASS [${total}]: ${name}`);
  } catch (err) {
    console.error(`  ✗ FAIL [${total}]: ${name}`);
    console.error(`    -> ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n===============================================================');
console.log('   FRONTEND /ui & /screens COMPONENT TESTS (PERSON C)');
console.log('===============================================================\n');

test('UI-01: Design tokens use grounded warm palette and offline Noto Devanagari/Tamil fonts', () => {
  assert.equal(COLORS.bgTable, '#F7F3EC');
  assert.ok(TYPE_SCALE.fontFamily.includes('Plus Jakarta Sans'));
  assert.ok(TYPE_SCALE.fontFamily.includes('Noto Sans Devanagari'));
  assert.ok(TYPE_SCALE.fontFamily.includes('Noto Sans Tamil'));
  assert.ok(!TYPE_SCALE.fontFamily.includes('Inter'));
});

test('UI-02: Button enforces >= 56px touch target and renders tactile lip shadow', () => {
  const html = renderToStaticMarkup(React.createElement(Button, { variant: 'primary', size: 'lg' }, 'Start'));
  assert.ok(html.includes('min-height:56px'));
  assert.ok(html.includes('av-tactile-btn'));
  assert.ok(html.includes('Start'));
});

test('UI-03: KeyButton renders large physical key with subLabel and aria-pressed', () => {
  const html = renderToStaticMarkup(
    React.createElement(KeyButton, { tone: 'yes', subLabel: 'Confirm', ariaPressed: true }, 'हाँ (YES)')
  );
  assert.ok(html.includes('av-key-btn'));
  assert.ok(html.includes('min-height:76px'));
  assert.ok(html.includes('aria-pressed="true"'));
  assert.ok(html.includes('हाँ (YES)'));
  assert.ok(html.includes('Confirm'));
});

test('UI-04: Card renders urgent badge when isUrgent=true', () => {
  const html = renderToStaticMarkup(
    React.createElement(Card, { title: 'Patient Alert', isUrgent: true }, 'Check now')
  );
  assert.ok(html.includes('URGENT / आपातकालीन'));
  assert.ok(html.includes('Patient Alert'));
});

test('UI-05: StatusBanner renders aria-live="assertive" for urgent and "polite" for listening/offline', () => {
  const urgentHtml = renderToStaticMarkup(React.createElement(StatusBanner, { status: 'urgent' }));
  const listenHtml = renderToStaticMarkup(React.createElement(StatusBanner, { status: 'listening', isOffline: true }));
  assert.ok(urgentHtml.includes('role="alert"'));
  assert.ok(urgentHtml.includes('aria-live="assertive"'));
  assert.ok(listenHtml.includes('aria-live="polite"'));
  assert.ok(listenHtml.includes('OFFLINE'));
});

test('UI-06: MicOrb3D falls back to CSS-only when liteMode, low memory/cores, or no WebGL', () => {
  assert.equal(shouldUseCssMicFallback({ liteMode: true }), true);
  assert.equal(shouldUseCssMicFallback({ liteMode: false }), true); // No WebGL in Node SSR
  const html = renderToStaticMarkup(React.createElement(MicOrb3D, { status: 'listening', liteMode: true }));
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('Lite mode: ON (CSS)'));
});

test('UI-07: LandingScreen renders Hindi/Tamil titles, Try the demo, and offline sample buttons', () => {
  const html = renderToStaticMarkup(React.createElement(LandingScreen, {}));
  assert.ok(html.includes('Aarogya Vani'));
  assert.ok(html.includes('आरोग्य वाणी'));
  assert.ok(html.includes('ஆரோக்கிய வாணி'));
  assert.ok(html.includes('Try the demo'));
  assert.ok(html.includes('Try a sample patient'));
});

test('UI-08: NurseScreen renders large Hindi/Tamil KeyButtons and urgent alert list', () => {
  const html = renderToStaticMarkup(
    React.createElement(NurseScreen, {
      urgentSessions: [{ tokenNumber: 'A-109', reason: 'Chest pain with sweating' }]
    })
  );
  assert.ok(html.includes('हिन्दी'));
  assert.ok(html.includes('தமிழ்'));
  assert.ok(html.includes('Token #A-109'));
  assert.ok(html.includes('New Patient'));
});

test('UI-09: DoctorScreen renders empty, loading, error, and populated urgent summary states', () => {
  const emptyHtml = renderToStaticMarkup(React.createElement(DoctorScreen, { summaries: [] }));
  assert.ok(emptyHtml.includes('No Patient Summaries Yet'));

  const loadingHtml = renderToStaticMarkup(React.createElement(DoctorScreen, { isLoading: true, error: 'Network error' }));
  assert.ok(loadingHtml.includes('Loading confirmed patient summaries'));
  assert.ok(loadingHtml.includes('Network error'));

  const populatedHtml = renderToStaticMarkup(
    React.createElement(DoctorScreen, {
      summaries: [{
        tokenNumber: 'A-105',
        chiefComplaint: 'Chest pain with sweating',
        duration: '1 hour',
        severity: '9/10 (Severe)',
        bodyLocation: 'Chest',
        associatedSymptoms: { fever: 'None', vomiting: 'None' },
        medicinesTaken: 'None',
        existingIllnesses: 'BP',
        intakeLanguage: 'ta',
        isUrgent: true
      }]
    })
  );
  assert.ok(populatedHtml.includes('Token #A-105'));
  assert.ok(populatedHtml.includes('URGENT / आपातकालीन'));
  assert.ok(populatedHtml.includes('INTAKE SUMMARY ONLY'));
});

console.log('\n===============================================================');
console.log(` FRONTEND UI TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('===============================================================\n');

export { passed, total };
