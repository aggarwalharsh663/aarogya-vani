import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = 'http://localhost:3000';

async function run() {
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
  } catch {
    browser = await chromium.launch({ headless: true });
  }
  const consoleErrors = [];
  const pageErrors = [];
  const loadedBundles = new Set();

  const attachListeners = (page) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('response', (res) => {
      const url = res.url();
      if (url.includes('/assets/') && url.endsWith('.js')) {
        loadedBundles.add(url.split('/').pop());
      }
    });
  };

  try {
    // 1. Landing -> Try the demo -> New Patient -> Spoken flow (offline engine) -> Confirm -> Doctor screen
    console.log('\n[E2E-01] Testing Landing -> Try the demo -> New Patient -> Offline Spoken Flow -> Confirm -> Doctor Screen...');
    const context = await browser.newContext();
    const page = await context.newPage();
    attachListeners(page);

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Try the demo/i }).click();
    await page.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });

    // Trigger offline mode so useVoiceSession uses OfflineSpeechEngine deterministically
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });

    await page.getByRole('button', { name: /New Patient/i }).click();
    await page.getByText(/symptom intake only, not medical advice/i).waitFor({ timeout: 5000 });
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });

    await page.getByRole('button', { name: /I Agree/i }).click();

    // Wait for OfflineSpeechEngine to walk through the Hindi fever turns and reach confirmation
    const yesBtn = page.getByRole('button', { name: /हाँ \(YES\)/i });
    await yesBtn.waitFor({ timeout: 20000 });
    await yesBtn.click();

    // Thank-you screen with token number -> Doctor Screen
    await page.getByRole('button', { name: /View on Doctor Screen/i }).waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: /View on Doctor Screen/i }).click();

    await page.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    await page.getByText(/This is intake, not medical advice/i).first().waitFor({ timeout: 5000 });
    console.log('  ✓ PASS [E2E-01]: Full offline demo flow completed and Doctor Screen rendered summary.');
    await context.close();

    // 2. Red-flag urgent case (Tamil chest pain)
    console.log('[E2E-02] Testing Red-Flag Urgent Sample (Tamil)...');
    const urgentCtx = await browser.newContext();
    const urgentPage = await urgentCtx.newPage();
    attachListeners(urgentPage);

    await urgentPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await urgentPage.getByRole('button', { name: /Urgent Sample \(Tamil\)/i }).click();
    await urgentPage.getByRole('button', { name: /I Agree/i }).click();
    await urgentPage.getByText(/Please tell the nurse right now/i).waitFor({ timeout: 10000 });
    console.log('  ✓ PASS [E2E-02]: Red-flag case triggered URGENT alert.');
    await urgentCtx.close();

    // 3. Unsupported browser screen (SpeechRecognition missing)
    console.log('[E2E-03] Testing Unsupported Browser Screen...');
    const unsupCtx = await browser.newContext();
    await unsupCtx.addInitScript(() => {
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
    });
    const unsupPage = await unsupCtx.newPage();
    attachListeners(unsupPage);

    await unsupPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await unsupPage.getByText(/Please open this app in Google Chrome/i).first().waitFor({ timeout: 5000 });
    console.log('  ✓ PASS [E2E-03]: Unsupported browser screen displayed.');
    await unsupCtx.close();

    // 4. WebGL-disabled fallback
    console.log('[E2E-04] Testing WebGL-disabled CSS fallback...');
    const noGlCtx = await browser.newContext();
    await noGlCtx.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    const noGlPage = await noGlCtx.newPage();
    attachListeners(noGlPage);

    await noGlPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await noGlPage.locator('button.av-tactile-btn svg').waitFor({ timeout: 5000 });
    const canvasCount = await noGlPage.locator('canvas').count();
    assert.equal(canvasCount, 0, 'Expected zero <canvas> elements when WebGL is disabled');
    console.log('  ✓ PASS [E2E-04]: WebGL-disabled fallback activated CSS mic (0 canvas elements).');
    await noGlCtx.close();

    console.log('\nLoaded JS bundles from http://localhost:3000:', Array.from(loadedBundles).join(', '));
    assert.ok(Array.from(loadedBundles).some(b => b.startsWith('index-') && b.endsWith('.js')), 'Expected main Vite index bundle');
    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors detected: ${pageErrors.join(' | ')}`);
    console.log('Console errors: 0 | Page errors: 0\nALL PLAYWRIGHT E2E CHECKS PASSED (4 / 4)');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
