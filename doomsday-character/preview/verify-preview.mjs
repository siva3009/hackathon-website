import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const PREVIEW_URL = 'http://127.0.0.1:4302/';
const RENDERS_DIR = path.resolve(process.cwd(), 'doomsday-character', 'renders');
const DOCS_DIR = path.resolve(process.cwd(), 'doomsday-character', 'documentation');
const TMP_VIDEO_DIR = path.join(RENDERS_DIR, 'video-tmp');
fs.mkdirSync(TMP_VIDEO_DIR, { recursive: true });

async function run() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1366, height: 820 },
    recordVideo: { dir: TMP_VIDEO_DIR, size: { width: 1280, height: 768 } },
  });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('[CONSOLE_ERR]', msg.text());
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    console.error('[PAGE_ERR]', err.message);
    pageErrors.push(err.message);
  });
  page.on('requestfailed', (req) => {
    console.error('[REQ_FAIL]', req.url(), req.failure()?.errorText);
  });

  await page.goto(PREVIEW_URL, { waitUntil: 'domcontentloaded' });
  console.log('[VERIFY] Page opened, waiting for High GLB...');
  await page.waitForFunction(() => Boolean(window.__DOOMSDAY_PREVIEW__?.loadedModel?.includes('high')), null, { timeout: 20000 });
  console.log('[VERIFY] High GLB loaded!');
  await page.waitForTimeout(500);

  const highTelemetry = await page.evaluate(() => ({
    ...window.__DOOMSDAY_PREVIEW__,
    camBefore: window.__DOOMSDAY_PREVIEW__.getCameraPos(),
  }));

  console.log('[VERIFY] Capturing High desktop screenshot...');
  await page.screenshot({ path: path.join(RENDERS_DIR, 'preview-high-desktop.png'), timeout: 10000 });

  console.log('[VERIFY] Testing OrbitControls drag & zoom...');
  await page.mouse.move(480, 420);
  await page.mouse.down();
  await page.mouse.move(650, 390, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const camAfterDrag = await page.evaluate(() => window.__DOOMSDAY_PREVIEW__.getCameraPos());

  await page.click('#zoomInBtn');
  await page.waitForTimeout(200);
  await page.click('#zoomOutBtn');
  await page.waitForTimeout(200);
  await page.click('[data-cam="front"]');
  await page.waitForTimeout(350);
  await page.click('[data-cam="perspective"]');
  await page.waitForTimeout(350);

  console.log('[VERIFY] Cycling animations...');
  for (const clip of ['Walk', 'Arms_Crossed', 'Hand_Gesture', 'Inspect_Technology', 'Throne_Sit', 'Stand_Up', 'Presentation', 'Final_Pose']) {
    await page.click(`.clip-btn[data-clip="${clip}"]`);
    await page.waitForTimeout(450);
  }
  const lastClip = await page.evaluate(() => window.__DOOMSDAY_PREVIEW__.getActiveClip());

  await page.click('#playPauseBtn');
  await page.waitForTimeout(150);
  const pausedLabel = await page.textContent('#playPauseBtn');
  await page.click('#playPauseBtn');
  await page.waitForTimeout(150);

  console.log('[VERIFY] Switching to Mobile variant...');
  await page.click('#btnMob');
  await page.waitForFunction(() => Boolean(window.__DOOMSDAY_PREVIEW__?.loadedModel?.includes('mobile')), null, { timeout: 20000 });
  await page.click('.clip-btn[data-clip="Walk"]');
  await page.waitForTimeout(550);
  const mobileTelemetry = await page.evaluate(() => window.__DOOMSDAY_PREVIEW__);
  await page.screenshot({ path: path.join(RENDERS_DIR, 'preview-mobile-variant.png'), timeout: 10000 });

  console.log('[VERIFY] Finalizing WebM video recording...');
  const video = page.video();
  await page.close();
  await ctx.close();
  if (video) {
    await video.saveAs(path.join(RENDERS_DIR, 'character-preview-demo.webm'));
    console.log('[VERIFY] Saved character-preview-demo.webm!');
  }
  fs.rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
  await browser.close();

  const report = {
    previewUrl: PREVIEW_URL,
    orbitChangedCamera:
      Math.hypot(
        camAfterDrag[0] - highTelemetry.camBefore[0],
        camAfterDrag[1] - highTelemetry.camBefore[1],
        camAfterDrag[2] - highTelemetry.camBefore[2]
      ) > 0.15,
    pausedButtonLabel: pausedLabel,
    lastClipPlayed: lastClip,
    high: {
      sizeBytes: highTelemetry.sizeBytes,
      loadMs: highTelemetry.loadMs,
      stats: highTelemetry.stats,
      clipCount: highTelemetry.clipNames.length,
      clipNames: highTelemetry.clipNames,
      clipDurations: highTelemetry.clipDurations,
    },
    mobile: {
      sizeBytes: mobileTelemetry.sizeBytes,
      loadMs: mobileTelemetry.loadMs,
      stats: mobileTelemetry.stats,
      clipCount: mobileTelemetry.clipNames.length,
    },
    consoleErrors,
    pageErrors,
  };

  fs.writeFileSync(path.join(DOCS_DIR, 'PREVIEW_VERIFICATION.json'), JSON.stringify(report, null, 2));
  console.log('PREVIEW_VERIFY=' + JSON.stringify(report, null, 2));

  if (consoleErrors.length > 0 || pageErrors.length > 0 || !report.orbitChangedCamera || report.high.clipCount !== 12) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
