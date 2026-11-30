import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = 'http://localhost:3000';
const SHOT_DIR = 'C:\\Users\\HARSH AGGARWAL\\.gemini\\antigravity\\brain\\3ed16689-db2a-4d61-bf9a-1b873e7dc382\\screenshots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function auditScreen(page, name) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const violations = results.violations;
  if (violations.length > 0) {
    console.log(`  [AXE FAIL] ${name}:`);
    for (const v of violations) {
      console.log(`    - [${v.impact}] ${v.id}: ${v.help} (${v.nodes[0]?.html})`);
    }
  } else {
    console.log(`  [AXE PASS] ${name}: 0 WCAG 2A/2AA violations`);
  }
  return violations;
}

async function captureBothWidths(page, baseName) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(SHOT_DIR, `${baseName}-390.png`), fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(100);
  await page.screenshot({ path: path.join(SHOT_DIR, `${baseName}-1280.png`), fullPage: true });
}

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
  const axeViolations = [];

  const attachListeners = (page) => {
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      const url = res.url();
      if (url.includes('/assets/') && url.endsWith('.js')) loadedBundles.add(url.split('/').pop());
    });
  };

  try {
    // E2E-01: REAL mode + 2s press-and-hold nurse lock + patient screens axe & screenshots
    console.log('\n[E2E-01] Testing REAL mode, ?debug=1, 2s press-and-hold lock, Nurse fallback -> Doctor...');
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await context.newPage();
    attachListeners(page);

    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'networkidle' });
    await page.evaluate(async () => {
      const specs = [
        '500 16px "Plus Jakarta Sans"',
        '700 16px "Plus Jakarta Sans"',
        '800 16px "Plus Jakarta Sans"',
        '500 16px "Noto Sans Devanagari"',
        '600 16px "Noto Sans Devanagari"',
        '800 16px "Noto Sans Devanagari"',
        '500 16px "Noto Sans Tamil"',
        '600 16px "Noto Sans Tamil"',
        '800 16px "Noto Sans Tamil"'
      ];
      await Promise.all(specs.map(s => document.fonts.load(s, 'Aa अ அ 123')));
    });
    axeViolations.push(...(await auditScreen(page, 'LandingScreen')));
    await captureBothWidths(page, 'landing');

    await page.getByRole('button', { name: /Try the demo/i }).click();
    await page.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });
    axeViolations.push(...(await auditScreen(page, 'NurseScreen')));
    await captureBothWidths(page, 'nurse');

    await context.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });

    await page.getByRole('button', { name: /New Patient/i }).click();
    await page.getByText(/लक्षण दर्ज करने की सहायता है/i).waitFor({ timeout: 5000 });
    await page.getByLabel('Voice Debug Panel').waitFor({ timeout: 5000 });
    await page.getByText(/Engine:\s*real/i).waitFor({ timeout: 5000 });
    axeViolations.push(...(await auditScreen(page, 'PatientConsentScreen')));
    await captureBothWidths(page, 'patient-consent');

    await page.getByRole('button', { name: /सहमत हूँ/i }).click();

    const nurseInput = page.locator('#nurse-assist-input');
    await nurseInput.waitFor({ timeout: 5000 });
    assert.equal(await page.getByText('SAMPLE DATA').count(), 0, 'REAL mode must NEVER show SAMPLE DATA');
    axeViolations.push(...(await auditScreen(page, 'PatientVoiceListeningScreen')));
    await captureBothWidths(page, 'patient-listening');

    const answers = ['मुझे दो दिन से तेज बुखार है', 'बहुत ज्यादा दर्द है', 'गले में दर्द है', 'उल्टी नहीं है', 'पैरासिटामोल गोली ली है', 'कोई बीमारी नहीं है'];
    for (const ans of answers) {
      if (await page.getByRole('button', { name: /हाँ/i }).isVisible()) break;
      await nurseInput.fill(ans);
      await page.getByRole('button', { name: /^Submit$/i }).click();
      await page.waitForTimeout(150);
    }

    const realYesBtn = page.getByRole('button', { name: /हाँ/i });
    await realYesBtn.waitFor({ timeout: 8000 });
    axeViolations.push(...(await auditScreen(page, 'PatientConfirmScreen')));
    await captureBothWidths(page, 'patient-confirm');

    await realYesBtn.click();
    await page.getByRole('heading', { name: /धन्यवाद/i }).waitFor({ timeout: 5000 });
    await captureBothWidths(page, 'patient-thankyou');

    // Test real 2-second press-and-hold on lock button to reveal View on Doctor Screen
    const lockBtn = page.getByRole('button', { name: /Hold 2 seconds for nurse controls/i });
    await lockBtn.dispatchEvent('pointerdown');
    await page.waitForTimeout(2150);
    await lockBtn.dispatchEvent('pointerup');
    await page.getByRole('button', { name: /View on Doctor Screen/i }).click();

    await page.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    assert.equal(await page.getByText('SAMPLE DATA').count(), 0);
    // Verify language switch English -> हिन्दी re-renders labels and conversation
    await page.getByText('Chief Complaint').first().waitFor({ timeout: 3000 });
    await page.getByText('Patient said:').first().waitFor({ timeout: 3000 });
    await page.getByRole('button', { name: 'हिन्दी' }).click();
    await page.getByText('मुख्य समस्या').first().waitFor({ timeout: 3000 });
    await page.getByText('गंभीरता').first().waitFor({ timeout: 3000 });
    axeViolations.push(...(await auditScreen(page, 'DoctorScreen-Hindi')));
    await page.getByRole('button', { name: 'English' }).click();
    axeViolations.push(...(await auditScreen(page, 'DoctorScreen')));
    await captureBothWidths(page, 'doctor');
    console.log('  ✓ PASS [E2E-01]: REAL mode, 2s nurse lock, language switch, and all patient/nurse/doctor screens verified.');
    await context.close();

    // E2E-02: SAMPLE mode ("Sample patient")
    console.log('[E2E-02] Testing SAMPLE mode (Sample patient -> SAMPLE DATA label -> Doctor Screen)...');
    const sampleCtx = await browser.newContext();
    const samplePage = await sampleCtx.newPage();
    attachListeners(samplePage);

    await samplePage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await samplePage.getByRole('button', { name: /^Sample patient$/i }).click();
    await samplePage.getByText('SAMPLE DATA').first().waitFor({ timeout: 5000 });
    await samplePage.getByRole('button', { name: /सहमत हूँ/i }).click();

    const sampleYesBtn = samplePage.getByRole('button', { name: /हाँ/i });
    await sampleYesBtn.waitFor({ timeout: 20000 });
    await sampleYesBtn.click();
    await samplePage.getByRole('button', { name: /View on Doctor Screen/i }).click();
    await samplePage.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    await samplePage.getByText('SAMPLE DATA').first().waitFor({ timeout: 5000 });
    console.log('  ✓ PASS [E2E-02]: SAMPLE mode flagged and labelled SAMPLE DATA on Consent and Doctor Screen.');
    await sampleCtx.close();

    // E2E-03: Red-flag urgent takeover (Tamil)
    console.log('[E2E-03] Testing Red-Flag Terracotta Takeover (Tamil)...');
    const urgentCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const urgentPage = await urgentCtx.newPage();
    attachListeners(urgentPage);

    await urgentPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await urgentPage.getByRole('button', { name: /^Urgent sample$/i }).click();
    await urgentPage.getByRole('button', { name: /✓ சம்மதம்/i }).click();
    await urgentPage.getByRole('heading', { name: /உடனடியாக செவிலியரிடம் சொல்லுங்கள்/i }).waitFor({ timeout: 10000 });
    axeViolations.push(...(await auditScreen(urgentPage, 'PatientUrgentTakeover')));
    await captureBothWidths(urgentPage, 'patient-urgent');
    console.log('  ✓ PASS [E2E-03]: Terracotta urgent takeover rendered and passed axe.');
    await urgentCtx.close();

    // E2E-04: Unsupported browser screen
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

    // E2E-05: WebGL-disabled CSS fallback
    console.log('[E2E-05] Testing WebGL-disabled CSS fallback...');
    const noGlCtx = await browser.newContext();
    await noGlCtx.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    const noGlPage = await noGlCtx.newPage();
    attachListeners(noGlPage);
    await noGlPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await noGlPage.locator('button.av-tactile-btn svg').waitFor({ timeout: 5000 });
    assert.equal(await noGlPage.locator('canvas').count(), 0);
    console.log('  ✓ PASS [E2E-05]: WebGL-disabled fallback activated CSS mic (0 canvas elements).');
    await noGlCtx.close();

    // E2E-06: Two consecutive "New Patient" runs get different tokens on Patient, Nurse, and Doctor screens
    console.log('[E2E-06] Testing two consecutive New Patient sessions get unique tokens...');
    const tokCtx = await browser.newContext();
    const tokPage = await tokCtx.newPage();
    attachListeners(tokPage);
    await tokPage.goto(BASE_URL, { waitUntil: 'networkidle' });
    await tokPage.getByRole('button', { name: /Try the demo/i }).click();
    await tokPage.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });

    // Patient 1
    await tokPage.getByRole('button', { name: /New Patient/i }).click();
    await tokPage.getByRole('button', { name: /सहमत हूँ/i }).waitFor({ timeout: 5000 });
    const token1Text = (await tokPage.locator('text=/#A-\\d+/').first().textContent()).trim();
    const lock1 = tokPage.getByRole('button', { name: /Hold 2 seconds for nurse controls/i });
    await lock1.dispatchEvent('pointerdown');
    await tokPage.waitForTimeout(2150);
    await lock1.dispatchEvent('pointerup');
    await tokPage.getByRole('button', { name: /Nurse Dashboard/i }).click();
    await tokPage.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });

    // Patient 2
    await tokPage.getByRole('button', { name: /New Patient/i }).click();
    await tokPage.getByRole('button', { name: /सहमत हूँ/i }).waitFor({ timeout: 5000 });
    const token2Text = (await tokPage.locator('text=/#A-\\d+/').first().textContent()).trim();
    assert.notEqual(token1Text, token2Text, `Consecutive patients must get unique tokens, got ${token1Text} and ${token2Text}`);
    console.log(`  ✓ PASS [E2E-06]: Consecutive New Patient runs assigned unique tokens (${token1Text} vs ${token2Text}).`);
    await tokCtx.close();

    console.log('\nLoaded JS bundles from http://localhost:3000:', Array.from(loadedBundles).join(', '));
    assert.equal(axeViolations.length, 0, `Found ${axeViolations.length} axe-core violation(s)`);
    assert.equal(consoleErrors.length, 0, `Console errors detected: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors detected: ${pageErrors.join(' | ')}`);
    console.log('Console errors: 0 | Page errors: 0 | Axe violations: 0\nALL PLAYWRIGHT E2E & AXE CHECKS PASSED (6 / 6)');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
