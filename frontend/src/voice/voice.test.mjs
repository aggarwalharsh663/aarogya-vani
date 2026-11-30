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
  normaliseLang,
  sanitizeTtsText,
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

await runTest('VHOOK-07: useSpeechSynthesis speaks at slow rate (0.85) and picks matching regional voice; sets utterance.voice on every call', async () => {
  const voices = [
    { name: 'Google US English', lang: 'en-US', voiceURI: 'Google US English', localService: false },
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false },
    { name: 'Google தமிழ்', lang: 'ta-IN', voiceURI: 'Google தமிழ்', localService: false }
  ];
  assert.equal(selectVoiceForLanguage(voices, 'hi').name, 'Google हिन्दी');
  assert.equal(selectVoiceForLanguage(voices, 'ta').name, 'Google தமிழ்');

  // normaliseLang utility
  assert.equal(normaliseLang('hi'), 'hi-IN');
  assert.equal(normaliseLang('hi_IN'), 'hi-IN');
  assert.equal(normaliseLang('ta'), 'ta-IN');
  assert.equal(normaliseLang('ta-IN'), 'ta-IN');

  const spokenUtterances = [];
  class MockUtterance {
    constructor(text) { this.text = text; this.voice = null; this.lang = ''; this.rate = 1; }
  }
  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { spokenUtterances.push(u); u.onend?.(); }
  };

  const synthCtrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterance
  });

  // Speak twice — both must use the same pinned voice
  // Await a microtask tick after each call so the async promise chain resolves
  let doneCalled = 0;
  synthCtrl.speak('नमस्ते', 'hi', () => { doneCalled++; });
  await new Promise(r => setTimeout(r, 0));
  synthCtrl.speak('आपका नाम क्या है?', 'hi', () => { doneCalled++; });
  await new Promise(r => setTimeout(r, 0));

  assert.equal(doneCalled, 2, 'Both onDone callbacks must have fired');
  assert.equal(spokenUtterances.length, 2, 'Two utterances must have been spoken');
  // Both utterances must use the same voice object (pinned)
  assert.ok(spokenUtterances[0].voice !== null, 'utterance.voice must be set');
  assert.equal(spokenUtterances[0].voice, spokenUtterances[1].voice, 'Both utterances must share the exact same pinned voice object');
  assert.equal(spokenUtterances[0].voice.name, 'Google हिन्दी');
  assert.equal(spokenUtterances[0].lang, 'hi-IN');
  assert.equal(spokenUtterances[0].rate, DEFAULT_SPEECH_RATE);
  assert.equal(DEFAULT_SPEECH_RATE, 0.85);

  // Pin info must report correctly
  const pin = synthCtrl.getPinnedInfo('hi');
  assert.ok(pin, 'Pin must exist after first speak');
  assert.equal(pin.name, 'Google हिन्दी');
  assert.equal(pin.voiceURI, 'Google हिन्दी');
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

// ============================================================
// VHOOK-17 to VHOOK-23: TTS voice pinning tests (req 1-8)
// ============================================================

// Helper: build a mock synth with configurable getVoices
function makeMockSynth(voicesFn) {
  return {
    speaking: false, pending: false,
    getVoices: voicesFn,
    cancel: () => {},
    speak: (u) => { u.onend?.(); },
    addEventListener: () => {},
    removeEventListener: () => {}
  };
}

class MockUtterancePinTest {
  constructor(text) { this.text = text; this.voice = null; this.lang = ''; this.rate = 1; }
}

await runTest('VHOOK-17: Voice pinned ONCE — greeting and all later utterances use the same voice object', async () => {
  const voices = [
    { name: 'Microsoft Hemant', lang: 'hi-IN', voiceURI: 'Microsoft Hemant Desktop', localService: true },
    { name: 'Google हिन्दी',    lang: 'hi-IN', voiceURI: 'Google हिन्दी',           localService: false }
  ];
  const spokenVoices = [];
  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { spokenVoices.push(u.voice); u.onend?.(); }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest
  });

  ctrl.speak('नमस्ते', 'hi', () => {});
  ctrl.speak('आपकी तकलीफ क्या है?', 'hi', () => {});
  ctrl.speak('आपने बताया…', 'hi', () => {});

  assert.equal(spokenVoices.length, 3, '3 utterances must have been spoken');
  assert.equal(spokenVoices[0], spokenVoices[1], 'Utterances 1+2 must share exact same pinned voice object');
  assert.equal(spokenVoices[1], spokenVoices[2], 'Utterances 2+3 must share exact same pinned voice object');
  assert.equal(spokenVoices[0].name, 'Microsoft Hemant', 'localService voice preferred');
});

