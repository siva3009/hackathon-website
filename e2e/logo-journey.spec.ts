import { expect, test } from '@playwright/test';

interface Telemetry {
  progress: number;
  dissolve: number;
  aboutProgress: number;
  travelScrollPx: number;
  x: number;
  rotY: number;
  screenX: number;
  screenY: number;
}

async function readJourneyTelemetry(page: import('@playwright/test').Page): Promise<Telemetry> {
  return page.evaluate(() => {
    const ds = (document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement)
      ?.dataset;
    return {
      progress: Number(ds?.['journeyProgress'] ?? NaN),
      dissolve: Number(ds?.['logoDissolve'] ?? NaN),
      aboutProgress: Number(ds?.['aboutProgress'] ?? NaN),
      travelScrollPx: Number(ds?.['travelScrollPx'] ?? NaN),
      x: Number(ds?.['logoX'] ?? NaN),
      rotY: Number(ds?.['logoRotY'] ?? NaN),
      screenX: Number(ds?.['logoScreenX'] ?? NaN),
      screenY: Number(ds?.['logoScreenY'] ?? NaN),
    };
  });
}

test.describe("Prince iSolve Hack'27 — Scroll-Driven Logo Disintegration", () => {
  test('swings the 3D medallion right -> left -> right to Problem Domains while it dissolves & reassembles it on the way back, plus video demo', async ({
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

    // Share of non-transparent pixels in the square around the logo, read from the canvas itself
    const logoCoverage = () =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            requestAnimationFrame(() => {
              const host = document.querySelector<HTMLElement>('[data-testid="logo-journey-canvas-host"]')!;
              const canvas = host.querySelector('canvas')!;
              // Resizing forces a synchronous render, so the drawing buffer is still readable
              window.dispatchEvent(new Event('resize'));
              const probe = document.createElement('canvas');
              probe.width = probe.height = 120;
              const ctx = probe.getContext('2d')!;
              const k = canvas.width / canvas.clientWidth;
              const size = Number(host.dataset['logoDiameterPx']) * 0.8;
              const left = Number(host.dataset['logoScreenX']) - size / 2;
              const top = Number(host.dataset['logoScreenY']) - size / 2;
              ctx.drawImage(canvas, left * k, top * k, size * k, size * k, 0, 0, 120, 120);
              const px = ctx.getImageData(0, 0, 120, 120).data;
              let filled = 0;
              for (let i = 3; i < px.length; i += 4) if (px[i] > 40) filled++;
              resolve(filled / (px.length / 4));
            });
          })
      );

    // At rest: solid, front-facing centerpiece on the right of the Hero
    await expect(page.locator('[data-testid="logo-journey-canvas-host"] canvas')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(1);
    const rest = await readJourneyTelemetry(page);
    expect(rest.progress).toBeLessThan(0.05);
    expect(rest.x).toBeGreaterThan(1.0);
    expect(Math.abs(rest.rotY)).toBeLessThan(0.28);
    expect(await logoCoverage()).toBeGreaterThan(0.98);
    await page.screenshot({ path: 'screenshots/logo-journey-hero.png', fullPage: false });

    const scrollSpan = rest.travelScrollPx;
    expect(scrollSpan).toBeGreaterThanOrEqual(600);

    const scrollToShare = async (share: number) => {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * share));
      await page.waitForTimeout(700);
    };

    // First bend: on the left at About, hardly dissolved, and clear of the About text
    await scrollToShare(rest.aboutProgress * 0.5);
    await scrollToShare(rest.aboutProgress);
    const atAbout = await readJourneyTelemetry(page);
    expect(atAbout.screenX).toBeLessThan(rest.screenX - 400);
    expect(atAbout.dissolve).toBeGreaterThan(0.1);
    expect(atAbout.dissolve).toBeLessThan(0.3);
    expect(await logoCoverage()).toBeGreaterThan(0.6);
    await page.screenshot({ path: 'screenshots/logo-journey-about.png', fullPage: false });

    // Second bend: back towards the right, visibly thinner
    await scrollToShare(rest.aboutProgress + (1 - rest.aboutProgress) * 0.6);
    const second = await readJourneyTelemetry(page);
    expect(second.screenX).toBeGreaterThan(atAbout.screenX + 250);
    expect(second.dissolve).toBeGreaterThan(0.4);
    const secondCoverage = await logoCoverage();
    expect(secondCoverage).toBeGreaterThan(0.02);
    expect(secondCoverage).toBeLessThan(0.8);
    await page.screenshot({ path: 'screenshots/logo-journey-dissolve.png', fullPage: false });

    // Fully gone when Problem Domains settles
    await page.evaluate((y) => window.scrollTo(0, y), scrollSpan + 20);
    await page.waitForTimeout(700);
    expect((await readJourneyTelemetry(page)).progress).toBeGreaterThanOrEqual(0.99);
    expect(await logoCoverage()).toBeLessThan(0.01);

    // The navigation stays clickable
    const navHomeBox = await page.locator('.nav-link').first().boundingBox();
    expect(navHomeBox).not.toBeNull();
    const navHitTest = await page.evaluate(
      ({ x, y }) => document.elementFromPoint(x, y)?.closest('header.site-header') != null,
      { x: navHomeBox!.x + navHomeBox!.width / 2, y: navHomeBox!.y + navHomeBox!.height / 2 }
    );
    expect(navHitTest).toBe(true);

    // Reverse scroll back up to Hero
    for (const frac of [0.8, 0.5, 0.25, 0]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(scrollSpan * frac));
      await page.waitForTimeout(180);
    }
    await page.waitForTimeout(600);
    const reversedHome = await readJourneyTelemetry(page);
    expect(reversedHome.progress).toBeLessThan(0.04);
    expect(reversedHome.x).toBeGreaterThan(1.0);
    expect(Math.abs(reversedHome.rotY)).toBeLessThan(0.28);
    expect(await logoCoverage()).toBeGreaterThan(0.98);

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
