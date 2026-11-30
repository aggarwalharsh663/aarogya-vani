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
import { LandingScreen, createLandingLaunchGuard } from '../screens/LandingScreen.jsx';
import { NurseScreen, applySessionDeletion, getNextSelectableSession, resolveDisplayedSession } from '../screens/NurseScreen.jsx';
import { PatientVoiceScreen, createTurnSyncManager } from '../screens/PatientVoiceScreen.jsx';
import { DoctorScreen } from '../screens/DoctorScreen.jsx';
import { LoginScreen } from '../screens/LoginScreen.jsx';
import { UnsupportedBrowserScreen } from '../screens/UnsupportedBrowserScreen.jsx';
import { OfflineSpeechEngine } from '../voice/offlineEngine.js';
import { setAuthSession, getAuthSession, resolveApiUrl } from '../screens/apiClient.js';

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

test('UI-01: Design tokens use painted government clinic palette and self-hosted Noto Devanagari/Tamil 800 fonts', () => {
  assert.equal(COLORS.bgTable, '#C9E8D8');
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

test('UI-06: MicOrb3D falls back to CSS-only when liteMode, low memory/cores, or no WebGL and localizes Tap to speak', () => {
  assert.equal(shouldUseCssMicFallback({ liteMode: true }), true);
  assert.equal(shouldUseCssMicFallback({ liteMode: false }), true); // No WebGL in Node SSR
  const html = renderToStaticMarkup(React.createElement(MicOrb3D, { status: 'listening', liteMode: true, showLiteToggle: true }));
  assert.ok(html.includes('role="status"'));
  assert.ok(html.includes('aria-live="polite"'));
  assert.ok(html.includes('av-token-slip'));
  assert.ok(html.includes('Lite mode: ON (CSS)'));

  const hiErrHtml = renderToStaticMarkup(React.createElement(MicOrb3D, { status: 'error', language: 'hi', liteMode: true }));
  const taErrHtml = renderToStaticMarkup(React.createElement(MicOrb3D, { status: 'error', language: 'ta', liteMode: true }));
  assert.ok(hiErrHtml.includes('बोलने के लिए दबाएं'));
  assert.ok(taErrHtml.includes('பேச தொடுங்கள்'));
  assert.equal(hiErrHtml.includes('Tap to speak'), false);
  assert.equal(taErrHtml.includes('Tap to speak'), false);
});

test('UI-07: LandingScreen renders stamped brand, clinic token slip, >=96px हिन्दी/தமிழ் primary keys with subtitles, >=18px Try the demo, and side-rail words', () => {
  const html = renderToStaticMarkup(React.createElement(LandingScreen, {}));
  assert.ok(html.includes('बोलिए · பேசுங்கள்'));
  assert.ok(html.includes('आरोग्य वाणी · Aarogya Vani'));
  assert.ok(html.includes('टोकन · TOKEN'));
  assert.ok(html.includes('A-105'));
  assert.ok(html.includes('av-token-barcode'));
  assert.ok(html.includes('हिन्दी'));
  assert.ok(html.includes('தமிழ்'));
  assert.ok(html.includes('बोलकर शुरू करें'));
  assert.ok(html.includes('பேசி தொடங்குங்கள்'));
  assert.ok(html.includes('min-height:104px'));
  assert.ok(html.includes('av-wall-glyphs'));
  assert.ok(html.includes('Try the demo'));
  assert.ok(html.includes('font-size:1.1875rem'));
  assert.ok(html.includes('Sample patient'));
  assert.ok(html.includes('Urgent sample'));
  assert.ok(html.includes('Staff sign in'));
  assert.ok(html.includes('About this prototype'));
  assert.ok(html.includes('Pre-consultation intake. Not medical advice. Demo data only.'));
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
  assert.ok(html.includes('Role: Nurse'));
  assert.ok(html.includes('URGENT'));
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
  assert.ok(populatedHtml.includes('This is intake, not medical advice'));
  assert.ok(populatedHtml.includes('English'));
  assert.ok(populatedHtml.includes('हिन्दी'));
  assert.ok(populatedHtml.includes('தமிழ்'));
  assert.ok(populatedHtml.includes('Conversation'));
});

test('UI-10: UnsupportedBrowserScreen displays "Please open this app in Google Chrome" and sample button', () => {
  const html = renderToStaticMarkup(React.createElement(UnsupportedBrowserScreen, {}));
  assert.ok(html.includes('Please open this app in Google Chrome'));
  assert.ok(html.includes('Try a sample patient'));
});

test('UI-11: LoginScreen displays email/password fields and demo data notice', () => {
  const html = renderToStaticMarkup(React.createElement(LoginScreen, { isDemoMode: true }));
  assert.ok(html.includes('Staff Sign In'));
  assert.ok(html.includes('Demo data only'));
  assert.ok(html.includes('type="email"'));
  assert.ok(html.includes('type="password"'));
});

test('UI-12: LandingScreen focuses on single hero token slip with Settings gear and no two-card layout', () => {
  const html = renderToStaticMarkup(React.createElement(LandingScreen, {}));
  assert.ok(html.includes('av-token-slip'));
  assert.ok(html.includes('aria-label="Settings"'));
  assert.ok(html.includes('Pre-consultation intake. Not medical advice. Demo data only.'));
  assert.equal(html.includes('Voice-First Intake Anchor'), false);
});

test('UI-13: NurseScreen renders transcript correction, fallback typing, and delete data controls', () => {
  const html = renderToStaticMarkup(React.createElement(NurseScreen, {}));
  assert.ok(html.includes('Transcript Correction'));
  assert.ok(html.includes('Open Nurse-Assisted Typing (Fallback Only)'));
  assert.ok(html.includes('Delete Patient Data'));
});

test('UI-14: PatientVoiceScreen renders consent gate with localized intake-only & Chrome Google notice + 2s lock', () => {
  const html = renderToStaticMarkup(React.createElement(PatientVoiceScreen, { language: 'hi' }));
  assert.ok(html.includes('लक्षण दर्ज करने की सहायता है। यह डॉक्टर की सलाह या इलाज नहीं है'));
  assert.ok(html.includes('गूगल को भेजी जाती है'));
  assert.ok(html.includes('सहमत हूँ'));
  assert.ok(html.includes('Hold 2 seconds for nurse controls'));
});

test('UI-15: Full offline demo flow (Landing -> Try the demo -> New Patient -> Spoken flow -> Confirm -> DoctorScreen)', () => {
  setAuthSession('demo-jwt-token', { id: 'demo-nurse', role: 'nurse' }, true);
  assert.equal(getAuthSession().isDemoMode, true);

  const landingHtml = renderToStaticMarkup(React.createElement(LandingScreen, {}));
  assert.ok(landingHtml.includes('Try the demo'));

  const nurseHtml = renderToStaticMarkup(React.createElement(NurseScreen, {}));
  assert.ok(nurseHtml.includes('Demo data only'));
  assert.ok(nurseHtml.includes('New Patient'));

  const engine = new OfflineSpeechEngine('hindiFever');
  const flowResult = engine.runWholeFlow();
  assert.equal(flowResult.completed, true);
  assert.ok(flowResult.readback.spokenText.includes('आपने बताया'));

  const doctorHtml = renderToStaticMarkup(
    React.createElement(DoctorScreen, { summaries: [{ ...flowResult.summary, tokenNumber: 'A-108' }] })
  );
  assert.ok(doctorHtml.includes('Token #A-108'));
  assert.ok(doctorHtml.includes('Demo data only'));
  assert.ok(doctorHtml.includes('This is intake, not medical advice'));
});

test('UI-16: All 4 3D fallback triggers (WebGL disabled, prefers-reduced-motion, Lite mode, low deviceMemory) activate CSS mic', () => {
  const origWindow = globalThis.window;
  const origNavigator = globalThis.navigator;
  try {
    // Base capable environment with WebGL
    globalThis.window = {
      matchMedia: () => ({ matches: false }),
      document: { createElement: () => ({ getContext: () => ({}) }) }
    };
    globalThis.navigator = { deviceMemory: 8, hardwareConcurrency: 8 };
    // Ensure document.createElement exists in Node for shouldUseCssMicFallback
    globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };

    // 1. Lite mode ON
    assert.equal(shouldUseCssMicFallback({ liteMode: true }), true);

    // 2. prefers-reduced-motion ON
    globalThis.window.matchMedia = () => ({ matches: true });
    assert.equal(shouldUseCssMicFallback({ liteMode: false }), true);
    globalThis.window.matchMedia = () => ({ matches: false });

    // 3. Low deviceMemory (<= 2)
    globalThis.navigator = { deviceMemory: 2, hardwareConcurrency: 8 };
    assert.equal(shouldUseCssMicFallback({ liteMode: false }), true);
    globalThis.navigator = { deviceMemory: 8, hardwareConcurrency: 8 };

    // 4. WebGL disabled
    globalThis.document = { createElement: () => ({ getContext: () => null }) };
    assert.equal(shouldUseCssMicFallback({ liteMode: false }), true);
  } finally {
    globalThis.window = origWindow;
    globalThis.navigator = origNavigator;
    delete globalThis.document;
  }
});

import fs from 'node:fs';
import path from 'node:path';

test('UI-17: Security - Transcripts render as escaped text (no XSS) and zero unsafe DOM sinks exist in ui/screens', () => {
  const xssPayload = '<img src=x onerror=alert(1)>';
  const html = renderToStaticMarkup(
    React.createElement(DoctorScreen, {
      summaries: [{
        tokenNumber: 'A-999',
        isUrgent: false,
        intakeLanguage: 'hi',
        chiefComplaint: xssPayload
      }]
    })
  );
  assert.ok(!html.includes('<img src=x'), 'XSS payload must never render as raw HTML');
  assert.ok(html.includes('&lt;img src=x'), 'XSS payload must be HTML-escaped as text');

  const dirsToScan = [
    path.resolve(process.cwd(), 'src/ui'),
    path.resolve(process.cwd(), 'src/screens')
  ];
  for (const dir of dirsToScan) {
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith('.js') && !file.endsWith('.jsx')) continue;
      const content = fs.readFileSync(path.join(dir, file), 'utf8');
      assert.equal(/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(content), false, `Unsafe sink in ${file}`);
    }
  }
});