await runTest('VHOOK-18: getVoices() empty on first speak → waits for voiceschanged then pins; first & later utterances same voice', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];
  let voicesChangedCb = null;
  let callCount = 0;
  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => callCount++ === 0 ? [] : voices,
    cancel: () => {},
    speak: (u) => { u.onend?.(); },
    addEventListener: (_evt, cb) => { voicesChangedCb = cb; },
    removeEventListener: () => {}
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest
  });

  let greetingDone = false;
  ctrl.speak('नमस्ते', 'hi', () => { greetingDone = true; });
  assert.equal(greetingDone, false, 'Must not have spoken yet (voices empty)');

  voicesChangedCb?.();
  assert.equal(greetingDone, true, 'Greeting must fire after voiceschanged');

  const pin = ctrl.getPinnedInfo('hi');
  assert.ok(pin, 'Voice must be pinned after voiceschanged');
  assert.equal(pin.name, 'Google हिन्दी');

  const spoken = [];
  mockSynth.speak = (u) => { spoken.push(u.voice); u.onend?.(); };
  ctrl.speak('अगला सवाल', 'hi', () => {});
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0], pin.voice, 'Second utterance must use the same pinned voice object');
});

await runTest('VHOOK-19: voiceschanged mid-session does NOT change the pinned voice if it still exists', async () => {
  const voicesV1 = [
    { name: 'Microsoft Hemant', lang: 'hi-IN', voiceURI: 'Microsoft Hemant Desktop', localService: true },
    { name: 'Google हिन्दी',    lang: 'hi-IN', voiceURI: 'Google हिन्दी',           localService: false }
  ];
  const voicesV2 = [
    { name: 'Google हिन्दी',    lang: 'hi-IN', voiceURI: 'Google हिन्दी',           localService: false },
    { name: 'Microsoft Hemant', lang: 'hi-IN', voiceURI: 'Microsoft Hemant Desktop', localService: true }
  ];

  let currentVoices = voicesV1;
  const mockSynth = makeMockSynth(() => currentVoices);
  mockSynth.speak = (u) => { u.onend?.(); };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest
  });

  ctrl.speak('नमस्ते', 'hi', () => {});
  const pinBefore = ctrl.getPinnedInfo('hi');
  assert.equal(pinBefore.name, 'Microsoft Hemant');

  currentVoices = voicesV2;
  ctrl.handleVoicesChanged();

  const pinAfter = ctrl.getPinnedInfo('hi');
  assert.equal(pinAfter.voiceURI, pinBefore.voiceURI, 'Pin must NOT change when voice still present');
});

await runTest('VHOOK-20: Re-ordered voice list picks the same voice (deterministic ranking / voiceURI tie-break)', async () => {
  const voices = [
    { name: 'Generic Hindi B', lang: 'hi-IN', voiceURI: 'B-uri', localService: false },
    { name: 'Generic Hindi A', lang: 'hi-IN', voiceURI: 'A-uri', localService: false }
  ];
  const reversed = [...voices].reverse();
  const v1 = selectVoiceForLanguage(voices, 'hi');
  const v2 = selectVoiceForLanguage(reversed, 'hi');
  assert.equal(v1.voiceURI, v2.voiceURI, 'Must pick the same voice regardless of input order');
  assert.equal(v1.voiceURI, 'A-uri');
});

