import { expect, test } from '@playwright/test';

async function scrollToSection(page: import('@playwright/test').Page, selector: string, offsetPx = 72) {
  await page.evaluate(
    ({ sel, offset }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const y = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    },
    { sel: selector, offset: offsetPx }
  );
}

test.describe("Prince iSolve Hack'27 — Royal Doomsday Official Logo & Palette Verification", () => {
  test('verifies desktop logo prominence, Royal Doomsday palette, 3D alignment, and captures desktop screenshots', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(1000);

    // Verify Royal Doomsday tokens & favicon/OG assets
    const tokenAudit = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const fav32 = document.querySelector('link[rel="icon"][sizes="32x32"]')?.getAttribute('href');
      const appleTouch = document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href');
      const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
      return {
        navy: cs.getPropertyValue('--brand-navy').trim().toLowerCase(),
        royal: cs.getPropertyValue('--brand-royal').trim().toLowerCase(),
        gold: cs.getPropertyValue('--brand-gold').trim().toLowerCase(),
        blue: cs.getPropertyValue('--brand-blue').trim().toLowerCase(),
        platinum: cs.getPropertyValue('--surface-platinum').trim().toLowerCase(),
        fav32,
        appleTouch,
        ogImage,
      };
    });
    expect(tokenAudit.navy).toBe('#0b1326');
    expect(tokenAudit.royal).toBe('#152a49');
    expect(tokenAudit.gold).toBe('#d4af37');
    expect(tokenAudit.blue).toBe('#168bff');
    expect(tokenAudit.platinum).toBe('#f1f4f8');
    expect(tokenAudit.fav32).toBe('favicon-32x32.png');
    expect(tokenAudit.appleTouch).toBe('apple-touch-icon.png');
    expect(tokenAudit.ogImage).toContain('prince-isolve-og.png');

    // Verify 3D Hero Logo Anchor & Canvas + Navbar Official Logo rendering
    const logoAudit = await page.evaluate(() => {
      const heroAnchor = document.querySelector('[data-logo-anchor="hero"]') as HTMLElement | null;
      const canvasHost = document.querySelector('[data-testid="logo-journey-canvas-host"]') as HTMLElement | null;
      const heroCanvas = canvasHost?.querySelector('canvas') as HTMLCanvasElement | null;
      const navImg = document.querySelector('.brand-official-logo') as HTMLImageElement | null;
      if (!heroAnchor || !navImg) return null;
      const hr = heroAnchor.getBoundingClientRect();
      const nr = navImg.getBoundingClientRect();
      const navNatRatio = navImg.naturalWidth / Math.max(1, navImg.naturalHeight);
      const navRenderRatio = nr.width / Math.max(1, nr.height);
      const centerHit = document.elementFromPoint(hr.left + hr.width / 2, hr.top + hr.height / 2);
      return {
        canvasActive: Boolean(heroCanvas && heroCanvas.width > 0 && heroCanvas.height > 0),
        heroAnchorWidth: Math.round(hr.width),
        heroUnobstructed: centerHit === heroAnchor || centerHit?.closest('.hero-logo-frame') !== null,
        navLoaded: navImg.complete && navImg.naturalWidth > 0,
        navHeight: Math.round(nr.height),
        navRatioDiff: Math.abs(navNatRatio - navRenderRatio),
      };
    });
    expect(logoAudit).not.toBeNull();
    expect(logoAudit!.canvasActive).toBe(true);
    expect(logoAudit!.heroAnchorWidth).toBeGreaterThanOrEqual(260);
    expect(logoAudit!.heroAnchorWidth).toBeLessThanOrEqual(365);
    expect(logoAudit!.heroUnobstructed).toBe(true);
    expect(logoAudit!.navLoaded).toBe(true);
    expect(logoAudit!.navHeight).toBeGreaterThanOrEqual(48);
    expect(logoAudit!.navHeight).toBeLessThanOrEqual(60);
    expect(logoAudit!.navRatioDiff).toBeLessThan(0.05);

    await page.screenshot({ path: 'screenshots/royal-theme-desktop-hero.png', fullPage: false });

    // Domains screenshot & verification
    await scrollToSection(page, '#domains', 44);
    await page.waitForTimeout(550);
    await expect(page.locator('#domains [data-domain-card]')).toHaveCount(4);
    await page.screenshot({ path: 'screenshots/royal-theme-domains.png', fullPage: false });

    // Prizes screenshot & verification
    await scrollToSection(page, '#prizes', 32);
    await page.waitForTimeout(550);
    await expect(page.locator('#prizes')).toContainText('₹30,000+ PRIZE POOL');
    await page.screenshot({ path: 'screenshots/royal-theme-prizes.png', fullPage: false });

    // Registration screenshot & verification
    await scrollToSection(page, '#registration', 24);
    await page.waitForTimeout(350);
    await expect(page.locator('#registration')).toContainText('₹699');
    await expect(page.locator('#registration')).toContainText('₹899');
    await page.screenshot({ path: 'screenshots/royal-theme-registration.png', fullPage: false });

    // Footer logo & non-pure-black Midnight Navy check
    const footer = page.locator('footer.site-footer');
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    const footerAudit = await page.evaluate(() => {
      const fLogo = document.querySelector('.footer-official-logo') as HTMLImageElement | null;
      const fBg = getComputedStyle(document.querySelector('footer.site-footer')!).backgroundImage;
      const loaded = Boolean(fLogo && fLogo.complete && fLogo.naturalWidth > 0);
      return { loaded, hasNavyGradient: fBg.includes('gradient') };
    });
    expect(footerAudit.loaded).toBe(true);
    expect(footerAudit.hasNavyGradient).toBe(true);
    await page.screenshot({ path: 'screenshots/royal-theme-footer.png', fullPage: false });

    // Full-page desktop screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(400);
    await expect(page.locator('canvas')).toHaveCount(3);
    const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflowDesktop).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/royal-theme-desktop-fullpage.png', fullPage: true });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies centered mobile official logo (180-240px), zero overflow, and captures mobile screenshots', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(900);

    const mobileAudit = await page.evaluate(() => {
      const anchor = document.querySelector('[data-logo-anchor="hero"]') as HTMLElement | null;
      const canvas = document.querySelector('[data-testid="logo-journey-canvas-host"] canvas') as HTMLCanvasElement | null;
      if (!anchor) return null;
      const rect = anchor.getBoundingClientRect();
      const centerDelta = Math.abs(rect.left + rect.width / 2 - window.innerWidth / 2);
      return {
        canvasActive: Boolean(canvas && canvas.width > 0),
        width: Math.round(rect.width),
        centerDelta,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    expect(mobileAudit).not.toBeNull();
    expect(mobileAudit!.canvasActive).toBe(true);
    expect(mobileAudit!.width).toBeGreaterThanOrEqual(180);
    expect(mobileAudit!.width).toBeLessThanOrEqual(242);
    expect(mobileAudit!.centerDelta).toBeLessThan(20);
    expect(mobileAudit!.overflow).toBeLessThanOrEqual(0);

    await page.screenshot({ path: 'screenshots/royal-theme-mobile-hero.png', fullPage: false });
    await page.screenshot({ path: 'screenshots/royal-theme-mobile-fullpage.png', fullPage: true });
  });
});
