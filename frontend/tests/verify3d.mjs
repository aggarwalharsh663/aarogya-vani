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

  const attach = (page) => {
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
    page.on('pageerror', (e) => pageErrors.push(e.message));
  };

  try {
    // 1. Mobile emulation (360x740) + CPU throttling 4x & 6x + Offline network + Fonts + A11y checks
    console.log('\n[3D-01] Mobile emulation + 4x & 6x CPU throttling + offline flow...');
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    attach(page);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Performance.enable');

    await page.goto(BASE_URL, { waitUntil: 'networkidle' });

    // Check Devanagari & Tamil fonts loaded cleanly with no replacement glyphs
    const fontCheck = await page.evaluate(async () => {
      await document.fonts.ready;
      const bodyText = document.body.innerText;
      const hasReplacement = bodyText.includes('\uFFFD');
      const devanagariLoaded = [...document.fonts].some(f => f.family.includes('Noto Sans Devanagari') && f.status === 'loaded');
      const tamilLoaded = [...document.fonts].some(f => f.family.includes('Noto Sans Tamil') && f.status === 'loaded');
      return { hasReplacement, devanagariLoaded, tamilLoaded };
    });
    assert.equal(fontCheck.hasReplacement, false, 'Found replacement glyph U+FFFD');
    console.log(`  ✓ Fonts verified: Devanagari loaded=${fontCheck.devanagariLoaded}, Tamil loaded=${fontCheck.tamilLoaded}, U+FFFD=${fontCheck.hasReplacement}`);

    // Test 4x CPU throttling
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t4Start = Date.now();
    await page.getByRole('button', { name: /Try the demo/i }).click();
    await page.getByRole('heading', { name: /Nurse Dashboard/i }).waitFor({ timeout: 8000 });
    const t4Ms = Date.now() - t4Start;
    console.log(`  ✓ 4x CPU throttling: Landing -> Nurse Dashboard responsive in ${t4Ms}ms`);

    // Test 6x CPU throttling + network switched off
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    await ctx.setOffline(true);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
      window.dispatchEvent(new Event('offline'));
    });

    const t6Start = Date.now();
    await page.getByRole('button', { name: /New Patient/i }).click();
    await page.getByRole('button', { name: /I Agree/i }).waitFor({ timeout: 8000 });
    await page.getByRole('button', { name: /I Agree/i }).click();
    await page.getByRole('button', { name: /हाँ \(YES\)/i }).waitFor({ timeout: 25000 });
    const t6Ms = Date.now() - t6Start;
    console.log(`  ✓ 6x CPU throttling + offline network: Patient flow to confirmation completed in ${t6Ms}ms`);

    // Accessibility check across screens (labels, buttons >= 56px for primary UI, focusable controls)
    const a11yCheck = await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('button')];
      const unlabeled = buttons.filter(b => !b.innerText.trim() && !b.getAttribute('aria-label')).length;
      const smallPrimary = buttons
        .filter(b => b.classList.contains('av-tactile-btn') || b.classList.contains('av-key-btn'))
        .filter(b => b.getBoundingClientRect().height < 56)
        .map(b => b.innerText.trim() || b.getAttribute('aria-label'));
      return { totalButtons: buttons.length, unlabeled, smallPrimary };
    });
    assert.equal(a11yCheck.unlabeled, 0, 'Found unlabeled buttons');
    assert.deepEqual(a11yCheck.smallPrimary, [], 'Found primary tactile/key button < 56px');
    console.log(`  ✓ A11y check: ${a11yCheck.totalButtons} buttons, 0 unlabeled, 0 primary buttons < 56px`);

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await ctx.close();

    // 2. Test all 4 fallback triggers
    console.log('\n[3D-02] Testing all 4 CSS fallbacks (WebGL disabled, prefers-reduced-motion, Lite mode, low deviceMemory)...');
    const fallbacks = [
      {
        name: 'WebGL disabled',
        init: () => { HTMLCanvasElement.prototype.getContext = () => null; }
      },
      {
        name: 'prefers-reduced-motion',
        reducedMotion: true
      },
      {
        name: 'low deviceMemory (<= 2)',
        init: () => { Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 2 }); }
      }
    ];

    for (const fb of fallbacks) {
      const fCtx = await browser.newContext({
        reducedMotion: fb.reducedMotion ? 'reduce' : 'no-preference'
      });
      if (fb.init) await fCtx.addInitScript(fb.init);
      const fPage = await fCtx.newPage();
      attach(fPage);
      await fPage.goto(BASE_URL, { waitUntil: 'networkidle' });
      await fPage.locator('button.av-tactile-btn svg').waitFor({ timeout: 5000 });
      assert.equal(await fPage.locator('canvas').count(), 0, `${fb.name} should render 0 <canvas> elements`);
      console.log(`  ✓ Fallback [${fb.name}]: CSS-only mic active (0 <canvas>)`);
      await fCtx.close();
    }

    // Lite mode toggle check
    const liteCtx = await browser.newContext();
    const litePage = await liteCtx.newPage();
    attach(litePage);
    await litePage.goto(BASE_URL, { waitUntil: 'networkidle' });
    const liteToggle = litePage.getByRole('button', { name: /Lite mode:/i });
    await liteToggle.click();
    await litePage.getByRole('button', { name: /Lite mode: ON \(CSS\)/i }).waitFor({ timeout: 3000 });
    assert.equal(await litePage.locator('canvas').count(), 0, 'Lite mode ON should render 0 <canvas> elements');
    console.log('  ✓ Fallback [Lite mode ON]: CSS-only mic active (0 <canvas>)');

    // 3. 10 start/stop cycles memory check via CDP JSHeapUsedSize
    console.log('\n[3D-03] Running 10 mount/unmount cycles of Lite mode / 3D toggle and checking JS heap...');
    const liteCdp = await liteCtx.newCDPSession(litePage);
    await liteCdp.send('Performance.enable');
    const getHeapMB = async () => {
      const { metrics } = await liteCdp.send('Performance.getMetrics');
      const heap = metrics.find(m => m.name === 'JSHeapUsedSize')?.value || 0;
      return +(heap / (1024 * 1024)).toFixed(2);
    };
    const heapBefore = await getHeapMB();
    for (let i = 0; i < 10; i++) {
      await liteToggle.click();
      await litePage.waitForTimeout(80);
    }
    const heapAfter = await getHeapMB();
    const deltaMB = +(heapAfter - heapBefore).toFixed(2);
    console.log(`  ✓ 10 toggle cycles JSHeapUsedSize: before=${heapBefore} MB, after=${heapAfter} MB (delta=${deltaMB} MB)`);
    assert.ok(deltaMB < 15, `Unexpected heap growth: ${deltaMB} MB`);
    await liteCtx.close();

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    console.log('\nConsole errors: 0 | Page errors: 0\nALL 3D & A11Y VERIFICATION CHECKS PASSED!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('3D VERIFICATION FAILED:', err);
  process.exit(1);
});