await runTest('VHOOK-21: utterance.voice is set on every call; utterance.lang normalised (hi-IN / ta-IN)', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false },
    { name: 'Google தமிழ்',  lang: 'ta-IN', voiceURI: 'Google தமிழ்',  localService: false }
  ];
  const spoken = [];
  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { spoken.push({ voice: u.voice, lang: u.lang }); u.onend?.(); }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest
  });

  ctrl.speak('बुखार है', 'hi', () => {});
  ctrl.speak('தலைவலி', 'ta', () => {});
  ctrl.speak('दो दिन से', 'hi', () => {});

  assert.equal(spoken.length, 3);
  assert.ok(spoken[0].voice !== null, 'utterance.voice must not be null (hi)');
  assert.ok(spoken[1].voice !== null, 'utterance.voice must not be null (ta)');
  assert.equal(spoken[0].lang, 'hi-IN');
  assert.equal(spoken[1].lang, 'ta-IN');
  assert.equal(spoken[2].lang, 'hi-IN');
  assert.equal(spoken[0].voice, spoken[2].voice, 'Both hi utterances must use same pinned voice');
});

await runTest('VHOOK-22: Utterance failure retries once with same voice; second failure shows text fallback and keeps pin', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];
  let speakCallCount = 0;
  let fallbackText = null;

  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { speakCallCount++; u.onerror?.({ error: 'synthesis-failed' }); }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest,
    onTextFallbackChange: (t) => { fallbackText = t; }
  });

  let doneCalled = false;
  ctrl.speak('बुखार है', 'hi', () => { doneCalled = true; });
  await new Promise(r => setTimeout(r, 50));

  assert.equal(speakCallCount, 2, 'Must retry exactly once (2 total speak calls)');
  assert.equal(fallbackText, 'बुखार है', 'Text fallback must show original text');
  assert.equal(doneCalled, true, 'onDone must be called even after failure');

  const pin = ctrl.getPinnedInfo('hi');
  assert.ok(pin, 'Pin must remain after failure');
  assert.equal(pin.name, 'Google हिन्दी', 'Pin must NOT switch to another voice on failure');
});

await runTest('VHOOK-23: Utterance log tracks last 5 spoken utterances with voice name and URI', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];
  const mockSynth = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { u.onend?.(); }
  };

  let lastLog = [];
  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest,
    onUtteranceLogged: (log) => { lastLog = log; }
  });

  for (const t of ['एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह']) ctrl.speak(t, 'hi', () => {});

  const finalLog = ctrl.getUtteranceLog();
  assert.equal(finalLog.length, 5, 'Log must keep only last 5 utterances');
  assert.equal(finalLog[finalLog.length - 1].text, 'छह', 'Last entry must be the most recent utterance');
  assert.ok(finalLog.every(e => e.voiceName === 'Google हिन्दी'), 'All entries must name the pinned voice');
  assert.ok(finalLog.every(e => e.voiceURI === 'Google हिन्दी'), 'All entries must have voiceURI');
});

await runTest('VHOOK-24: sanitizeTtsText strips English Nurse text and transliterates BP into native script', async () => {
  assert.equal(
    sanitizeTtsText('आवाज पहचानने में समस्या हो रही है। (Nurse: Speech recognition failed twice)', 'hi'),
    'आवाज पहचानने में समस्या हो रही है।'
  );
  assert.equal(
    sanitizeTtsText('तुरंत नर्स को बताएं। (Nurse)', 'hi'),
    'तुरंत नर्स को बताएं।'
  );
  assert.equal(sanitizeTtsText('क्या आपका BP बढ़ा है?', 'hi'), 'क्या आपका बीपी बढ़ा है?');
  assert.equal(sanitizeTtsText('உங்கள் BP அதிகமாக உள்ளதா?', 'ta'), 'உங்கள் பிபி அதிகமாக உள்ளதா?');
  assert.equal(sanitizeTtsText('உங்கள் BP அதிகமாக உள்ளதா?', 'ta-SG'), 'உங்கள் பிபி அதிகமாக உள்ளதா?');
});

