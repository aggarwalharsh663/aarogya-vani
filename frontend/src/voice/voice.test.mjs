// Automated tests for /frontend/src/voice using mocked Web Speech API & OfflineSpeechEngine
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  createSpeechRecognitionController,
  SILENCE_TIMEOUT_MS
} from './useSpeechRecognition.js';
import {
  createSpeechSynthesisController,
  selectVoiceForLanguage,
  countVoicesForLanguage,
  DEFAULT_SPEECH_RATE
} from './useSpeechSynthesis.js';
import { OfflineSpeechEngine } from './offlineEngine.js';

let total = 0;
let passed = 0;

async function runTest(name, fn) {
  total++;
  try {
    await fn();
    passed++;
    console.log(`  ✓ PASS [${total}]: ${name}`);
  } catch (err) {
    console.error(`  ✗ FAIL [${total}]: ${name}`);
    console.error(`    -> ${err.message}`);
    process.exitCode = 1;
  }
}

console.log('\n===============================================================');
console.log('   FRONTEND /voice MOCKED WEB SPEECH API & OFFLINE ENGINE TESTS');
console.log('===============================================================\n');

// Helper: build mock SpeechRecognition class
function createMockSpeechRecognitionClass() {
  return class MockSpeechRecognition {
    constructor() {
      MockSpeechRecognition.lastInstance = this;
      this.lang = '';
      this.continuous = false;
      this.interimResults = false;
    }
    start() {
      this.onstart?.();
    }
    stop() {
      this.onend?.();
    }
    abort() {
      this.onend?.();
    }
    emitResult(transcript, confidence = 0.92, isFinal = true) {
      this.onresult?.({
        resultIndex: 0,
        results: [[{ transcript, confidence }]].map(arr => {
          arr.isFinal = isFinal;
          return arr;
        })
      });
    }
    emitError(error) {
      this.onerror?.({ error });
    }
  };
}

await runTest('VHOOK-01: useSpeechRecognition sets language hint (hi-IN / ta-IN) and emits recognized transcript', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let captured = null;

  const ctrl = createSpeechRecognitionController({
    language: 'ta',
    getSpeechRecognition: () => MockSR,
    onResult: (text, conf) => { captured = { text, conf }; }
  });

  assert.equal(ctrl.start(), true);
  assert.equal(MockSR.lastInstance.lang, 'ta-IN');
  MockSR.lastInstance.emitResult('Rendu naal kaichal irukku', 0.91, true);
  assert.deepEqual(captured, { text: 'Rendu naal kaichal irukku', conf: 0.91 });
  ctrl.destroy();
});

await runTest('VHOOK-02: Low confidence triggers "Please say it again" and 2 failures trigger nurseAssistMode threshold', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  const lowConfEvents = [];

  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onLowConfidence: (text, conf, count, msg) => lowConfEvents.push({ text, conf, count, msg })
  });

  ctrl.start();
  MockSR.lastInstance.emitResult('hmmm', 0.30, true);
  assert.equal(lowConfEvents.length, 1);
  assert.equal(lowConfEvents[0].count, 1);
  assert.ok(lowConfEvents[0].msg.includes('माइक के थोड़ा पास'));

  ctrl.start();
  MockSR.lastInstance.emitResult('mmm', 0.25, true);
  assert.equal(lowConfEvents.length, 2);
  assert.equal(lowConfEvents[1].count, 2);
  ctrl.destroy();
});

await runTest('VHOOK-03: 6-second silence timeout triggers onSilenceTimeout re-prompt', async () => {
  assert.equal(SILENCE_TIMEOUT_MS, 6000);
  const MockSR = createMockSpeechRecognitionClass();
  const origSetTimeout = globalThis.setTimeout;
  const origClearTimeout = globalThis.clearTimeout;
  let scheduledDelay = null;
  let scheduledFn = null;
  let silenceTriggered = false;

  globalThis.setTimeout = (fn, ms) => {
    scheduledFn = fn;
    scheduledDelay = ms;
    return 123;
  };
  globalThis.clearTimeout = () => {};

  try {
    const ctrl = createSpeechRecognitionController({
      language: 'hi',
      getSpeechRecognition: () => MockSR,
      onSilenceTimeout: () => { silenceTriggered = true; }
    });
    ctrl.start();
    assert.equal(scheduledDelay, 6000);
    scheduledFn();
    assert.equal(silenceTriggered, true);
    ctrl.destroy();
  } finally {
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
  }
});

await runTest('VHOOK-04: Mic denial (not-allowed) emits clear localized message', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let errPayload = null;

  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onError: (code, count, msg) => { errPayload = { code, count, msg }; }
  });

  ctrl.start();
  MockSR.lastInstance.emitError('not-allowed');
  assert.equal(errPayload.code, 'not-allowed');
  assert.ok(errPayload.msg.includes('माइक की अनुमति'));
  ctrl.destroy();
});

