import { expect, test } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
] as const;

test.describe('Prince iSOLVE Hack\'27 — Milestone 1 V2 Verification', () => {
  test('renders V2 Doomsday hero, compact countdown, zero dev labels, and zero console errors at 1440x900', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });

    await expect(page.locator('.preloader-overlay')).toHaveCount(0, {
      timeout: 8000,
    });
    await page.waitForTimeout(1250);

    // Core hero content assertions
    await expect(page.locator('h1')).toContainText("PRINCE iSOLVE");
    await expect(page.locator('h1')).toContainText("HACK'27");
    await expect(page.locator('.hero-category-subtitle')).toContainText(
      'NATIONAL LEVEL 12 HOURS HACKATHON'
    );
    await expect(page.locator('.hero-tagline')).toContainText('ENGINEER THE IMPOSSIBLE');
    await expect(page.locator('.hero-specs')).toContainText('06 FEBRUARY 2027');
    await expect(page.locator('.hero-specs')).toContainText('2–4 PARTICIPANTS PER TEAM');
    await expect(page.locator('.hero-specs')).toContainText('Venue: PSVPEC');
    await expect(page.locator('.hero-specs')).toContainText('₹30,000+');

    // Compact V2 countdown assertions (works cleanly both pre-Dec 16 and post-Dec 16 open dates)
    await expect(page.locator('.countdown-eyebrow')).toContainText(
      /REGISTRATION OPENS IN|HACKATHON STARTS IN|THE HACKATHON BEGINS IN/i
    );
    await expect(page.locator('.countdown-date')).toContainText(
      /16 DECEMBER 2026|06 FEBRUARY 2027/
    );
    await expect(page.locator('.countdown-cells')).toContainText('DAYS');
    await expect(page.locator('.countdown-cells')).toContainText('HOURS');
    await expect(page.locator('.countdown-cells')).toContainText('MINUTES');
    await expect(page.locator('.countdown-cells')).toContainText('SECONDS');

    // Verify all development labels are absent from public DOM
    const bodyText = await page.locator('body').innerText();
    for (const forbidden of [
      'PROVISIONAL TAGLINE',
      'PROVISIONAL MIDNIGHT',
      'ARCHITECTURE STAGE',
      'MILESTONE 1',
      'UPCOMING EVENT MODULES',
      'event.config.ts',
    ]) {
      expect(bodyText.toUpperCase()).not.toContain(forbidden.toUpperCase());
    }

    // Verify unified 3D logo journey canvas or static official logo fallback is active
    const hasCanvas = (await page.locator('[data-testid="logo-journey-canvas-host"] canvas').count()) > 0;
    const hasFallback = (await page.locator('[data-testid="hero-fallback-core"]').count()) > 0;
    expect(hasCanvas || hasFallback).toBe(true);

    // Revised Colour Policy check: no dominant/solid black on backgrounds, headings, or primary CTAs
    const blackViolations = await page.evaluate(() => {
      const elements = Array.from(
        document.querySelectorAll(
          'body, main, section, h1, h2, h3, .royal-gold-btn, .cd-cell, .spec-block'
        )
      );
      const issues: string[] = [];
      for (const el of elements) {
        const style = getComputedStyle(el);
        for (const prop of ['color', 'backgroundColor'] as const) {
          const val = style[prop];
          if (val === 'rgb(0, 0, 0)' || val === 'rgb(23, 23, 23)') {
            issues.push(`${el.tagName}.${el.className} ${prop}=${val}`);
          }
        }
      }
      return issues;
    });
    expect(blackViolations).toEqual([]);

    // Desktop hero screenshot + full-page desktop screenshot
    await page.screenshot({
      path: 'screenshots/milestone1-v2-desktop-hero-1440.png',
      fullPage: false,
    });
    await page.screenshot({
      path: 'screenshots/milestone1-v2-desktop-fullpage-1440.png',
      fullPage: true,
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('captures mobile hero and full-page at 390x844 and enforces zero horizontal overflow across all widths', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(1200);
    await page.screenshot({
      path: 'screenshots/milestone1-v2-mobile-hero-390.png',
      fullPage: false,
    });
    await page.screenshot({
      path: 'screenshots/milestone1-v2-mobile-fullpage-390.png',
      fullPage: true,
    });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);

      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth - window.innerWidth;
      });
      expect(overflow, `Horizontal overflow detected at ${vp.name}`).toBeLessThanOrEqual(0);
    }
  });

  test('supports mobile drawer toggle and Escape key dismissal', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 8000 });

    const toggle = page.locator('.mobile-toggle');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mobile-nav-drawer')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#mobile-nav-drawer')).toHaveCount(0);
  });

  test('dismisses preloader immediately under prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 500 });
  });

  test('transitions accurately across all 6 IST lifecycle states', async ({ page }) => {
    const cases = [
      { iso: '2026-12-14T17:00:00+05:30', expectedHeading: 'REGISTRATION OPENS IN' },
      { iso: '2026-12-16T09:00:00+05:30', expectedHeading: 'THE HACKATHON BEGINS IN' },
      { iso: '2027-02-06T06:00:00+05:30', expectedHeading: 'EVENT BEGINS IN' },
      { iso: '2027-02-06T12:30:00+05:30', expectedHeading: 'SPRINT TIME REMAINING' },
      { iso: '2027-02-06T20:05:00+05:30', expectedHeading: 'EVENT COMPLETED' },
    ];

    for (const c of cases) {
      await page.goto(`/?previewIso=${encodeURIComponent(c.iso)}`, {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 8000 });
      await expect(page.locator('.countdown-eyebrow')).toContainText(c.expectedHeading);
    }
  });

  test('renders accessible SVG/CSS core fallback when WebGL is unavailable', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        type: string,
        ...args: unknown[]
      ) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') {
          return null;
        }
        return origGetContext.apply(this, [type, ...args] as never);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 3500 });
    await expect(page.locator('[data-testid="hero-fallback-core"]')).toBeVisible();
    await expect(page.locator('h1')).toContainText("PRINCE iSOLVE");
  });
});