await runTest('VHOOK-25: stop() during speech invalidates utterance before cancel, does not retry/call onDone/start recognition, and allows new utterances after', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];
  let currentUtterance = null;
  let speakCount = 0;
  let speakingState = false;
  let recognitionStarted = 0;
  let onDoneCalls = 0;

  const mockSynth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    speak: (u) => {
      speakCount += 1;
      currentUtterance = u;
      mockSynth.speaking = true;
    },
    cancel: () => {
      const u = currentUtterance;
      mockSynth.speaking = false;
      currentUtterance = null;
      // Simulate Chrome firing onerror('canceled') when synth.cancel() is called
      if (u && typeof u.onerror === 'function') {
        u.onerror({ error: 'canceled' });
      }
    }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest,
    onSpeakingChange: (val) => { speakingState = val; }
  });

  // 1. Start speaking, then call stop() before it finishes
  ctrl.speak('नमस्ते', 'hi', () => {
    onDoneCalls += 1;
    recognitionStarted += 1;
  });
  assert.equal(speakCount, 1, 'Initial speak should queue 1 utterance');
  assert.equal(speakingState, true, 'Should be speaking');

  ctrl.stop();
  assert.equal(speakCount, 1, 'stop() must NOT trigger retry');
  assert.equal(onDoneCalls, 0, 'stop() must NOT call onDone');
  assert.equal(recognitionStarted, 0, 'stop() must NOT start recognition');
  assert.equal(speakingState, false, 'stop() must set speaking to false');

  // 2. Also verify 'interrupted' error is treated as intentional (never retried)
  let interruptedDoneCalls = 0;
  mockSynth.speak = (u) => {
    speakCount += 1;
    currentUtterance = u;
  };
  ctrl.speak('दूसरा सवाल', 'hi', () => { interruptedDoneCalls += 1; });
  assert.equal(speakCount, 2, 'New utterance after stop() must work');
  currentUtterance.onerror({ error: 'interrupted' });
  assert.equal(speakCount, 2, 'interrupted error must NOT trigger retry');
  assert.equal(interruptedDoneCalls, 1, 'interrupted utterance should resolve cleanly without retry');

  // 3. Normal utterance after stop() completes normally
  let normalDoneCalls = 0;
  mockSynth.speak = (u) => {
    speakCount += 1;
    currentUtterance = u;
    u.onend?.();
  };
  ctrl.speak('तीसरा सवाल', 'hi', () => { normalDoneCalls += 1; });
  assert.equal(speakCount, 3, 'Normal utterance after stop() must speak');
  assert.equal(normalDoneCalls, 1, 'Normal utterance must call onDone once');
});

await runTest('VHOOK-26: safetyTimer timeout invalidates handlers, cancels synth, waits for speaking=false before onDone, and logs "timeout recovery"', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];

  // Case 1: Utterance hangs (never fires onend) while synth.speaking stays true until 80ms after cancel()
  let cancelCalled = false;
  let recognitionStarted = false;
  let onDoneWhileSpeaking = false;
  const mockSynth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    speak: () => {
      mockSynth.speaking = true;
      // Intentionally never fires onend
    },
    cancel: () => {
      cancelCalled = true;
      // Simulate browser taking 80ms after cancel() to clear speaking=false
      setTimeout(() => {
        mockSynth.speaking = false;
      }, 80);
    }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest,
    getTimeoutMs: () => 25
  });

  await new Promise((done, fail) => {
    const guard = setTimeout(() => fail(new Error('timeout recovery did not complete within 1500ms')), 1500);
    ctrl.speak('अटका हुआ सवाल', 'hi', () => {
      clearTimeout(guard);
      if (mockSynth.speaking) onDoneWhileSpeaking = true;
      recognitionStarted = true;
      done();
    });
    // While mockSynth.speaking is still true at 50ms, onDone must remain pending
    setTimeout(() => {
      if (mockSynth.speaking && recognitionStarted) {
        fail(new Error('onDone fired while speaking was still true'));
      }
    }, 50);
  });

  assert.equal(cancelCalled, true, 'Timeout recovery must call synth.cancel()');
  assert.equal(onDoneWhileSpeaking, false, 'onDone/recognition must NOT start while synth.speaking is still true');
  assert.equal(recognitionStarted, true, 'onDone/recognition must run once cancel completes');
  const log = ctrl.getUtteranceLog();
  assert.ok(log.some(e => e.text === 'timeout recovery'), 'Debug utterance log must record "timeout recovery"');

  // Case 2: Normal utterance that fires onend must NEVER trigger timeout recovery
  let cancelCalledNormal = false;
  const mockSynthNormal = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    speak: (u) => { u.onend?.(); },
    cancel: () => { cancelCalledNormal = true; }
  };
  const ctrlNormal = createSpeechSynthesisController({
    getSynth: () => mockSynthNormal,
    getUtteranceCtor: () => MockUtterancePinTest,
    getTimeoutMs: () => 25
  });
  let normalDone = false;
  ctrlNormal.speak('सामान्य सवाल', 'hi', () => { normalDone = true; });
  await new Promise(r => setTimeout(r, 60));
  assert.equal(normalDone, true, 'Normal utterance must complete');
  assert.equal(cancelCalledNormal, false, 'Normal utterance must never trigger timeout cancel');
  assert.equal(ctrlNormal.getUtteranceLog().some(e => e.text === 'timeout recovery'), false, 'Normal utterance must not log timeout recovery');
});