await runTest('VHOOK-05: Network error returns bilingual error notice and REAL mode never switches to sample', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let errPayload = null;

  const ctrl = createSpeechRecognitionController({
    language: 'ta',
    getSpeechRecognition: () => MockSR,
    onError: (code, count, msg) => { errPayload = { code, count, msg }; }
  });

  ctrl.start();
  MockSR.lastInstance.emitError('network');
  assert.equal(errPayload.code, 'network');
  assert.ok(errPayload.msg.includes('இணையம்') && errPayload.msg.includes('Nurse:'));
  assert.equal(errPayload.msg.includes('ஆஃப்லைன்'), false, 'REAL mode must not say Offline demo mode active');
  ctrl.destroy();
});

await runTest('VHOOK-06: Unsupported browser (no SpeechRecognition) returns "Please open this app in Google Chrome"', async () => {
  let errPayload = null;
  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => null,
    onError: (code, _count, msg) => { errPayload = { code, msg }; }
  });

  assert.equal(ctrl.start(), false);
  assert.equal(errPayload.code, 'unsupported');
  assert.equal(errPayload.msg, 'Please open this app in Google Chrome');
});

await runTest('VHOOK-07: useSpeechSynthesis speaks at slow rate (0.85) and picks matching regional voice', async () => {
  const voices = [
    { name: 'Google US English', lang: 'en-US' },
    { name: 'Google हिन्दी', lang: 'hi-IN' },
    { name: 'Google தமிழ்', lang: 'ta-IN' }
  ];
  assert.equal(selectVoiceForLanguage(voices, 'hi').name, 'Google हिन्दी');
  assert.equal(selectVoiceForLanguage(voices, 'ta').name, 'Google தமிழ்');

  const spokenUtterances = [];
  class MockUtterance {
    constructor(text) { this.text = text; }
  }
  const mockSynth = {
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => {
      spokenUtterances.push(u);
      u.onend?.();
    }
  };

  let doneCalled = false;
  const synthCtrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterance
  });

  const res = synthCtrl.speak('नमस्ते', 'hi', () => { doneCalled = true; });
  assert.equal(res.spoken, true);
  assert.equal(res.hasVoice, true);
  assert.equal(res.voiceName, 'Google हिन्दी');
  assert.equal(spokenUtterances[0].rate, DEFAULT_SPEECH_RATE);
  assert.equal(DEFAULT_SPEECH_RATE, 0.85);
  assert.equal(doneCalled, true);
});

await runTest('VHOOK-08: useSpeechSynthesis exposes textFallback when no voice is available', async () => {
  let fallbackText = null;
  class MockUtterance {
    constructor(text) { this.text = text; }
  }
  const mockSynth = {
    getVoices: () => [{ name: 'English Only', lang: 'en-US' }],
    cancel: () => {},
    speak: (u) => u.onend?.()
  };

  const synthCtrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterance,
    onTextFallbackChange: (t) => { fallbackText = t; }
  });

  const res = synthCtrl.speak('வணக்கம்', 'ta');
  assert.equal(res.hasVoice, false);
  assert.equal(res.textFallback, 'வணக்கம்');
  assert.equal(fallbackText, 'வணக்கம்');
});

await runTest('VHOOK-09: OfflineSpeechEngine runs full Hindi fever flow without internet and builds summary', async () => {
  const engine = new OfflineSpeechEngine('hindiFever');
  const result = engine.runWholeFlow();
  assert.equal(result.urgent, false);
  assert.equal(result.completed, true);
  assert.ok(result.turns.length > 0);
  assert.equal(result.summary.duration, '2 days');
  assert.ok(result.summary.medicinesTaken.includes('Paracetamol'));
  assert.ok(result.readback.spokenText.includes('आपने बताया'));
});

await runTest('VHOOK-10: OfflineSpeechEngine triggers urgent red flag on Tamil chest pain sample', async () => {
  const engine = new OfflineSpeechEngine('tamilEmergency');
  const result = engine.runWholeFlow();
  assert.equal(result.urgent, true);
  assert.equal(result.completed, true);
  assert.ok(result.alertText.includes('செவிலியரிடம்'));
});

await runTest('VHOOK-11: Chrome confidence=0 with non-empty transcript does not falsely trigger lowConfidence', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let captured = null;
  let lowConfCalled = false;

  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onResult: (text, conf) => { captured = { text, conf }; },
    onLowConfidence: () => { lowConfCalled = true; }
  });

  ctrl.start();
  MockSR.lastInstance.emitResult('Mujhe do din se bukhar hai', 0, true);
  assert.equal(lowConfCalled, false);
  assert.equal(captured.text, 'Mujhe do din se bukhar hai');
  assert.equal(captured.conf, 0.85);
  ctrl.destroy();
});