test('UI-18: MicOrb3DCanvas disposes geometries, materials, renderer, and animation frames on unmount', () => {
  const canvasSource = fs.readFileSync(path.resolve(process.cwd(), 'src/ui/MicOrb3DCanvas.jsx'), 'utf8');
  assert.ok(canvasSource.includes('cancelAnimationFrame('));
  assert.ok(canvasSource.includes('.dispose()'));
  assert.ok(canvasSource.includes('renderer.dispose()'));
  assert.ok(canvasSource.includes('webglcontextlost'));
  assert.ok(canvasSource.includes('visibilitychange'));
});

test('UI-19: Sample records are visibly flagged SAMPLE DATA on PatientVoiceScreen and DoctorScreen while real records are not', () => {
  const sampleVoiceHtml = renderToStaticMarkup(React.createElement(PatientVoiceScreen, { language: 'hi', isSample: true }));
  const realVoiceHtml = renderToStaticMarkup(React.createElement(PatientVoiceScreen, { language: 'hi', isSample: false }));
  assert.ok(sampleVoiceHtml.includes('SAMPLE DATA'));
  assert.equal(realVoiceHtml.includes('SAMPLE DATA'), false);

  const doctorHtml = renderToStaticMarkup(
    React.createElement(DoctorScreen, {
      summaries: [
        { tokenNumber: 'A-201', isSample: true, intakeLanguage: 'hi', chiefComplaint: 'Fever' },
        { tokenNumber: 'A-202', isSample: false, intakeLanguage: 'hi', chiefComplaint: 'Cough' }
      ]
    })
  );
  assert.ok(doctorHtml.includes('A-201 — SAMPLE DATA'));
  assert.equal(doctorHtml.includes('A-202 — SAMPLE DATA'), false);
});

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-20: Turn queue during pending demoLogin / session setup + sample mode exclusion + setup failure fallback
    assert.equal(typeof createTurnSyncManager, 'function', 'createTurnSyncManager must be exported from PatientVoiceScreen');

    // Case 1: Slow demoLogin; 2 turns arrive before setup completes -> sent once, in order, after setup
    let token = null;
    let resolveLogin;
    const loginPromise = new Promise((r) => { resolveLogin = r; });
    const sent = [];
    let setupFailedFlag = false;

    const mgr = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => token,
      isOnline: () => true,
      demoLogin: async () => {
        const auth = await loginPromise;
        token = auth.token;
        return auth;
      },
      createSession: async () => ({ sessionId: 'ses-1', tokenNumber: 'A-105' }),
      recordConsent: async () => {},
      submitVoiceTurn: async (sid, text, conf, qId) => {
        sent.push({ sid, text, conf, qId });
      },
      onSetupFailed: (v) => { setupFailedFlag = v; }
    });

    const setupDone = mgr.startSetup('hi');
    // Turns arrive while demoLogin is still pending (token === null)
    await mgr.handleTurn({ seq: 1, questionId: 'chiefComplaint', text: 'bukhar hai', confidence: 0.9 });
    await mgr.handleTurn({ seq: 2, questionId: 'duration', text: 'do din se', confidence: 0.9 });
    // Duplicate seq must be ignored
    await mgr.handleTurn({ seq: 2, questionId: 'duration', text: 'do din se', confidence: 0.9 });
    assert.equal(sent.length, 0, 'Turns must wait until demoLogin + createSession finish');

    resolveLogin({ token: 'jwt-123' });
    await setupDone;
    assert.equal(setupFailedFlag, false);
    assert.deepEqual(sent.map(s => s.text), ['bukhar hai', 'do din se'], 'Queued turns must flush once and in order');

    // Case 2: Setup failure keeps queue and triggers nurse fallback
    let failFallback = false;
    const sentFail = [];
    const mgrFail = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => null,
      isOnline: () => true,
      demoLogin: async () => { throw new Error('network down'); },
      createSession: async () => ({ sessionId: 'ses-2', tokenNumber: 'A-106' }),
      recordConsent: async () => {},
      submitVoiceTurn: async (sid, text) => { sentFail.push(text); },
      onSetupFailed: (v) => { failFallback = v; }
    });
    await mgrFail.handleTurn({ seq: 1, questionId: 'chiefComplaint', text: 'sir dard', confidence: 0.85 });
    await mgrFail.startSetup('hi');
    assert.equal(failFallback, true, 'Setup failure must trigger nurse fallback');
    assert.equal(mgrFail.getPendingCount(), 1, 'Setup failure must keep pending queue');
    assert.equal(sentFail.length, 0);

    // Case 3: Sample mode never queues turns
    const mgrSample = createTurnSyncManager({
      isSample: true,
      getAuthToken: () => null,
      isOnline: () => true,
      demoLogin: async () => ({ token: 'jwt' }),
      createSession: async () => ({ sessionId: 'ses-s', tokenNumber: 'S-101' }),
      recordConsent: async () => {},
      submitVoiceTurn: async () => {},
      onSetupFailed: () => {}
    });
    await mgrSample.handleTurn({ seq: 1, questionId: 'chiefComplaint', text: 'sample', confidence: 0.9 });
    assert.equal(mgrSample.getPendingCount(), 0, 'Sample mode must never queue turns');

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-20: Turn queue preserves turns during pending demoLogin and setup failure\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-20: Turn queue preserves turns during pending demoLogin and setup failure`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-21: createSession ok + recordConsent fails keeps server token, allows retryConsent without creating 2nd session; createSession fails uses offline fallback
    let sessionCalls = 0;
    let consentCalls = 0;
    let consentShouldFail = true;
    let currentToken = null;
    let offlineLabelled = false;
    let consentErrMsg = null;

    const mgr1 = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => 'jwt-1',
      isOnline: () => true,
      createSession: async () => {
        sessionCalls += 1;
        return { sessionId: `ses-${sessionCalls}`, tokenNumber: 'A-777' };
      },
      recordConsent: async () => {
        consentCalls += 1;
        if (consentShouldFail) throw new Error('consent 500');
      },
      onTokenAssigned: (tok) => { currentToken = tok; offlineLabelled = false; },
      onFallbackToken: () => { currentToken = currentToken || 'A-999'; offlineLabelled = true; },
      onConsentError: (msg) => { consentErrMsg = msg; }
    });

    await mgr1.startSetup('hi');
    assert.equal(sessionCalls, 1, 'createSession called once');
    assert.equal(consentCalls, 1, 'recordConsent called once');
    assert.equal(currentToken, 'A-777', 'Server-issued token must not be overwritten when recordConsent fails');
    assert.equal(offlineLabelled, false, 'Server token must not be labelled offline');
    assert.ok(Boolean(consentErrMsg), 'Consent error must be surfaced to the nurse');
    assert.equal(typeof mgr1.retryConsent, 'function', 'retryConsent must be exposed');

    // Retry consent only — must NOT create a second session
    consentShouldFail = false;
    await mgr1.retryConsent();
    assert.equal(sessionCalls, 1, 'retryConsent must NOT create a second session');
    assert.equal(consentCalls, 2, 'retryConsent must call recordConsent again');
    assert.equal(consentErrMsg, null, 'Consent error must clear after successful retry');
    assert.equal(currentToken, 'A-777', 'Server token stays A-777');

    // Case 2: createSession itself fails -> offline fallback is used and labelled offline
    let fallbackTok = null;
    let isOfflineTok = false;
    const mgr2 = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => 'jwt-2',
      isOnline: () => true,
      createSession: async () => { throw new Error('network error'); },
      recordConsent: async () => {},
      onTokenAssigned: (tok) => { fallbackTok = tok; isOfflineTok = false; },
      onFallbackToken: () => { fallbackTok = 'A-999'; isOfflineTok = true; },
      onSetupFailed: () => {}
    });
    await mgr2.startSetup('hi');
    assert.equal(fallbackTok, 'A-999', 'Fallback token must be used when createSession fails');
    assert.equal(isOfflineTok, true, 'Fallback token must be labelled offline');

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-21: Server token preserved on recordConsent failure with retryConsent; createSession failure uses offline fallback\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-21: Server token preserved on recordConsent failure with retryConsent; createSession failure uses offline fallback`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-22: LandingScreen launch guard ignores stale earlier sample/demo click, ignores post-unmount resolution, and allows single click
    assert.equal(typeof createLandingLaunchGuard, 'function', 'createLandingLaunchGuard must be exported from LandingScreen');

    // Case 1: Double-click / simultaneous click guard prevents multiple in-flight launches
    const resolvers = [];
    const navigatedSamples = [];
    let loadingStates = [];
    const guard1 = createLandingLaunchGuard({
      loginFn: () => new Promise((r) => { resolvers.push(r); }),
      onSelectSamplePatient: (k) => navigatedSamples.push(k),
      onLoadingChange: (v) => loadingStates.push(v)
    });

    const p1 = guard1.launchSample('hindiFever');
    const p2 = guard1.launchSample('tamilEmergency');
    assert.equal(loadingStates[0], true, 'Should enter loading state');
    resolvers[0]();
    await p1;
    await p2;
    assert.deepEqual(navigatedSamples, ['hindiFever'], 'First click navigates; second while in-flight is rejected');
    assert.equal(loadingStates[loadingStates.length - 1], false, 'Loading state resets to false');

    // Case 2: Unmount during slow login -> does not navigate
    let resolveUnmount;
    const navigatedUnmount = [];
    const guard2 = createLandingLaunchGuard({
      loginFn: () => new Promise((r) => { resolveUnmount = r; }),
      onSelectSamplePatient: (k) => navigatedUnmount.push(k)
    });
    const p3 = guard2.launchSample('hindiFever');
    guard2.unmount();
    resolveUnmount();
    await p3;
    assert.equal(navigatedUnmount.length, 0, 'Unmounted launch must not navigate');

    // Case 3: Launch success works and resets loading
    const demos = [];
    let loadingDemo = [];
    const guard3 = createLandingLaunchGuard({
      loginFn: async () => {},
      onStartDemo: (role, lang) => demos.push({ role, lang }),
      onLoadingChange: (v) => loadingDemo.push(v)
    });
    await guard3.launchDemo('nurse', 'hi');
    assert.deepEqual(demos, [{ role: 'nurse', lang: 'hi' }], 'Normal single click must navigate');
    assert.deepEqual(loadingDemo, [true, false], 'Loading must toggle true then false');

    // Case 4: Launch failure resets loading state and emits error
    let failureErrors = [];
    let failureLoading = [];
    const guard4 = createLandingLaunchGuard({
      loginFn: async () => { throw new Error('Network error'); },
      onLoadingChange: (v) => failureLoading.push(v),
      onError: (err) => { if (err) failureErrors.push(err); }
    });
    await guard4.launchDemo('nurse', 'hi');
    assert.deepEqual(failureLoading, [true, false], 'Failure must reset loading state to false');
    assert.ok(failureErrors.length > 0 && failureErrors[failureErrors.length - 1].includes('Unable to start intake session'), 'Emits user-friendly error');

    // Case 5: Launch timeout resets loading state and emits timeout error
    let timeoutErrors = [];
    let timeoutLoading = [];
    const guard5 = createLandingLaunchGuard({
      loginFn: () => new Promise((r) => setTimeout(r, 200)),
      timeoutMs: 30,
      onLoadingChange: (v) => timeoutLoading.push(v),
      onError: (err) => { if (err) timeoutErrors.push(err); }
    });
    await guard5.launchDemo('nurse', 'hi');
    assert.deepEqual(timeoutLoading, [true, false], 'Timeout must reset loading state to false');
    assert.ok(timeoutErrors.length > 0 && timeoutErrors[timeoutErrors.length - 1].includes('timed out'), 'Emits timeout error');

    // Case 6: React StrictMode remount recovery (reset)
    const strictDemos = [];
    const guard6 = createLandingLaunchGuard({
      loginFn: async () => {},
      onStartDemo: (role, lang) => strictDemos.push({ role, lang })
    });
    guard6.unmount(); // React StrictMode first unmount
    guard6.reset();   // React StrictMode second mount restores mounted flag
    await guard6.launchDemo('nurse', 'ta');
    assert.deepEqual(strictDemos, [{ role: 'nurse', lang: 'ta' }], 'StrictMode remounted guard must succeed');

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-22: LandingScreen launch guard prevents stale sample overwrite and post-unmount navigation\n    -> ${err.stack || err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-22: LandingScreen launch guard prevents stale sample overwrite and post-unmount navigation`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-23: NurseScreen delete clears active session, transcriptTurns & translations, skips deleted ids, and leaves non-active unchanged
    assert.equal(typeof applySessionDeletion, 'function', 'applySessionDeletion must be exported from NurseScreen');
    assert.equal(typeof getNextSelectableSession, 'function', 'getNextSelectableSession must be exported from NurseScreen');

    const summaries = [
      { sessionId: 'ses-1', tokenNumber: 'A-101', intakeLanguage: 'hi', turns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'bukhar' }] },
      { sessionId: 'ses-2', tokenNumber: 'A-102', intakeLanguage: 'ta', turns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'kaichal' }] }
    ];

    // 1. Delete non-active session ('ses-2') -> active 'ses-1' view, transcriptTurns & translations stay unchanged
    const state1 = {
      deletedIds: new Set(),
      localSession: { sessionId: 'ses-1', tokenNumber: 'A-101', language: 'hi' },
      activeSessionId: 'ses-1',
      transcriptTurns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'bukhar' }],
      translations: { 'ses-1-1-en': { text: 'fever' } },
      selectionCleared: false
    };
    const afterNonActive = applySessionDeletion(state1, 'ses-2');
    assert.equal(afterNonActive.deletedIds.has('ses-2'), true);
    assert.equal(afterNonActive.activeSessionId, 'ses-1', 'Deleting non-active session must leave activeSessionId unchanged');
    assert.equal(afterNonActive.transcriptTurns.length, 1, 'Deleting non-active session must leave transcriptTurns unchanged');
    assert.equal(afterNonActive.translations['ses-1-1-en'].text, 'fever', 'Deleting non-active session must leave translations unchanged');

    // 2. Delete active session ('ses-1') -> clears localSession, transcriptTurns, translations, and activeSessionId
    const afterActive = applySessionDeletion(afterNonActive, 'ses-1');
    assert.equal(afterActive.deletedIds.has('ses-1'), true);
    assert.equal(afterActive.localSession, null);
    assert.equal(afterActive.transcriptTurns.length, 0, 'Active delete must clear transcriptTurns');
    assert.deepEqual(afterActive.translations, {}, 'Active delete must clear translations');
    assert.equal(afterActive.selectionCleared, true, 'Active delete must not auto-select another session');

    // 3. Next selection skips all deleted ids
    assert.equal(getNextSelectableSession(summaries, afterNonActive.deletedIds)?.sessionId, 'ses-1');
    assert.equal(getNextSelectableSession(summaries, afterActive.deletedIds), null);

    // 4. Rendered NurseScreen with deleted active session shows no transcript/translation text in DOM
    const html = renderToStaticMarkup(
      React.createElement(NurseScreen, {
        activeSession: null,
        summaries: []
      })
    );
    assert.equal(html.includes('bukhar'), false);
    assert.equal(html.includes('Session Conversation'), false);

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-23: NurseScreen delete clears active transcript/translations and skips deleted ids\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-23: NurseScreen delete clears active transcript/translations and skips deleted ids`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-24: resolveDisplayedSession uses displayed transcript's intakeLanguage over unrelated draft, and disables Translate if unresolved
    assert.equal(typeof resolveDisplayedSession, 'function', 'resolveDisplayedSession must be exported from NurseScreen');

    // Case 1: New draft in Tamil while Hindi transcript (summaries[0]) is displayed -> sourceLanguage must be 'hi'
    const resolved = resolveDisplayedSession({
      localSession: { language: 'ta' }, // new draft without sessionId
      visibleSummaries: [{ sessionId: 'ses-hi', tokenNumber: 'A-101', intakeLanguage: 'hi', turns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'बुखार है' }] }],
      activeSessionId: 'ses-hi',
      selectionCleared: false
    });
    assert.equal(resolved.sessionId, 'ses-hi');
    assert.equal(resolved.sourceLanguage, 'hi', 'Must use displayed transcript intakeLanguage (hi), not draft language (ta)');

    // Case 2: Unresolved language -> sourceLanguage is null and Translate button is disabled with message in rendered DOM
    const unresolved = resolveDisplayedSession({
      localSession: null,
      visibleSummaries: [{ sessionId: 'ses-unk', tokenNumber: 'A-102', turns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'text' }] }],
      activeSessionId: 'ses-unk',
      selectionCleared: false
    });
    assert.equal(unresolved.sourceLanguage, null, 'Unresolved language must be null, never guessed');

    const html = renderToStaticMarkup(
      React.createElement(NurseScreen, {
        summaries: [{ sessionId: 'ses-unk', tokenNumber: 'A-102', turns: [{ turnIndex: 1, questionId: 'chiefComplaint', originalTranscript: 'text' }] }]
      })
    );
    assert.ok(/<button[^>]*disabled[^>]*>Translate<\/button>/i.test(html), 'Translate button must be disabled when source language is unresolved');
    assert.ok(html.includes('Source language unknown'), 'Must show short message when source language is unresolved');

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-24: NurseScreen resolves displayed source language and disables translate when unresolved\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-24: NurseScreen resolves displayed source language and disables translate when unresolved`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-25: Empty-queue setup + consent gate + partial-drain result + NurseScreen activeSessionId summary isolation
    const sent = [];
    let consentFails = true;
    const mgr = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => 'jwt-1',
      isOnline: () => true,
      createSession: async () => ({ sessionId: 'ses-empty-first', tokenNumber: 'A-501' }),
      recordConsent: async () => { if (consentFails) throw new Error('consent fail'); },
      submitVoiceTurn: async (sid, text) => { sent.push({ sid, text }); }
    });

    // Setup where recordConsent fails: turns must NOT flush before consent succeeds
    await mgr.startSetup('hi');
    await mgr.handleTurn({ seq: 1, questionId: 'chiefComplaint', text: 'bukhar', confidence: 0.9 });
    assert.equal(sent.length, 0, 'Turns must wait until recordConsent succeeds');

    // Retry consent -> drains queued turn
    consentFails = false;
    await mgr.retryConsent();
    assert.deepEqual(sent.map(s => s.text), ['bukhar'], 'retryConsent must drain queued turn');

    // Empty-queue setup followed by new turn -> flush lock must not stick
    const sent2 = [];
    const mgr2 = createTurnSyncManager({
      isSample: false,
      getAuthToken: () => 'jwt-2',
      isOnline: () => true,
      createSession: async () => ({ sessionId: 'ses-empty-2', tokenNumber: 'A-502' }),
      recordConsent: async () => {},
      submitVoiceTurn: async (sid, text) => { sent2.push({ sid, text }); }
    });
    await mgr2.startSetup('hi');
    assert.equal(sent2.length, 0);
    await mgr2.handleTurn({ seq: 1, questionId: 'chiefComplaint', text: 'khansi', confidence: 0.9 });
    assert.deepEqual(sent2.map(s => s.text), ['khansi'], 'First turn after empty-queue setup must flush');
    const drainRes = await mgr2.flush();
    assert.equal(drainRes.drained, true);

    // NurseScreen: activeSessionId with no matching summary must not fall back to another patient's summary
    const isolated = resolveDisplayedSession({
      localSession: { sessionId: 'ses-ta-new', language: 'ta' },
      visibleSummaries: [{ sessionId: 'ses-hi-old', tokenNumber: 'A-100', intakeLanguage: 'hi' }],
      activeSessionId: 'ses-ta-new',
      selectionCleared: false
    });
    assert.equal(isolated.summary, null, 'Must not pair activeSessionId with another patient summary');
    assert.equal(isolated.sourceLanguage, 'ta');

    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-25: Drain lock, consent gate, and active summary isolation\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-25: Drain lock, consent gate, and active summary isolation`);
  }
})();