await runTest('VHOOK-27: normaliseLang preserves explicit regions and selectVoiceForLanguage ranks hi-IN > hi > hi-FJ regardless of order or localService', async () => {
  // Explicit regions are preserved with normalised case and '-' separator
  assert.equal(normaliseLang('hi_in'), 'hi-IN');
  assert.equal(normaliseLang('HI_IN'), 'hi-IN');
  assert.equal(normaliseLang('hi-FJ'), 'hi-FJ');
  assert.equal(normaliseLang('hi_fj'), 'hi-FJ');
  assert.equal(normaliseLang('ta_in'), 'ta-IN');
  assert.equal(normaliseLang('TA_sg'), 'ta-SG');

  const vFJ = { name: 'Local Fiji Hindi', lang: 'hi-FJ', voiceURI: 'aaa-hi-fj', localService: true };
  const vIN = { name: 'Online India Hindi', lang: 'hi-IN', voiceURI: 'zzz-hi-in', localService: false };
  const vGen = { name: 'Generic Hindi', lang: 'hi', voiceURI: 'mmm-hi', localService: false };

  // All orderings of [hi-FJ (local), hi-IN (online), hi (generic)] must pick hi-IN
  const perms3 = [
    [vFJ, vIN, vGen],
    [vFJ, vGen, vIN],
    [vIN, vFJ, vGen],
    [vIN, vGen, vFJ],
    [vGen, vFJ, vIN],
    [vGen, vIN, vFJ]
  ];
  for (const list of perms3) {
    assert.equal(selectVoiceForLanguage(list, 'hi').voiceURI, 'zzz-hi-in', 'hi-IN (online) must beat hi-FJ (local) and generic hi');
  }

  // With only hi-FJ (local) and hi (generic), hi must win over hi-FJ regardless of order
  assert.equal(selectVoiceForLanguage([vFJ, vGen], 'hi').voiceURI, 'mmm-hi', 'Generic hi must beat hi-FJ');
  assert.equal(selectVoiceForLanguage([vGen, vFJ], 'hi').voiceURI, 'mmm-hi', 'Generic hi must beat hi-FJ regardless of order');

  // Underscore & case variants in voice.lang still match exact tier
  const vUnderscore = { name: 'Lower Underscore Hindi', lang: 'hi_in', voiceURI: 'u-hi-in', localService: false };
  assert.equal(selectVoiceForLanguage([vFJ, vUnderscore], 'hi').voiceURI, 'u-hi-in', 'hi_in must normalise to hi-IN and beat hi-FJ');
});