await runTest('VHOOK-12: SpeechRecognition onend without final result triggers onSilenceTimeout instead of hanging', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let silenceTriggered = false;

  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onSilenceTimeout: () => { silenceTriggered = true; }
  });

  ctrl.start();
  MockSR.lastInstance.onend?.();
  assert.equal(silenceTriggered, true);
  ctrl.destroy();
});

await runTest('VHOOK-13: Security - No console logging of patient transcripts and timers cleaned up on destroy', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  const origLog = console.log;
  const origInfo = console.info;
  const origClearTimeout = globalThis.clearTimeout;
  const logged = [];
  let clearedCount = 0;

  console.log = (...args) => logged.push(args.join(' '));
  console.info = (...args) => logged.push(args.join(' '));
  globalThis.clearTimeout = (id) => {
    if (id) clearedCount++;
    return origClearTimeout(id);
  };

  try {
    const secretTranscript = 'SECRET_PHI_FEVER_104';
    const ctrl = createSpeechRecognitionController({
      language: 'hi',
      getSpeechRecognition: () => MockSR,
      onResult: () => {}
    });
    ctrl.start();
    MockSR.lastInstance.emitResult(secretTranscript, 0.92, true);
    const engine = new OfflineSpeechEngine('hindiFever');
    engine.runWholeFlow();
    ctrl.destroy();

    assert.equal(logged.some(line => line.includes(secretTranscript)), false);
    assert.ok(clearedCount >= 1, 'Expected clearTimeout to be called on result/destroy');
  } finally {
    console.log = origLog;
    console.info = origInfo;
    globalThis.clearTimeout = origClearTimeout;
  }
});

await runTest('VHOOK-14: Empty transcript with confidence=0 still triggers lowConfidence ("I could not hear well") on Android/Chrome', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let lowConfMsg = null;

  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onLowConfidence: (_text, _conf, _count, msg) => { lowConfMsg = msg; }
  });

  ctrl.start();
  MockSR.lastInstance.emitResult('   ', 0, true);
  assert.ok(lowConfMsg && lowConfMsg.includes('माइक के थोड़ा पास'));
  ctrl.destroy();
});

await runTest('VHOOK-15: Every SpeechRecognition error code emits bilingual message and REAL mode never falls back to sample engine', async () => {
  const codes = ['network', 'not-allowed', 'service-not-allowed', 'audio-capture', 'no-speech'];
  for (const code of codes) {
    const MockSR = createMockSpeechRecognitionClass();
    let lastErr = null;
    const ctrl = createSpeechRecognitionController({
      language: 'hi',
      getSpeechRecognition: () => MockSR,
      onError: (c, count, msg) => { lastErr = { c, count, msg }; }
    });
    ctrl.start();
    MockSR.lastInstance.emitError(code);
    if (code === 'no-speech') {
      // Repeat no-speech to hit repeated threshold
      ctrl.start();
      MockSR.lastInstance.emitError(code);
    }
    assert.equal(lastErr.c, code);
    assert.ok(lastErr.msg.includes('Nurse:'), `Expected English nurse guidance for ${code}`);
    ctrl.destroy();
  }

  // Verify useVoiceSession REAL mode never invokes OfflineSpeechEngine on recognition errors
  const hookSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/voice/useVoiceSession.js'), 'utf8');
  assert.ok(hookSrc.includes('POST_TTS_LISTEN_DELAY_MS = 320'));
  assert.equal(/if\s*\(\s*errCode\s*===\s*['"]network['"]\s*\)[\s\S]{0,200}OfflineSpeechEngine/.test(hookSrc), false);
});

await runTest('VHOOK-16: Prevent double-start when active and never double-fire silence timeout after onerror', async () => {
  const MockSR = createMockSpeechRecognitionClass();
  let silenceCalls = 0;
  const ctrl = createSpeechRecognitionController({
    language: 'hi',
    getSpeechRecognition: () => MockSR,
    onSilenceTimeout: () => { silenceCalls++; },
    onError: () => {}
  });

  assert.equal(ctrl.start(), true);
  assert.equal(ctrl.start(), false, 'Second start while active must return false');
  MockSR.lastInstance.emitError('audio-capture');
  MockSR.lastInstance.onend?.();
  assert.equal(silenceCalls, 0, 'onend right after onerror must not also fire onSilenceTimeout');
  assert.equal(MockSR.lastInstance.continuous, false);
  assert.equal(MockSR.lastInstance.interimResults, true);
  assert.equal(countVoicesForLanguage([{ lang: 'hi-IN' }, { lang: 'en-US' }], 'hi'), 1);
  ctrl.destroy();
});

console.log('\n===============================================================');
console.log(` FRONTEND VOICE TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('===============================================================\n');
if (passed !== total) {
  process.exit(1);
}
