import { expect, test } from '@playwright/test';

const MILESTONE4_VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'mobile-landscape-844x390', width: 844, height: 390 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
] as const;

test.describe('Prince iSOLVE Hack\'27 — Milestone 4 Final Audit & Captures', () => {
  test('verifies SEO metadata, accessibility semantics, natural scroll-through, and captures desktop screenshots', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: 'screenshots/video-tmp/', size: { width: 1280, height: 720 } },
    });
    const page = await context.newPage();
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(1250);

    // 1. SEO & structured data checks
    await expect(page).toHaveTitle(
      "Prince iSolve Hack'27 | National Level 12 Hours Hackathon | PSVPEC"
    );
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical).toBe('https://www.psvpec.in/princeisolvehack/');
    const jsonLd = await page.locator('script[type="application/ld+json"]').innerText();
    expect(jsonLd).toContain('2027-02-06T08:00:00+05:30');
    expect(jsonLd).toContain('₹30,000+');
    expect(jsonLd).not.toContain('InStock');
    expect(jsonLd).not.toContain("Tinkerers' Lab");

    // 2. Semantic HTML & single h1 heading check
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main#main-content')).toHaveCount(1);
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main-content');

    // 3. Desktop Hero screenshot
    await page.screenshot({
      path: 'screenshots/milestone4-hero-desktop.png',
      fullPage: false,
    });

    // 4. Natural scroll-through across key sections & captures
    const domains = page.locator('#domains');
    await domains.scrollIntoViewIfNeeded();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'screenshots/milestone4-domains.png', fullPage: false });

    const prizes = page.locator('#prizes');
    await prizes.scrollIntoViewIfNeeded();
    await page.waitForTimeout(550);
    await page.screenshot({ path: 'screenshots/milestone4-prizes.png', fullPage: false });

    const reg = page.locator('#registration');
    await reg.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'screenshots/milestone4-registration.png', fullPage: false });

    const footer = page.locator('footer.site-footer');
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'screenshots/milestone4-footer.png', fullPage: false });

    // Full-page desktop screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    await page.screenshot({
      path: 'screenshots/milestone4-desktop-fullpage-1440.png',
      fullPage: true,
    });

    const video = page.video();
    await context.close();
    if (video) {
      await video.saveAs('screenshots/milestone4-scroll-demo.webm');
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies all 10 responsive viewports (portrait & landscape) and captures tablet and mobile screenshots', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(1200);

    await page.screenshot({
      path: 'screenshots/milestone4-hero-mobile.png',
      fullPage: false,
    });
    await page.screenshot({
      path: 'screenshots/milestone4-mobile-fullpage-390.png',
      fullPage: true,
    });

    await page.locator('#registration').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: 'screenshots/milestone4-registration-mobile.png',
      fullPage: false,
    });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(300);
    await page.screenshot({
      path: 'screenshots/milestone4-tablet-fullpage-768.png',
      fullPage: true,
    });

    for (const vp of MILESTONE4_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(0);
    }
  });
});
