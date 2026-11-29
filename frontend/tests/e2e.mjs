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
    // 1. REAL Mode with offline / SpeechRecognition error: NEVER switches to sample engine, shows bilingual message + nurse typing fallback
    console.log('\n[E2E-01] Testing REAL mode (Try the demo -> New Patient -> network/offline error -> Nurse typing fallback -> Doctor Screen)...');
    const context = await browser.newContext();
    const page = await context.newPage();
    attachListeners(page);

    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'networkidle' });
    // Ensure Devanagari/Tamil 500-weight font subsets are cached before simulating clinic offline loss
    await page.evaluate(async () => {
      await Promise.all([
        document.fonts.load('500 16px "Noto Sans Devanagari"', 'अ'),
        document.fonts.load('500 16px "Noto Sans Tamil"', 'அ')
      ]);
    });
    await page.getByRole('button', { name: /Try the demo/i }).click();
    await page.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });

    // Force offline before New Patient so SpeechRecognition fails in REAL mode
    await context.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });

    await page.getByRole('button', { name: /New Patient/i }).click();
    await page.getByText(/symptom intake only, not medical advice/i).waitFor({ timeout: 5000 });

    // Debug panel must render with ?debug=1 and report engine: real
    await page.getByLabel('Voice Debug Panel').waitFor({ timeout: 5000 });
    await page.getByText(/Engine:\s*real/i).waitFor({ timeout: 5000 });

    await page.getByRole('button', { name: /I Agree/i }).click();

    // Must switch to Nurse-Assisted Typing Fallback with bilingual message — NEVER scripted sample answers
    const nurseInput = page.locator('#nurse-assist-input');
    await nurseInput.waitFor({ timeout: 5000 });
    assert.equal(await page.getByText('SAMPLE DATA').count(), 0, 'REAL mode must NEVER show SAMPLE DATA');

    // Walk real nurse-typed intake to confirmation (max 8 questions or earlier if answered)
    const answers = ['मुझे दो दिन से तेज बुखार है', 'बहुत ज्यादा दर्द है', 'गले में दर्द है', 'उल्टी नहीं है', 'पैरासिटामोल गोली ली है', 'कोई बीमारी नहीं है'];
    for (const ans of answers) {
      if (await page.getByRole('button', { name: /हाँ \(YES\)/i }).isVisible()) break;
      await nurseInput.fill(ans);
      await page.getByRole('button', { name: /^Submit$/i }).click();
      await page.waitForTimeout(150);
    }

    const realYesBtn = page.getByRole('button', { name: /हाँ \(YES\)/i });
    await realYesBtn.waitFor({ timeout: 8000 });
    // Check patient-language readback has no English fragments or double danda
    const readbackPara = await page.locator('p').first().innerText();
    assert.equal(readbackPara.includes('।।'), false, 'Readback must not have double danda');
    assert.equal(readbackPara.includes('Severe'), false, 'Readback must not contain English severity');
    assert.equal(readbackPara.includes('Head'), false, 'Readback must not default to Head');

    await realYesBtn.click();
    await page.getByRole('button', { name: /View on Doctor Screen/i }).click();
    await page.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    assert.equal(await page.getByText('SAMPLE DATA').count(), 0, 'Real intake on Doctor screen must not be labelled SAMPLE DATA');
    console.log('  ✓ PASS [E2E-01]: REAL mode never entered sample mode, used nurse fallback cleanly, and saved real record.');
    await context.close();

    // 2. SAMPLE mode ("Try a sample patient"): visibly labelled SAMPLE DATA through Consent -> DoctorScreen
    console.log('[E2E-02] Testing SAMPLE mode (Try a sample patient (Hindi) -> SAMPLE DATA label -> Confirm -> Doctor Screen)...');
    const sampleCtx = await browser.newContext();
    const samplePage = await sampleCtx.newPage();
    attachListeners(samplePage);

    await samplePage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await samplePage.getByRole('button', { name: /Try a sample patient \(Hindi\)/i }).click();
    await samplePage.getByText('SAMPLE DATA').first().waitFor({ timeout: 5000 });
    await samplePage.getByRole('button', { name: /I Agree/i }).click();

    const sampleYesBtn = samplePage.getByRole('button', { name: /हाँ \(YES\)/i });
    await sampleYesBtn.waitFor({ timeout: 20000 });
    await sampleYesBtn.click();
    await samplePage.getByRole('button', { name: /View on Doctor Screen/i }).click();
    await samplePage.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    await samplePage.getByText('SAMPLE DATA').first().waitFor({ timeout: 5000 });
    console.log('  ✓ PASS [E2E-02]: SAMPLE mode flagged and labelled SAMPLE DATA on Consent and Doctor Screen.');
    await sampleCtx.close();

    // 3. Red-flag urgent case (Tamil chest pain)
    console.log('[E2E-03] Testing Red-Flag Urgent Sample (Tamil)...');
    const urgentCtx = await browser.newContext();
    const urgentPage = await urgentCtx.newPage();
    attachListeners(urgentPage);

    await urgentPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await urgentPage.getByRole('button', { name: /Urgent Sample \(Tamil\)/i }).click();
    await urgentPage.getByRole('button', { name: /I Agree/i }).click();
    await urgentPage.getByText(/Please tell the nurse right now/i).waitFor({ timeout: 10000 });
    console.log('  ✓ PASS [E2E-03]: Red-flag case triggered URGENT alert.');
    await urgentCtx.close();

    // 4. Unsupported browser screen (SpeechRecognition missing)
    console.log('[E2E-04] Testing Unsupported Browser Screen...');
    const unsupCtx = await browser.newContext();
    await unsupCtx.addInitScript(() => {
      delete window.SpeechRecognition;
      delete window.webkitSpeechRecognition;
    });
    const unsupPage = await unsupCtx.newPage();
    attachListeners(unsupPage);

    await unsupPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await unsupPage.getByText(/Please open this app in Google Chrome/i).first().waitFor({ timeout: 5000 });
    console.log('  ✓ PASS [E2E-04]: Unsupported browser screen displayed.');
    await unsupCtx.close();

    // 5. WebGL-disabled fallback
    console.log('[E2E-05] Testing WebGL-disabled CSS fallback...');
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
    console.log('  ✓ PASS [E2E-05]: WebGL-disabled fallback activated CSS mic (0 canvas elements).');
    await noGlCtx.close();

    console.log('\nLoaded JS bundles from http://localhost:3000:', Array.from(loadedBundles).join(', '));
    assert.ok(Array.from(loadedBundles).some(b => b.startsWith('index-') && b.endsWith('.js')), 'Expected main Vite index bundle');
    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors detected: ${pageErrors.join(' | ')}`);
    console.log('Console errors: 0 | Page errors: 0\nALL PLAYWRIGHT E2E CHECKS PASSED (5 / 5)');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
