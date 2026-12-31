import { expect, test } from '@playwright/test';

interface Telemetry {
  progress: number;
  aboutTargetProgress: number;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  scale: number;
  opacity: number;
  screenX: number;
  screenY: number;
}

async function readJourneyTelemetry(page: import('@playwright/test').Page): Promise<Telemetry> {
  return page.evaluate(() => {
    const ds = (document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement)
      ?.dataset;
    return {
      progress: Number(ds?.['journeyProgress'] ?? NaN),
      aboutTargetProgress: Number(ds?.['aboutTargetProgress'] ?? NaN),
      x: Number(ds?.['logoX'] ?? NaN),
      y: Number(ds?.['logoY'] ?? NaN),
      z: Number(ds?.['logoZ'] ?? NaN),
      rotX: Number(ds?.['logoRotX'] ?? NaN),
      rotY: Number(ds?.['logoRotY'] ?? NaN),
      scale: Number(ds?.['logoScale'] ?? NaN),
      opacity: Number(ds?.['logoOpacity'] ?? NaN),
      screenX: Number(ds?.['logoScreenX'] ?? NaN),
      screenY: Number(ds?.['logoScreenY'] ?? NaN),
    };
  });
}

test.describe("Prince iSolve Hack'27 — Scroll-Driven 3D Logo Choreography", () => {
  test('drives persistent 3D metallic medallion through Hero -> Exit -> About -> Domains & reverses accurately, plus video demo', async ({
    browser,
  }) => {
    test.setTimeout(150_000);
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: 'screenshots/video-tmp/', size: { width: 1280, height: 720 } },
    });
    const page = await context.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => pageErrors.push(e.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(850);

    // Compute exact ScrollTrigger span from live Domains section top
    const scrollSpan = await page.evaluate(() => {
      const domTop = document.querySelector('#domains')!.getBoundingClientRect().top + window.scrollY;
      return Math.max(580, Math.round(domTop - window.innerHeight * 0.14));
    });

    // STAGE 01: Hero front-facing right-side centerpiece
    await expect(page.locator('[data-testid="logo-journey-canvas-host"] canvas')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
    const stage1 = await readJourneyTelemetry(page);
    expect(stage1.progress).toBeLessThan(0.05);
    expect(stage1.x).toBeGreaterThan(1.0);
    expect(Math.abs(stage1.rotY)).toBeLessThan(0.28);
    expect(stage1.opacity).toBeCloseTo(1, 1);
    await page.screenshot({ path: 'screenshots/logo-journey-hero.png', fullPage: false });

    const pAbout = Number.isFinite(stage1.aboutTargetProgress) ? stage1.aboutTargetProgress : 0.52;

    // Smooth incremental scroll through Hero Exit (Stage 02a)
    for (const frac of [pAbout * 0.14, pAbout * 0.28, pAbout * 0.38]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(160);
    }
    await page.waitForTimeout(320);

    const stage2 = await readJourneyTelemetry(page);
    expect(stage2.progress).toBeGreaterThan(0.12);
    expect(stage2.progress).toBeLessThan(pAbout - 0.12);
    expect(stage2.x).toBeLessThan(stage1.x - 0.45);
    expect(stage2.rotY).toBeGreaterThan(0.45);
    expect(stage2.rotX).toBeGreaterThan(0.12);
    await page.screenshot({ path: 'screenshots/logo-journey-hero-exit.png', fullPage: false });

    // Stage 02b center sweep gliding cleanly left
    for (const frac of [pAbout * 0.56, pAbout * 0.72]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(160);
    }
    await page.waitForTimeout(320);
    const stageCenter = await readJourneyTelemetry(page);
    expect(stageCenter.x).toBeLessThan(0.2);
    await page.screenshot({ path: 'screenshots/logo-journey-center-transition.png', fullPage: false });

    // Continue smooth scroll to settled About Section Left Stage (Stage 03)
    for (const frac of [pAbout * 0.88, pAbout]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(380);

    const stage3 = await readJourneyTelemetry(page);
    expect(Math.abs(stage3.progress - pAbout)).toBeLessThan(0.03);
    expect(stage3.x).toBeLessThan(-1.0);
    expect(stage3.rotY).toBeGreaterThan(0.22);
    await expect(page.locator('#about img')).toHaveCount(0);

    const aboutAnchorBox = await page.locator('[data-logo-anchor="about"]').boundingBox();
    expect(aboutAnchorBox).not.toBeNull();
    const anchorCenterX = aboutAnchorBox!.x + aboutAnchorBox!.width / 2;
    const anchorCenterY = aboutAnchorBox!.y + aboutAnchorBox!.height / 2;
    const alignmentErrorPx = Math.hypot(
      stage3.screenX - anchorCenterX,
      stage3.screenY - anchorCenterY
    );
    expect(alignmentErrorPx).toBeLessThanOrEqual(5);
    await page.screenshot({ path: 'screenshots/logo-journey-about.png', fullPage: false });

    // Verify unobstructed navigation
    const navHomeBox = await page.locator('.nav-link').first().boundingBox();
    expect(navHomeBox).not.toBeNull();
    const navHitTest = await page.evaluate(
      ({ x, y }) => {
        const el = document.elementFromPoint(x, y);
        return el?.closest('header.site-header') !== null;
      },
      { x: navHomeBox!.x + navHomeBox!.width / 2, y: navHomeBox!.y + navHomeBox!.height / 2 }
    );
    expect(navHitTest).toBe(true);

    // Continue smooth diagonal sweep towards Domains Handover (Stage 04-05)
    for (const frac of [Math.min(0.75, pAbout + 0.14), 0.84, 0.91]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(340);

    const stage4 = await readJourneyTelemetry(page);
    expect(stage4.progress).toBeGreaterThan(0.84);
    expect(stage4.x).toBeGreaterThan(stage3.x + 1.5);
    expect(stage4.scale).toBeLessThan(stage1.scale);
    expect(Math.abs(stage4.rotY)).toBeLessThan(0.32);
    await page.screenshot({ path: 'screenshots/logo-journey-domain-transition.png', fullPage: false });

    // Finish handover past Domains top & verify canvas fades out cleanly
    await page.evaluate((y) => window.scrollTo(0, y), scrollSpan + 120);
    await page.waitForTimeout(340);
    const stage5End = await readJourneyTelemetry(page);
    expect(stage5End.progress).toBeGreaterThanOrEqual(0.99);
    expect(stage5End.opacity).toBeLessThanOrEqual(0.05);
    expect(await page.locator('canvas').count()).toBeLessThanOrEqual(3);

    // Reverse scroll back up to Hero
    for (const frac of [0.8, pAbout, pAbout * 0.56, pAbout * 0.25, 0]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(340);
    const reversedHome = await readJourneyTelemetry(page);
    expect(reversedHome.progress).toBeLessThan(0.04);
    expect(reversedHome.x).toBeGreaterThan(1.0);
    expect(Math.abs(reversedHome.rotY)).toBeLessThan(0.28);
    expect(reversedHome.opacity).toBeCloseTo(1, 1);

    const video = page.video();
    await context.close();
    if (video) {
      await video.saveAs('screenshots/logo-journey-scroll-demo.webm');
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('adapts cleanly on mobile (390x844) with centered emblem and captures mobile screenshot', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(950);

    const t0 = await readJourneyTelemetry(page);
    expect(Math.abs(t0.x)).toBeLessThan(0.4);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/logo-journey-mobile.png', fullPage: false });
  });

  test('renders static official circular logo cleanly in reduced-motion and non-WebGL fallbacks', async ({
    browser,
  }) => {
    const rmContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    });
    const rmPage = await rmContext.newPage();
    await rmPage.goto('/', { waitUntil: 'networkidle' });
    await expect(rmPage.locator('[data-testid="logo-journey-canvas-host"] canvas')).toHaveCount(0);
    await expect(rmPage.locator('[data-testid="hero-fallback-core"] .hero-official-logo')).toBeVisible();
    await expect(rmPage.locator('#about [data-testid="about-logo-anchor"]')).toHaveCount(0);
    await rmContext.close();

    const noGlContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const noGlPage = await noGlContext.newPage();
    await noGlPage.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
          return null;
        }
        return orig.apply(this, [type, ...(args as [])] as never);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await noGlPage.goto('/', { waitUntil: 'networkidle' });
    await expect(noGlPage.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await noGlPage.waitForTimeout(500);

    await expect(noGlPage.locator('[data-testid="logo-journey-canvas-host"] canvas')).toHaveCount(0);
    const imgVisible = noGlPage.locator('[data-testid="hero-fallback-core"] .hero-official-logo');
    await expect(imgVisible).toBeVisible();
    const imgLoaded = await imgVisible.evaluate(
      (el) => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0
    );
    expect(imgLoaded).toBe(true);
    await noGlPage.screenshot({ path: 'screenshots/logo-journey-fallback.png', fullPage: false });
    await noGlContext.close();
  });
});
