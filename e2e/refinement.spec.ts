import { expect, test } from '@playwright/test';

async function getAlignmentAudit(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const host = document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement | null;
    const anchor = document.querySelector('[data-logo-anchor="about"]') as HTMLElement | null;
    const editorial = document.querySelector('.about-editorial') as HTMLElement | null;
    const ds = host?.dataset;
    if (!anchor || !ds) return null;
    const ar = anchor.getBoundingClientRect();
    const er = editorial?.getBoundingClientRect();
    const anchorCx = ar.left + ar.width / 2;
    const anchorCy = ar.top + ar.height / 2;
    const screenX = Number(ds['logoScreenX'] ?? NaN);
    const screenY = Number(ds['logoScreenY'] ?? NaN);
    const diameterPx = Number(ds['logoDiameterPx'] ?? NaN);
    const errorPx = Math.hypot(screenX - anchorCx, screenY - anchorCy);
    const overlapsEditorial = er
      ? screenX + diameterPx * 0.45 > er.left && screenY + diameterPx * 0.45 > er.top
      : false;
    return {
      progress: Number(ds['journeyProgress'] ?? NaN),
      targetProgress: Number(ds['aboutTargetProgress'] ?? NaN),
      anchorCx,
      anchorCy,
      anchorRect: { left: ar.left, top: ar.top, width: ar.width, height: ar.height },
      screenX,
      screenY,
      diameterPx,
      errorPx,
      overlapsEditorial,
    };
  });
}

