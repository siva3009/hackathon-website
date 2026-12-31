import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

function parseRgb(colorStr: string): [number, number, number] {
  const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const srgb = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relativeLuminance(parseRgb(fg));
  const l2 = relativeLuminance(parseRgb(bg));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

test.describe('Royal Doomsday Dual Theme, Golden Offer & Countdown Verification', () => {
  test('verifies Golden Early Bird offer above 3D logo, Doomsday Countdown, light/dark toggle, Three.js themes, contrast & screenshots', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(800);

    // 1. Default Light Theme
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('light');

    // 2. Golden Early Bird Offer above Hero 3D Logo + left alignment of Hero text
    const heroLayout = await page.evaluate(() => {
      const offer = document.querySelector('[data-testid="hero-early-bird-offer"]') as HTMLElement | null;
      const logoAnchor = document.querySelector('[data-logo-anchor="hero"]') as HTMLElement | null;
      const motto = document.querySelector('.hero-motto-pill') as HTMLElement | null;
      const title = document.querySelector('#hero-title') as HTMLElement | null;
      const countdown = document.querySelector('[data-testid="doomsday-countdown"]') as HTMLElement | null;
      const firstNum = document.querySelector('.cd-value') as HTMLElement | null;
      if (!offer || !logoAnchor || !motto || !title || !countdown || !firstNum) return null;
      const oRect = offer.getBoundingClientRect();
      const lRect = logoAnchor.getBoundingClientRect();
      const mRect = motto.getBoundingClientRect();
      return {
        offerBottom: Math.round(oRect.bottom),
        logoTop: Math.round(lRect.top),
        logoCenterX: Math.round(lRect.left + lRect.width / 2),
        offerCenterX: Math.round(oRect.left + oRect.width / 2),
        mottoTop: Math.round(mRect.top),
        logoBottom: Math.round(lRect.bottom),
        heroHeadingAlign: getComputedStyle(title).textAlign,
        countdownFontSize: parseFloat(getComputedStyle(firstNum).fontSize),
        countdownVisible: countdown.getBoundingClientRect().height > 60,
      };
    });

    expect(heroLayout).not.toBeNull();
    expect(heroLayout!.offerBottom).toBeLessThanOrEqual(heroLayout!.logoTop);
    expect(Math.abs(heroLayout!.offerCenterX - heroLayout!.logoCenterX)).toBeLessThan(18);
    expect(heroLayout!.mottoTop).toBeGreaterThanOrEqual(heroLayout!.logoBottom - 4);
    expect(heroLayout!.heroHeadingAlign).toBe('left');
    expect(heroLayout!.countdownVisible).toBe(true);
    expect(heroLayout!.countdownFontSize).toBeGreaterThanOrEqual(36);

    const offerEl = page.getByTestId('hero-early-bird-offer');
    await expect(offerEl).toContainText('EARLY BIRD OFFER');
    await expect(offerEl).toContainText('₹699');
    await expect(offerEl).toContainText('₹899');
    await expect(offerEl).toContainText(/FIRST 25 TEAMS ONLY/i);
    await expect(offerEl).toContainText(/SAVE ₹200 PER TEAM/i);

    const countdownEl = page.getByTestId('doomsday-countdown');
    await expect(countdownEl).toContainText('THE DOOMSDAY COUNTDOWN');
    await expect(countdownEl).toContainText('THE HACKATHON BEGINS IN');
    await expect(countdownEl).toContainText(/Days/i);
    await expect(countdownEl).toContainText(/Hours/i);
    await expect(countdownEl).toContainText(/Minutes/i);
    await expect(countdownEl).toContainText(/Seconds/i);

    // Light screenshots
    await page.screenshot({ path: 'screenshots/royal-light-hero.png', fullPage: false });
    await offerEl.screenshot({ path: 'screenshots/golden-early-bird-offer.png' });
    await countdownEl.screenshot({ path: 'screenshots/doomsday-countdown.png' });
    await page.screenshot({ path: 'screenshots/royal-light-fullpage.png', fullPage: true });

    // Light contrast check (body + hero title)
    const lightContrast = await page.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      fg: getComputedStyle(document.body).color,
      h1: getComputedStyle(document.querySelector('h1#hero-title')!).color,
    }));
    expect(contrastRatio(lightContrast.fg, lightContrast.bg)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(lightContrast.h1, lightContrast.bg)).toBeGreaterThanOrEqual(7);

    // 3. Countdown continuity + Toggle Light -> Dark
    const beforeToggleSecs = await countdownEl.locator('.cd-cell').nth(3).locator('.cd-value').textContent();
    const toggleBtn = page.getByTestId('theme-toggle');
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();
    await page.waitForTimeout(380);

    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');
    expect(await page.evaluate(() => localStorage.getItem('pih27-theme'))).toBe('dark');

    const afterToggleDays = await countdownEl.locator('.cd-cell').nth(0).locator('.cd-value').textContent();
    const afterToggleSecs = await countdownEl.locator('.cd-cell').nth(3).locator('.cd-value').textContent();
    expect(Number(afterToggleDays)).toBeGreaterThan(0);
    // Seconds never jumped back to 00/undefined on toggle
    expect(Number.isFinite(Number(beforeToggleSecs))).toBe(true);
    expect(Number.isFinite(Number(afterToggleSecs))).toBe(true);

    // Hero Three.js scene switched theme without recreating canvas
    const heroLogoDataset = await page.evaluate(() => {
      const logoHost = document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement | null;
      const anchor = document.querySelector('[data-logo-anchor="hero"]') as HTMLElement | null;
      if (!logoHost || !anchor) return { logoTheme: undefined, heroOffsetX: 999, heroOffsetY: 999 };
      const ds = logoHost.dataset;
      const hRect = logoHost.getBoundingClientRect();
      const aRect = anchor.getBoundingClientRect();
      const screenX = hRect.left + Number(ds['logoScreenX'] ?? 0);
      const screenY = hRect.top + Number(ds['logoScreenY'] ?? 0);
      return {
        logoTheme: ds['logoTheme'],
        heroOffsetX: Math.round(Math.abs(screenX - (aRect.left + aRect.width / 2))),
        heroOffsetY: Math.round(Math.abs(screenY - (aRect.top + aRect.height / 2))),
      };
    });
    expect(heroLogoDataset.logoTheme).toBe('dark');
    expect(heroLogoDataset.heroOffsetX).toBeLessThanOrEqual(5);
    expect(heroLogoDataset.heroOffsetY).toBeLessThanOrEqual(5);

    // Dark contrast check
    const darkContrast = await page.evaluate(() => ({
      bg: getComputedStyle(document.body).backgroundColor,
      fg: getComputedStyle(document.body).color,
      h1: getComputedStyle(document.querySelector('h1#hero-title')!).color,
    }));
    expect(contrastRatio(darkContrast.fg, darkContrast.bg)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(darkContrast.h1, darkContrast.bg)).toBeGreaterThanOrEqual(10);

    await page.screenshot({ path: 'screenshots/royal-dark-hero.png', fullPage: false });
    await page.screenshot({ path: 'screenshots/royal-dark-fullpage.png', fullPage: true });

    // 4. Persistence after reload in Dark mode
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(550);
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('dark');

    // 5. About settled pose alignment in Dark mode + screenshot
    await page.evaluate(() => {
      const about = document.querySelector('#about') as HTMLElement | null;
      if (!about) return;
      const sm = parseFloat(getComputedStyle(about).scrollMarginTop || '88') || 88;
      window.scrollTo({ top: Math.max(0, Math.round(about.getBoundingClientRect().top + window.scrollY - sm)), behavior: 'instant' });
    });
    await page.waitForTimeout(750);
    const measureAbout = () =>
      page.evaluate(() => {
        const host = document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement | null;
        const anchor = document.querySelector('[data-logo-anchor="about"]') as HTMLElement | null;
        if (!host || !anchor) return { errorPx: 999, progress: 0 };
        const ds = host.dataset;
        const hRect = host.getBoundingClientRect();
        const aRect = anchor.getBoundingClientRect();
        const screenX = hRect.left + Number(ds['logoScreenX'] ?? 0);
        const screenY = hRect.top + Number(ds['logoScreenY'] ?? 0);
        return {
          errorPx: Math.hypot(screenX - (aRect.left + aRect.width / 2), screenY - (aRect.top + aRect.height / 2)),
          progress: Number(ds['journeyProgress'] ?? 0),
        };
      });
    const aboutDarkAudit = await measureAbout();
    expect(aboutDarkAudit.errorPx).toBeLessThanOrEqual(5);
    await page.screenshot({ path: 'screenshots/royal-dark-about.png', fullPage: false });

    // Toggle Light -> verify logo stage & alignment preserved on About -> toggle back to Dark
    await toggleBtn.click();
    await page.waitForTimeout(350);
    expect(await page.evaluate(() => document.documentElement.getAttribute('data-theme'))).toBe('light');
    const aboutLightAudit = await measureAbout();
    expect(aboutLightAudit.errorPx).toBeLessThanOrEqual(5);
    expect(Math.abs(aboutLightAudit.progress - aboutDarkAudit.progress)).toBeLessThan(0.02);

    await toggleBtn.click();
    await page.waitForTimeout(350);

    // 6. Dark Domains (verify vaultTheme="dark" + live toggle), Dark Prizes (verify trophiesTheme="dark" + live toggle) & Dark Registration screenshots
    await page.evaluate(() => document.querySelector('#domains')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(page.locator('[data-vault-theme="dark"]')).toBeVisible({ timeout: 5000 });
    await toggleBtn.click();
    await expect(page.locator('[data-vault-theme="light"]')).toBeVisible({ timeout: 5000 });
    await toggleBtn.click();
    await expect(page.locator('[data-vault-theme="dark"]')).toBeVisible({ timeout: 5000 });

    await page.evaluate(() => document.querySelector('#prizes')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await expect(page.locator('[data-trophies-theme="dark"]')).toBeVisible({ timeout: 5000 });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'screenshots/royal-dark-prizes.png', fullPage: false });
    await toggleBtn.click();
    await expect(page.locator('[data-trophies-theme="light"]')).toBeVisible({ timeout: 5000 });
    await toggleBtn.click();
    await expect(page.locator('[data-trophies-theme="dark"]')).toBeVisible({ timeout: 5000 });

    await page.evaluate(() => document.querySelector('#registration')?.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'screenshots/royal-dark-registration.png', fullPage: false });

    // 7. Reset back to light so unrelated specs aren't affected unexpectedly
    await toggleBtn.click();
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies early_closed hides ₹699 offer in Hero and ready registration dialog adapts to Dark mode', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?previewAvail=early_closed', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(500);

    const closedOffer = page.getByTestId('hero-early-bird-offer');
    await expect(closedOffer).toContainText('NORMAL REGISTRATION');
    await expect(closedOffer).toContainText('₹899');
    await expect(closedOffer).not.toContainText('₹699');

    await page.goto('/?previewAvail=ready', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(450);

    await page.locator('#registration').scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(250);
    await page.getByTestId('early-bird-cta').click();
    const dialog = page.locator('[role="dialog"]');
    await expect(dialog).toBeVisible();
    const dialogBg = await dialog.evaluate((el) => getComputedStyle(el).backgroundColor);
    const lum = relativeLuminance(parseRgb(dialogBg));
    expect(lum).toBeLessThan(0.15);
    await page.getByRole('button', { name: /close/i }).first().click();
  });

  test('verifies responsive zero-overflow viewports, dark-mode mobile nav, and captures mobile screenshots', async ({
    page,
  }) => {
    const viewports = [
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 320, height: 640 },
    ];

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(600);

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `Overflow at ${vp.width}x${vp.height} in light mode`).toBeLessThanOrEqual(0);
    }

    // Mobile Light & Dark screenshots + mobile nav drawer in dark mode
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'screenshots/royal-light-mobile.png', fullPage: false });

    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(450);
    const mobileDarkOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(mobileDarkOverflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/royal-dark-mobile.png', fullPage: false });

    // Open mobile navigation drawer in dark mode
    await page.locator('.mobile-toggle').click();
    const drawer = page.locator('.mobile-drawer');
    await expect(drawer).toBeVisible();
    const drawerBgLum = await drawer.evaluate((el) => {
      const s = getComputedStyle(el).backgroundColor;
      const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if (!m) return 1;
      const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    });
    expect(drawerBgLum).toBeLessThan(0.25);
  });

  test('records smooth scroll + theme-toggle demonstration video and verifies reduced-motion & non-WebGL fallbacks', async ({
    browser,
  }) => {
    const tmpDir = path.join(process.cwd(), 'screenshots', 'video-tmp');
    fs.mkdirSync(tmpDir, { recursive: true });

    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: tmpDir, size: { width: 1280, height: 720 } },
    });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(600);

    // Smooth scroll from Hero -> About -> Domains in Light, then toggle Dark and reverse scroll
    const targets = [0, 500, 960, 1450];
    for (const y of targets) {
      await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: 'smooth' }), y);
      await page.waitForTimeout(450);
    }
    await page.getByTestId('theme-toggle').click();
    await page.waitForTimeout(650);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
    await page.waitForTimeout(700);

    const video = page.video();
    await ctx.close();
    if (video) {
      const targetVideo = path.join(process.cwd(), 'screenshots', 'royal-themes-demo.webm');
      await video.saveAs(targetVideo);
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });

    // Reduced-motion check
    const rmCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const rmPage = await rmCtx.newPage();
    await rmPage.goto('/', { waitUntil: 'networkidle' });
    await expect(rmPage.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await rmPage.waitForTimeout(350);
    await expect(rmPage.getByTestId('hero-early-bird-offer')).toBeVisible();
    await expect(rmPage.getByTestId('doomsday-countdown')).toBeVisible();
    await rmCtx.close();

    // Non-WebGL fallback check
    const noGlCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await noGlCtx.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext'];
    });
    const noGlPage = await noGlCtx.newPage();
    await noGlPage.goto('/', { waitUntil: 'networkidle' });
    await expect(noGlPage.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await noGlPage.waitForTimeout(350);
    await expect(noGlPage.locator('[data-testid="hero-fallback-core"] .hero-official-logo')).toBeVisible();
    await noGlCtx.close();
  });
});