await runTest('VHOOK-28: disappearing pinned voice with no replacement deletes pin, sets hasVoice=false and enables textFallback; with replacement re-pins once; reorder keeps pin', async () => {
  const v1 = { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'uri-hi-1', localService: false };
  const v2 = { name: 'Microsoft Hemant', lang: 'hi-IN', voiceURI: 'uri-hi-2', localService: true };
  let voices = [v1, v2];
  let fallbackVal = null;
  const debugSwitches = [];

  const mockSynth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => { u.onend?.(); }
  };

  const ctrl = createSpeechSynthesisController({
    getSynth: () => mockSynth,
    getUtteranceCtor: () => MockUtterancePinTest,
    onTextFallbackChange: (val) => { fallbackVal = val; },
    onDebugVoiceSwitch: (reason, oldURI, newURI) => { debugSwitches.push({ reason, oldURI, newURI }); }
  });

  // Initial pin -> v2 (localService + Microsoft Hemant)
  const initialPin = ctrl.pinVoiceForLanguage('hi');
  assert.equal(initialPin.voiceURI, 'uri-hi-2');

  // 1. Reordering voice list alone never changes a valid pin
  voices = [v2, v1];
  ctrl.handleVoicesChanged();
  assert.equal(ctrl.getPinnedInfo('hi').voiceURI, 'uri-hi-2', 'Reordering must not change valid pin');
  assert.equal(debugSwitches.length, 0, 'Reordering must not log a debug voice switch');

  // 2. Pinned voice removed WITH a replacement -> re-pins once to v1 and notes it in debug panel
  voices = [v1];
  ctrl.handleVoicesChanged();
  assert.equal(ctrl.getPinnedInfo('hi').voiceURI, 'uri-hi-1', 'Must re-pin to remaining replacement');
  assert.equal(debugSwitches.length, 1, 'Must log debug voice switch once');

  // 3. Pinned voice removed with NO replacement -> deletes pin, hasVoice=false, textFallback truthy
  voices = [{ name: 'Google US English', lang: 'en-US', voiceURI: 'uri-en', localService: false }];
  ctrl.handleVoicesChanged();
  assert.equal(ctrl.getPinnedInfo('hi'), null, 'Pin must be deleted when no replacement exists');
  assert.ok(Boolean(fallbackVal), 'textFallback must be enabled when no replacement exists');
  const res = ctrl.speak('नमस्ते', 'hi', () => {});
  assert.equal(res.hasVoice, false, 'hasVoice must be false when no replacement exists');
  assert.ok(Boolean(res.textFallback), 'speak() must return truthy textFallback when no replacement exists');
});

await runTest('VHOOK-29: synchronous exception from synth.speak() routes through error retry path, enables textFallback after 2 failures, and never reports success', async () => {
  const voices = [
    { name: 'Google हिन्दी', lang: 'hi-IN', voiceURI: 'Google हिन्दी', localService: false }
  ];

  // Case 1: speak() throws once, then succeeds on retry with the same pinned voice
  let attempts1 = 0;
  let fallback1 = null;
  let done1 = 0;
  const seenVoices1 = [];
  const mockSynth1 = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: (u) => {
      attempts1 += 1;
      seenVoices1.push(u.voice);
      if (attempts1 === 1) throw new Error('AudioContext not allowed');
      u.onend?.();
    }
  };
  const ctrl1 = createSpeechSynthesisController({
    getSynth: () => mockSynth1,
    getUtteranceCtor: () => MockUtterancePinTest,
    onTextFallbackChange: (val) => { fallback1 = val; }
  });
  const res1 = ctrl1.speak('नमस्ते', 'hi', () => { done1 += 1; });
  assert.equal(attempts1, 2, 'First throw must retry once');
  assert.strictEqual(seenVoices1[0], seenVoices1[1], 'Retry must use the same pinned voice');
  assert.equal(done1, 1, 'Flow must complete after retry succeeds');
  assert.equal(fallback1, null, 'Text fallback must remain null when retry succeeds');
  assert.equal(res1.spoken, true, 'spoken should be true when retry succeeds');

  // Case 2: speak() throws twice -> text fallback shown, flow continues, never reports spoken=true
  let attempts2 = 0;
  let fallback2 = null;
  let done2 = 0;
  const mockSynth2 = {
    speaking: false, pending: false,
    getVoices: () => voices,
    cancel: () => {},
    speak: () => {
      attempts2 += 1;
      throw new Error('Synthesis failed');
    }
  };
  const ctrl2 = createSpeechSynthesisController({
    getSynth: () => mockSynth2,
    getUtteranceCtor: () => MockUtterancePinTest,
    onTextFallbackChange: (val) => { fallback2 = val; }
  });
  const res2 = ctrl2.speak('आपका नाम क्या है?', 'hi', () => { done2 += 1; });
  assert.equal(attempts2, 2, 'Should try initial + 1 retry = 2 attempts');
  assert.ok(Boolean(fallback2), 'Text fallback must be shown after 2 throws');
  assert.equal(done2, 1, 'Flow must continue via onDone after 2 throws');
  assert.equal(res2.spoken, false, 'Must never report spoken=true when speak() threw twice');
  assert.ok(Boolean(res2.textFallback), 'Returned result must include textFallback');
});

console.log('\n===============================================================');
console.log(`   FRONTEND VOICE TEST RESULTS: ${passed} / ${total} PASSED`);
console.log('===============================================================\n');
if (passed !== total) {
  process.exit(1);
}
