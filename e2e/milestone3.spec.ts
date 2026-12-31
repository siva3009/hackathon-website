import { expect, test } from '@playwright/test';

test.describe('Prince iSOLVE Hack\'27 — Milestone 3 Full Verification', () => {
  test('verifies registration pre-open safeguards, cost calculator, FAQ, contact, footer, and captures desktop screenshots', async ({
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
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });

    // 1. Pre-opening state keeps registration payment CTAs disabled
    const regSec = page.locator('#registration');
    await regSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(regSec).toContainText(/assemble your team/i);
    await expect(regSec).toContainText('₹699');
    await expect(regSec).toContainText('₹899');
    await expect(page.getByTestId('early-bird-cta')).toBeDisabled();
    await expect(page.getByTestId('regular-cta')).toBeDisabled();

    // 2. Team Cost Calculator accuracy (2, 3, 4 members)
    const calcResults = page.getByTestId('cost-calculator-results');
    await expect(calcResults).toContainText('₹174.75 per person');
    await expect(calcResults).toContainText('₹224.75 per person');

    await page.getByRole('button', { name: '2 PARTICIPANTS' }).click();
    await expect(calcResults).toContainText('₹349.50 per person');
    await expect(calcResults).toContainText('₹449.50 per person');

    await page.getByRole('button', { name: '3 PARTICIPANTS' }).click();
    await expect(calcResults).toContainText('₹233.00 per person');
    await expect(calcResults).toContainText('approximately ₹299.67 per person');

    await page.screenshot({ path: 'screenshots/milestone3-registration.png', fullPage: false });

    // 3. Conditional empty sections must be hidden by default, populated leadership sections visible
    await expect(page.locator('#gallery')).toHaveCount(0);
    await expect(page.locator('#resources')).toHaveCount(0);
    await expect(page.locator('#conveners')).toHaveCount(1);
    await expect(page.locator('#staff-coordinators')).toHaveCount(1);
    await expect(page.locator('#student-coordinators')).toHaveCount(1);
    await expect(page.locator('#sponsors')).toHaveCount(0);

    // 4. FAQ Accordion keyboard & aria-expanded check (all 16 questions)
    const faqSec = page.locator('#faq');
    await faqSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(faqSec.locator('.faq-item')).toHaveCount(16);
    const secondTrigger = faqSec.locator('.faq-trigger').nth(1);
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');
    await secondTrigger.click();
    await expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
    await expect(faqSec).toContainText('Mambakkam–Medavakkam Main Road, Ponmar');
    await page.screenshot({ path: 'screenshots/milestone3-faq.png', fullPage: false });

    // 5. Venue & Contact + click-to-load map check (not auto-loaded on initial paint)
    const contactSec = page.locator('#contact');
    await contactSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(contactSec.locator('iframe')).toHaveCount(0);
    await expect(contactSec.getByTestId('load-map-btn')).toBeVisible();
    await expect(contactSec).toContainText('600127');
    await page.screenshot({ path: 'screenshots/milestone3-contact.png', fullPage: false });

    // 6. Footer branding, quick links, and revised colour policy (not dominant black)
    const footer = page.locator('footer.site-footer');
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await expect(footer).toContainText("PRINCE iSOLVE HACK'27");
    await expect(footer).toContainText('Prince Shri Venkateshwara Padmavathy Engineering College');
    await expect(footer.locator('a[href="#faq"]')).toBeVisible();
    await expect(footer.locator('a[href="#contact"]')).toBeVisible();
    const footerBg = await footer.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(footerBg).not.toBe('rgb(0, 0, 0)');
    expect(footerBg).not.toBe('rgb(23, 23, 23)');
    await page.screenshot({ path: 'screenshots/milestone3-footer.png', fullPage: false });

    // 7. Full-page desktop screenshot from top
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(350);
    await page.screenshot({
      path: 'screenshots/milestone3-desktop-fullpage-1440.png',
      fullPage: true,
    });

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('verifies registration unavailable state when open without payment assets', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.goto('/?previewIso=2026-12-16T09:00:00%2B05:30', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });

    const regSec = page.locator('#registration');
    await regSec.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);

    await expect(page.getByTestId('registration-status-banner')).toContainText(
      'awaiting publication'
    );
    await expect(page.getByTestId('early-bird-cta')).toBeDisabled();
    await expect(page.getByTestId('regular-cta')).toBeDisabled();
    await page.screenshot({
      path: 'screenshots/milestone3-registration-unavailable.png',
      fullPage: false,
    });
  });

  test('verifies open registration dialog accessibility, early bird closed toggle, and closed state', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 860 });
    // Early bird + Regular open with verified assets
    await page.goto('/?previewIso=2026-12-16T09:00:00%2B05:30&previewAvail=ready', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });

    const earlyBtn = page.getByTestId('early-bird-cta');
    await earlyBtn.scrollIntoViewIfNeeded();
    await expect(earlyBtn).toBeEnabled();
    await earlyBtn.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('₹699');
    await expect(dialog).toContainText('PSVPEC Hackathon Preview');
    await expect(dialog.locator('a[target="_blank"][rel="noopener noreferrer"]')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);

    // Early bird closed, regular still open
    await page.goto('/?previewIso=2026-12-18T10:00:00%2B05:30&previewAvail=early_closed', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await expect(page.getByTestId('early-bird-cta')).toBeDisabled();
    await expect(page.getByTestId('regular-cta')).toBeEnabled();

    // Registration closed manually
    await page.goto('/?previewIso=2026-12-20T10:00:00%2B05:30&previewAvail=closed', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await expect(page.getByTestId('early-bird-cta')).toBeDisabled();
    await expect(page.getByTestId('regular-cta')).toBeDisabled();
  });

  test('captures Milestone 3 mobile registration & full-page screenshots with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await page.screenshot({
      path: 'screenshots/milestone3-mobile-fullpage-390.png',
      fullPage: true,
    });

    await page.locator('#registration').scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: 'screenshots/milestone3-registration-mobile.png',
      fullPage: false,
    });
  });
});