await (async () => {
  let localPassed = false;
  total += 1;
  try {
    // UI-26: resolveApiUrl keeps relative URLs when VITE_API_BASE_URL is empty/unset and prefixes when set
    assert.equal(resolveApiUrl('/api/health', ''), '/api/health');
    assert.equal(resolveApiUrl('/api/health', undefined), '/api/health');
    assert.equal(resolveApiUrl('/api/health', '   '), '/api/health');
    assert.equal(
      resolveApiUrl('/api/health', 'https://aarogya-backend.onrender.com'),
      'https://aarogya-backend.onrender.com/api/health'
    );
    assert.equal(
      resolveApiUrl('/api/sessions/123/turn', 'https://aarogya-backend.onrender.com/'),
      'https://aarogya-backend.onrender.com/api/sessions/123/turn'
    );
    localPassed = true;
  } catch (err) {
    console.log(`  ✗ FAIL [${total}]: UI-26: resolveApiUrl handles empty/unset and prefixed VITE_API_BASE_URL\n    -> ${err.message}`);
  }
  if (localPassed) {
    passed += 1;
    console.log(`  ✓ PASS [${total}]: UI-26: resolveApiUrl handles empty/unset and prefixed VITE_API_BASE_URL`);
  }
})();

console.log('\n===============================================================');
console.log(` FRONTEND UI TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('===============================================================\n');

export { passed, total };
