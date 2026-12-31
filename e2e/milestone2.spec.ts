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

const EXPECTED_DOMAINS = [
  'AI & Emerging Technologies',
  'IoT & Smart Systems',
  'Healthcare Tech',
  'Open Innovation',
];

test.describe('Prince iSOLVE Hack\'27 — Milestone 2 Full Verification', () => {
  test('verifies all Milestone 2 sections, content, scroll animations, revised colour policy, and captures desktop screenshots', async ({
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
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 8000 });

    // 1. Navigation anchors
    for (const anchor of [
      '#hero',
      '#about',
      '#domains',
      '#prizes',
      '#timeline',
      '#agenda',
      '#eligibility',
      '#registration',
    ]) {
      await expect(page.locator(`header .desktop-nav a[href="${anchor}"]`)).toBeVisible();
      await expect(page.locator(`main section${anchor}`)).toBeAttached();
    }

    // 2. About & Vision section + screenshot
    const aboutSec = page.locator('#about');
    await aboutSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await expect(aboutSec).toContainText('National Level 12 Hours Hackathon');
    await expect(aboutSec).toContainText(
      'Department of Electronics and Communication Engineering (ECE)'
    );
    await expect(aboutSec).toContainText(
      'Department of Electrical and Electronics Engineering (EEE)'
    );
    await expect(aboutSec).toContainText('Department of Mechanical Engineering (MECH)');
    await expect(aboutSec).not.toContainText("Tinkerers' Lab");
    await page.screenshot({ path: 'screenshots/milestone2-about.png', fullPage: false });

    // 3. Problem Domains (all 4 official domains) + Technology Vault 3D forward & intermediate scroll
    const domainsSec = page.locator('#domains');
    await domainsSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    for (const domainTitle of EXPECTED_DOMAINS) {
      await expect(domainsSec).toContainText(domainTitle);
    }
    await expect(domainsSec.locator('[data-domain-card]')).toHaveCount(4);
    await page.screenshot({ path: 'screenshots/milestone2-domains.png', fullPage: false });

    // Scroll partway through Domains to verify intermediate Technology Vault position
    await page.evaluate(() => {
      const el = document.querySelector('#domains');
      if (el) {
        const rect = el.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + rect.top + rect.height * 0.45);
      }
    });
    await page.waitForTimeout(450);
    await page.screenshot({
      path: 'screenshots/milestone2-domains-mid-scroll.png',
      fullPage: false,
    });

    // 4. Prize Pool (₹30,000+, ₹15,000, ₹10,000, ₹5,000) + intermediate & final scroll
    const prizesSec = page.locator('#prizes');
    await prizesSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await expect(prizesSec).toContainText('₹30,000+ PRIZE POOL');
    await expect(prizesSec).toContainText('₹15,000');
    await expect(prizesSec).toContainText('₹10,000');
    await expect(prizesSec).toContainText('₹5,000');

    // Intermediate Trophy animation position
    await page.evaluate(() => {
      const el = document.querySelector('#prizes');
      if (el) {
        const rect = el.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + rect.top + rect.height * 0.18);
      }
    });
    await page.waitForTimeout(400);
    await page.screenshot({
      path: 'screenshots/milestone2-prizes-mid-scroll.png',
      fullPage: false,
    });

    // Settled Trophy & illuminated headline position
    await page.evaluate(() => {
      const el = document.querySelector('#prizes');
      if (el) {
        const rect = el.getBoundingClientRect();
        window.scrollTo(0, window.scrollY + rect.top + 80);
      }
    });
    await page.waitForTimeout(450);
    await page.screenshot({ path: 'screenshots/milestone2-prizes.png', fullPage: false });

    // Reverse scroll back toward Domains to confirm reverse scrub works without errors
    await domainsSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    // 5. Important Dates & Hackathon Agenda
    const timelineSec = page.locator('#timeline');
    await timelineSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(timelineSec).toContainText('16 December 2026');
    await expect(timelineSec).toContainText('06 February 2027');
    await expect(timelineSec).toContainText('7:30 AM IST');
    await expect(timelineSec).toContainText('8:00 PM IST');

    const agendaSec = page.locator('#agenda');
    await agendaSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(450);
    await expect(agendaSec.locator('.agenda-row')).toHaveCount(10);
    await expect(agendaSec).toContainText('7:30 AM – 8:30 AM');
    await expect(agendaSec).toContainText('7:30 PM – 8:00 PM');
    await page.screenshot({ path: 'screenshots/milestone2-agenda.png', fullPage: false });

    // 6. Eligibility & Official Rules + What's Included + Registration Preview
    const eligibilitySec = page.locator('#eligibility');
    await eligibilitySec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    await expect(eligibilitySec).toContainText('All undergraduate (UG) and postgraduate (PG)');
    await expect(eligibilitySec).toContainText('Inter-college teams are not allowed');
    await expect(eligibilitySec).toContainText('prescribed PPT template');
    await expect(eligibilitySec).toContainText('valid college ID card');
    await page.screenshot({ path: 'screenshots/milestone2-eligibility.png', fullPage: false });

    const benefitsSec = page.locator('#benefits');
    await benefitsSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(benefitsSec).toContainText('Registration Kit');
    await expect(benefitsSec).toContainText('Lunch');
    await expect(benefitsSec).toContainText('Participation E-Certificate');

    const registrationSec = page.locator('#registration');
    await registrationSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(registrationSec).toContainText('₹699');
    await expect(registrationSec).toContainText('FIRST 25 QUALIFYING TEAMS');
    await expect(registrationSec).toContainText('₹899');
    await expect(registrationSec).toContainText('FROM THE 26TH TEAM ONWARDS');
    await expect(registrationSec.locator('button[disabled]').first()).toBeVisible();

    // Verify no obsolete 2026/early specs leaked into public DOM
    const fullText = await page.locator('body').innerText();
    expect(fullText).not.toContain('₹25,000+');
    expect(fullText).not.toContain('First 15');
    expect(fullText).not.toContain("Tinkerers' Lab");

    // Revised colour policy check: prohibit solid black/carbon backgrounds, primary buttons, headings
    const dominantBlackIssues = await page.evaluate(() => {
      const checked = Array.from(
        document.querySelectorAll('body, main, section, h1, h2, h3, .royal-gold-btn')
      );
      const violations: string[] = [];
      for (const el of checked) {
        const s = getComputedStyle(el);
        for (const prop of ['backgroundColor', 'color'] as const) {
          if (s[prop] === 'rgb(0, 0, 0)' || s[prop] === 'rgb(23, 23, 23)') {
            violations.push(`${el.tagName}.${el.className}:${prop}=${s[prop]}`);
          }
        }
      }
      return violations;
    });
    expect(dominantBlackIssues).toEqual([]);

    // Scroll back to top and verify scene cleanup via navigation away/unmount check
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);
    await page.screenshot({
      path: 'screenshots/milestone2-desktop-fullpage-1440.png',
      fullPage: true,
    });

    // Verify clean teardown when page closes / navigates
    await page.goto('about:blank');
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies zero horizontal overflow across all 7 responsive widths and captures mobile full-page screenshot', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(500);
    await page.screenshot({
      path: 'screenshots/milestone2-mobile-fullpage-390.png',
      fullPage: true,
    });

    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(150);

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.name}`).toBeLessThanOrEqual(0);
    }
  });

  test('renders non-WebGL fallbacks for hero, domains vault, and prize trophies cleanly', async ({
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
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 8000 });

    await expect(page.locator('[data-testid="hero-fallback-core"]')).toBeVisible();
    await expect(page.locator('[data-testid="domains-fallback-vault"]')).toBeVisible();
    await expect(page.locator('[data-testid="prizes-fallback-trophies"]')).toBeVisible();

    // Essential prize amounts & domains remain accessible without WebGL
    await expect(page.locator('#prizes')).toContainText('₹15,000');
    await expect(page.locator('#prizes')).toContainText('₹10,000');
    await expect(page.locator('#prizes')).toContainText('₹5,000');
    await expect(page.locator('#domains [data-domain-card]')).toHaveCount(4);
  });

  test('keeps all Milestone 2 content visible under prefers-reduced-motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 600 });

    await expect(page.locator('#prizes')).toHaveClass(/prizes-section--illuminated/);
    await expect(page.locator('#domains [data-domain-card]').first()).toHaveCSS('opacity', '1');
  });
});
