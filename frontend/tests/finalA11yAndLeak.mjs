import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const BASE_URL = 'http://localhost:3000';

async function auditScreen(page, name) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  const violations = results.violations;
  console.log(`[AXE] ${name}: ${violations.length} violation(s)`);
  for (const v of violations) {
    console.log(`  - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes) -> ${v.nodes[0]?.html}`);
  }
  return violations;
}

async function run() {
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
  } catch {
    browser = await chromium.launch({ headless: true });
  }

  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');

  const allViolations = [];
  try {
    // 1. Landing Screen axe audit
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    allViolations.push(...(await auditScreen(page, 'LandingScreen')));

    // 2. 50 start/stop cycles of MicOrb3D (mount/unmount + click) & JS heap measurement
    const getHeapMB = async () => {
      const { metrics } = await cdp.send('Performance.getMetrics');
      const heap = metrics.find(m => m.name === 'JSHeapUsedSize')?.value || 0;
      return +(heap / (1024 * 1024)).toFixed(2);
    };

    const liteToggle = page.getByRole('button', { name: /Lite mode:/i });
    const heapBefore = await getHeapMB();
    for (let i = 0; i < 50; i++) {
      await liteToggle.click();
    }
    await page.waitForTimeout(200);
    const heapAfter = await getHeapMB();
    const deltaMB = +(heapAfter - heapBefore).toFixed(2);
    console.log(`[LEAK-50] 50 MicOrb3D mount/unmount cycles JSHeapUsedSize: before=${heapBefore} MB, after=${heapAfter} MB (delta=${deltaMB} MB)`);

    // 3. Nurse Screen axe audit
    await page.getByRole('button', { name: /Try the demo/i }).click();
    await page.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 5000 });
    allViolations.push(...(await auditScreen(page, 'NurseScreen')));

    // 4. Patient Consent & Active Voice Screen axe audit
    await ctx.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });
    await page.getByRole('button', { name: /New Patient/i }).click();
    await page.getByRole('button', { name: /I Agree/i }).waitFor({ timeout: 5000 });
    allViolations.push(...(await auditScreen(page, 'PatientConsentScreen')));

    await page.getByRole('button', { name: /I Agree/i }).click();
    await page.locator('button.av-tactile-btn').first().waitFor({ timeout: 5000 });
    allViolations.push(...(await auditScreen(page, 'PatientVoiceListeningScreen')));

    const yesBtn = page.getByRole('button', { name: /हाँ \(YES\)/i });
    await yesBtn.waitFor({ timeout: 20000 });
    await yesBtn.click();
    await page.getByRole('button', { name: /View on Doctor Screen/i }).click();

    // 5. Doctor Screen axe audit
    await page.getByRole('heading', { name: /Doctor Intake Dashboard/i }).waitFor({ timeout: 5000 });
    allViolations.push(...(await auditScreen(page, 'DoctorScreen')));

    assert.equal(allViolations.length, 0, `Found ${allViolations.length} axe-core accessibility violation(s)`);
    assert.ok(deltaMB < 15, `Unexpected heap growth after 50 cycles: ${deltaMB} MB`);
    console.log('\nALL AXE-CORE & 50-CYCLE LEAK CHECKS PASSED (0 violations)!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('AXE / LEAK CHECK FAILED:', err.message);
  process.exit(1);
});