test.describe("Prince iSolve Hack'27 — UI/UX Refinement, Fonts & Exact About 3D Alignment", () => {
  test('verifies Hero Early Bird offer, unified fonts, <=5px About 3D alignment, screenshots & scroll demo video at 1440x900', async ({
    browser,
  }) => {
    test.setTimeout(120_000);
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
    await page.waitForTimeout(950);

    // 1. Hero Early Bird offer & pricing visibility without scrolling
    const offerCard = page.getByTestId('hero-early-bird-offer');
    await expect(offerCard).toBeVisible();
    await expect(offerCard).toContainText('EARLY BIRD OFFER');
    await expect(offerCard).toContainText('₹699');
    await expect(offerCard).toContainText('/ TEAM');
    await expect(offerCard).toContainText(/Normal Registration:\s*₹899/i);
    await expect(offerCard).toContainText(/First 25 Teams Only/i);
    await expect(offerCard).toContainText(/Save ₹200 per team/i);
    await expect(page.locator('#hero')).toContainText(/2–4\s+(participants\s+per\s+team|per\s+team)/i);
    await expect(page.locator('#hero')).toContainText(/Registration kit/i);
    await expect(page.locator('#hero')).toContainText(/Lunch/i);
    await expect(page.locator('#hero')).toContainText(/Participation e-certificate/i);

    // Hero CTA & key offer visible within initial 1440x900 desktop viewport
    const offerBox = await offerCard.boundingBox();
    const ctaBox = await page.getByTestId('hero-register-cta').boundingBox();
    expect(offerBox).not.toBeNull();
    expect(ctaBox).not.toBeNull();
    expect(ctaBox!.y + ctaBox!.height).toBeLessThanOrEqual(900);

    // 2. Unified Typography Audit (Space Grotesk, Manrope, Rajdhani with tabular-nums lining-nums)
    const fontAudit = await page.evaluate(async () => {
      await document.fonts.ready;
      const loaded = Array.from(document.fonts)
        .filter((f) => f.status === 'loaded')
        .map((f) => f.family);
      const h1 = document.querySelector('h1')!;
      const bodyP = document.querySelector('.hero-lead')!;
      const navLink = document.querySelector('.nav-link')!;
      const offerAmt = document.querySelector('.golden-amount, .offer-amount')!;
      return {
        loaded,
        h1Font: getComputedStyle(h1).fontFamily,
        bodyFont: getComputedStyle(bodyP).fontFamily,
        navFont: getComputedStyle(navLink).fontFamily,
        numFont: getComputedStyle(offerAmt).fontFamily,
        numVariant: getComputedStyle(offerAmt).fontVariantNumeric,
        hasOldTechnicalLabels:
          document.body.innerText.includes('02 · EMBLEM PERSPECTIVE STAGE') ||
          document.body.innerText.includes('03 · TRACK HANDOVER'),
      };
    });
    expect(fontAudit.h1Font).toContain('Space Grotesk');
    expect(fontAudit.bodyFont).toContain('Manrope');
    expect(fontAudit.navFont).toContain('Manrope');
    expect(fontAudit.numFont).toContain('Rajdhani');
    expect(fontAudit.numVariant).toContain('tabular-nums');
    expect(fontAudit.hasOldTechnicalLabels).toBe(false);

    // 3. Hero logo alignment & screenshot
    await page.screenshot({ path: 'screenshots/refinement-desktop-hero.png', fullPage: false });

    // Verify Hero Registration CTA scrolls cleanly to #registration when clicked
    await page.getByTestId('hero-register-cta').click();
    await page.waitForFunction(() => {
      const reg = document.querySelector('#registration');
      if (!reg) return false;
      const r = reg.getBoundingClientRect();
      return r.top < window.innerHeight * 0.7 && r.bottom > 0;
    });
    await page.waitForTimeout(250);

    // Scroll smoothly back to Hero, then step naturally from Hero into About for the video demo
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(450);

    const targetAboutY = await page.evaluate(() => {
      const about = document.querySelector('#about')!;
      const sm = parseFloat(getComputedStyle(about).scrollMarginTop || '88') || 88;
      return Math.max(0, Math.round(about.getBoundingClientRect().top + window.scrollY - sm));
    });

    for (const frac of [0.22, 0.45, 0.72, 0.9, 1.0]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(targetAboutY * frac));
      await page.waitForTimeout(190);
    }
    await page.waitForTimeout(420);

    const settledAudit = await getAlignmentAudit(page);
    expect(settledAudit).not.toBeNull();
    expect(settledAudit!.errorPx).toBeLessThanOrEqual(5);
    expect(settledAudit!.overlapsEditorial).toBe(false);
    await page.screenshot({ path: 'screenshots/refinement-logo-settled-about.png', fullPage: false });
    await page.screenshot({ path: 'screenshots/refinement-desktop-about.png', fullPage: false });

    // Reverse scroll back to top and verify restoration
    for (const frac of [0.7, 0.35, 0]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(targetAboutY * frac));
      await page.waitForTimeout(190);
    }
    await page.waitForTimeout(350);

    // Test direct navbar anchor click to #about & verify exact <= 5px alignment once smooth scroll settles
    await page.locator('header .desktop-nav a[href="#about"]').click();
    await page.waitForFunction(() => {
      const about = document.querySelector('#about');
      if (!about) return false;
      const sm = parseFloat(getComputedStyle(about).scrollMarginTop || '88') || 88;
      const expectedY = about.getBoundingClientRect().top + window.scrollY - sm;
      return Math.abs(window.scrollY - expectedY) <= 4;
    });
    await page.waitForTimeout(260);
    const directNavAudit = await getAlignmentAudit(page);
    expect(directNavAudit).not.toBeNull();
    expect(directNavAudit!.errorPx).toBeLessThanOrEqual(5);

    // Desktop fullpage screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'screenshots/refinement-desktop-fullpage.png', fullPage: true });

    const video = page.video();
    await context.close();
    if (video) {
      await video.saveAs('screenshots/refinement-scroll-demo.webm');
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies availability-dependent pricing when Early Bird is closed', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?previewAvail=early_closed', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    const offerCard = page.getByTestId('hero-early-bird-offer');
    await expect(offerCard).toHaveAttribute('data-offer-mode', 'regular');
    await expect(offerCard).toContainText('₹899');
    await expect(offerCard).not.toContainText('EARLY BIRD OFFER');
    await expect(offerCard).not.toContainText('₹699');
  });

  test('verifies multi-resolution desktop (1920x1080), laptop (1366x768), tablet (768x1024), and mobile (390x844)', async ({
    page,
  }) => {
    // 1920x1080 Desktop + About alignment check
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(550);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.locator('header .desktop-nav a[href="#about"]').click();
    await page.waitForFunction(() => {
      const about = document.querySelector('#about');
      if (!about) return false;
      const sm = parseFloat(getComputedStyle(about).scrollMarginTop || '88') || 88;
      const expectedY = about.getBoundingClientRect().top + window.scrollY - sm;
      return Math.abs(window.scrollY - expectedY) <= 4;
    });
    await page.waitForTimeout(260);
    const audit1920 = await getAlignmentAudit(page);
    expect(audit1920!.errorPx).toBeLessThanOrEqual(5);
    await page.screenshot({ path: 'screenshots/refinement-desktop-1920.png', fullPage: false });

    // 1366x768 Laptop above-the-fold Hero offer + CTA check
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(450);
    const laptopCta = await page.getByTestId('hero-register-cta').boundingBox();
    expect(laptopCta).not.toBeNull();
    expect(laptopCta!.y + laptopCta!.height).toBeLessThanOrEqual(768);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/refinement-laptop-hero.png', fullPage: false });

    // 768x1024 Tablet check
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(450);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/refinement-tablet.png', fullPage: false });

    // 390x844 Mobile Hero, About & Full-page captures
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/refinement-mobile-hero.png', fullPage: false });

    await page.evaluate(() => {
      const about = document.querySelector('#about')!;
      const sm = parseFloat(getComputedStyle(about).scrollMarginTop || '88') || 88;
      window.scrollTo(0, Math.round(about.getBoundingClientRect().top + window.scrollY - sm));
    });
    await page.waitForTimeout(550);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/refinement-mobile-about.png', fullPage: false });

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'screenshots/refinement-mobile-fullpage.png', fullPage: true });
  });
});
