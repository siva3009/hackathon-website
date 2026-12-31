import { expect, test } from '@playwright/test';

test.describe("Prince iSolve Hack'27 — Milestone 5 Official Event Verification & Screenshots", () => {
  async function scrollToSection(page: import('@playwright/test').Page, selector: string, offsetPx = 80) {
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

  test('verifies all official Milestone 5 content, safeguards, black-shade design polish, and captures desktop screenshots + scroll demo', async ({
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
    await page.waitForTimeout(1200);

    // 1. Hero Section & Capture
    const hero = page.locator('#hero');
    await expect(hero).toContainText('PRINCE iSOLVE');
    await expect(hero).toContainText("HACK'27");
    await expect(hero).toContainText('NATIONAL LEVEL 12 HOURS HACKATHON');
    await expect(hero).toContainText('06 FEBRUARY 2027');
    await expect(hero).toContainText('₹30,000+ PRIZE POOL');
    await expect(hero).toContainText('2–4 PARTICIPANTS PER TEAM');
    await expect(hero).toContainText('ECE × EEE × MECH');
    await expect(hero).toContainText('Venue: PSVPEC');
    await page.screenshot({ path: 'screenshots/milestone5-hero.png', fullPage: false });

    // 2. About Section (Departments without Tinkerers' Lab & Expected Participation only)
    const about = page.locator('#about');
    await about.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(about).toContainText('Department of Electronics and Communication Engineering (ECE)');
    await expect(about).toContainText('Department of Electrical and Electronics Engineering (EEE)');
    await expect(about).toContainText('Department of Mechanical Engineering (MECH)');
    await expect(about).toContainText('150–200');
    await expect(about).toContainText('Expected Participation');
    await expect(about).not.toContainText("Tinkerers' Lab");

    // 3. Problem Domains (Exactly 4 domains, 01–04) & Capture
    const domains = page.locator('#domains');
    await scrollToSection(page, '#domains', 48);
    await page.waitForTimeout(550);
    await expect(domains.locator('[data-domain-card]')).toHaveCount(4);
    await expect(domains).toContainText('01');
    await expect(domains).toContainText('AI & Emerging Technologies');
    await expect(domains).toContainText('02');
    await expect(domains).toContainText('IoT & Smart Systems');
    await expect(domains).toContainText('03');
    await expect(domains).toContainText('Healthcare Tech');
    await expect(domains).toContainText('04');
    await expect(domains).toContainText('Open Innovation');
    await page.screenshot({ path: 'screenshots/milestone5-domains.png', fullPage: false });

    // 4. Prize Pool (₹30,000+, ₹15,000 / ₹10,000 / ₹5,000, Special Award Shields & E-Certificates) & Capture
    const prizes = page.locator('#prizes');
    await scrollToSection(page, '#prizes', 32);
    await page.waitForTimeout(550);
    await expect(prizes).toContainText('₹30,000+ PRIZE POOL');
    await expect(prizes).toContainText('₹15,000');
    await expect(prizes).toContainText('₹10,000');
    await expect(prizes).toContainText('₹5,000');
    await expect(prizes.getByTestId('special-awards-strip')).toContainText('Shields for special award recipients');
    await expect(prizes.getByTestId('special-awards-strip')).toContainText('Overall cash prize winners are excluded');
    await expect(prizes.getByTestId('special-awards-strip')).toContainText('Participation e-certificates');
    await page.screenshot({ path: 'screenshots/milestone5-prizes.png', fullPage: false });

    // 5. Agenda (7:30 AM check-in, exact 10 blocks) & Capture
    const agenda = page.locator('#agenda');
    await scrollToSection(page, '#agenda', 40);
    await page.waitForTimeout(450);
    await expect(agenda.locator('.agenda-row')).toHaveCount(10);
    const expectedSlots = [
      ['7:30 AM – 8:30 AM', 'Registration & Check-In'],
      ['8:30 AM – 9:00 AM', 'Opening Ceremony'],
      ['9:00 AM – 9:30 AM', 'Team Settling & Setup'],
      ['9:30 AM – 1:00 PM', 'Hacking Phase 1'],
      ['1:00 PM – 1:45 PM', 'Lunch Break'],
      ['1:45 PM – 5:00 PM', 'Hacking Phase 2'],
      ['5:00 PM – 5:15 PM', 'Tea / Snack Break'],
      ['5:15 PM – 6:30 PM', 'Final Development Sprint'],
      ['6:30 PM – 7:30 PM', 'Project Submission & Presentations'],
      ['7:30 PM – 8:00 PM', 'Judging & Results'],
    ];
    for (const [time, title] of expectedSlots) {
      await expect(agenda).toContainText(time);
      await expect(agenda).toContainText(title);
    }
    await page.screenshot({ path: 'screenshots/milestone5-agenda.png', fullPage: false });

    // 6. Eligibility & Official Rules
    const eligibility = page.locator('#eligibility');
    await eligibility.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(eligibility).toContainText('undergraduate (UG) and postgraduate (PG)');
    await expect(eligibility).toContainText('prescribed PPT template');
    await expect(eligibility).toContainText('Inter-college teams are not allowed');
    await expect(eligibility).toContainText('valid college ID card');
    await expect(eligibility).toContainText('entire duration of the hackathon');
    await expect(eligibility).toContainText('no pre-registration shortlisting');

    // 7. Participant Benefits (What's Included) & Capture
    const benefits = page.locator('#benefits');
    await scrollToSection(page, '#benefits', 32);
    await page.waitForTimeout(350);
    await expect(benefits).toContainText("What's Included");
    await expect(benefits).toContainText('Registration Kit');
    await expect(benefits).toContainText('Lunch');
    await expect(benefits).toContainText('Participation E-Certificate');
    await expect(benefits).toContainText('National-level hackathon experience');
    await expect(benefits).toContainText('Team-based innovation');
    await expect(benefits).toContainText('Competitive prize opportunities');
    await page.screenshot({ path: 'screenshots/milestone5-benefits.png', fullPage: false });

    // 8. Registration (First 25 / 26th onwards / Team Cost Estimator) & Capture
    const registration = page.locator('#registration');
    await scrollToSection(page, '#registration', 24);
    await page.waitForTimeout(350);
    await expect(registration).toContainText('₹699');
    await expect(registration).toContainText('FIRST 25 QUALIFYING TEAMS');
    await expect(registration).toContainText('₹899');
    await expect(registration).toContainText('FROM THE 26TH TEAM ONWARDS');
    await expect(registration).toContainText('FIRST 25 TEAMS');
    const calc = registration.getByTestId('cost-calculator-results');
    await expect(calc).toContainText('₹174.75 per person');
    await expect(calc).toContainText('₹224.75 per person');
    await registration.getByRole('button', { name: '2 PARTICIPANTS' }).click();
    await expect(calc).toContainText('₹349.50 per person');
    await expect(calc).toContainText('₹449.50 per person');
    await registration.getByRole('button', { name: '3 PARTICIPANTS' }).click();
    await expect(calc).toContainText('₹233.00 per person');
    await expect(calc).toContainText('approximately ₹299.67 per person');
    await expect(page.getByTestId('early-bird-cta')).toBeDisabled();
    await expect(page.getByTestId('regular-cta')).toBeDisabled();
    await page.screenshot({ path: 'screenshots/milestone5-registration.png', fullPage: false });

    // 9. Conveners & Staff/Student Coordinators & Captures
    const conveners = page.locator('#conveners');
    await scrollToSection(page, '#coordinators', 32);
    await page.waitForTimeout(350);
    await expect(conveners).toContainText('Dr. G. Indira');
    await expect(conveners).toContainText('Principal');
    await expect(conveners).toContainText('Dr. K K Senthil Kumar');
    await expect(conveners).toContainText('Vice Principal');
    await page.screenshot({ path: 'screenshots/milestone5-conveners.png', fullPage: false });

    const staff = page.locator('#staff-coordinators');
    await scrollToSection(page, '#staff-coordinators', 96);
    await page.waitForTimeout(350);
    await expect(staff).toContainText('Ms. M. Shalini');
    await expect(staff.locator('a[href="tel:+917358148482"]')).toBeVisible();
    await expect(staff).toContainText('Ms. K. Presilla Vasanthini');
    await expect(staff.locator('a[href="tel:+919789021793"]')).toBeVisible();

    const students = page.locator('#student-coordinators');
    await expect(students).toContainText('Mr. Surhendhaar V');
    await expect(students.locator('a[href="tel:+918903073373"]')).toBeVisible();
    await expect(students).toContainText('Mr. Vasiharan B');
    await expect(students.locator('a[href="tel:+917010571781"]')).toBeVisible();
    await expect(students).toContainText('Mr. Sivaram S');
    await expect(students.locator('a[href="tel:+918098777032"]')).toBeVisible();
    await expect(students).toContainText('Mr. Mohammed Shameem S');
    await expect(students).toContainText('Contact not provided');
    // Exactly 3 tel links in student coordinators (no fake number or disabled call link for Mohammed Shameem S)
    await expect(students.locator('a[href^="tel:"]')).toHaveCount(3);
    await expect(students.locator('button')).toHaveCount(0);
    await page.screenshot({ path: 'screenshots/milestone5-coordinators.png', fullPage: false });

    // 10. FAQ (16 items) & Contact (Website, Instagram, Email, Hidden Platforms) & Captures
    await expect(page.locator('#faq .faq-item')).toHaveCount(16);

    const contact = page.locator('#contact');
    await contact.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(contact.locator('a[href="mailto:princeisolvehack26@psvpec.in"]')).toBeVisible();
    await expect(contact.locator('a[href="https://www.instagram.com/prince_isolve_hack_26"]')).toBeVisible();
    await expect(contact.locator('a[href="https://www.psvpec.in/princeisolvehack/"]').first()).toBeVisible();
    await expect(contact.getByTestId('platform-listings')).toHaveCount(0);
    await expect(contact).not.toContainText('Unstop');
    await expect(contact).not.toContainText('Knowafest');
    await expect(contact).not.toContainText('Hackathon Radar');
    await page.screenshot({ path: 'screenshots/milestone5-contact.png', fullPage: false });

    // 11. Footer & Capture
    const footer = page.locator('footer.site-footer');
    await footer.scrollIntoViewIfNeeded();
    await page.waitForTimeout(350);
    await expect(footer).toContainText("PRINCE iSOLVE HACK'27");
    await expect(footer).toContainText('princeisolvehack26@psvpec.in');
    await expect(footer).toContainText('@prince_isolve_hack_26');
    await page.screenshot({ path: 'screenshots/milestone5-footer.png', fullPage: false });

    // 12. Verify at most 3 WebGL canvases (or fallbacks), no obsolete terms, and subtle Carbon/Graphite policy
    const totalCanvases = await page.locator('canvas').count();
    expect(totalCanvases).toBeLessThanOrEqual(3);

    const fullBodyText = await page.locator('body').innerText();
    for (const obsolete of ['₹25,000+', '₹25K+', 'First 15', '16th team', '₹8,000', "Tinkerers' Lab"]) {
      expect(fullBodyText).not.toContain(obsolete);
    }

    const designAudit = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const carbonBorder = rootStyle.getPropertyValue('--carbon-border').trim();
      const graphiteText = rootStyle.getPropertyValue('--graphite-text').trim();
      const charcoalMuted = rootStyle.getPropertyValue('--charcoal-muted').trim();
      const checked = Array.from(document.querySelectorAll('body, main, section, h1, h2, .royal-gold-btn'));
      const blackBgViolations: string[] = [];
      for (const el of checked) {
        const bg = getComputedStyle(el).backgroundColor;
        if (bg === 'rgb(0, 0, 0)' || bg === 'rgb(23, 23, 23)') {
          blackBgViolations.push(`${el.tagName}.${el.className}:${bg}`);
        }
      }
      return { carbonBorder, graphiteText, charcoalMuted, blackBgViolations };
    });
    expect(designAudit.carbonBorder).toBeTruthy();
    expect(designAudit.graphiteText.toLowerCase()).toBe('#343a40');
    expect(designAudit.charcoalMuted.toLowerCase()).toBe('#52647b');
    expect(designAudit.blackBgViolations).toEqual([]);

    // 13. Full-page Desktop Screenshot
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(350);
    await page.screenshot({ path: 'screenshots/milestone5-desktop-fullpage.png', fullPage: true });

    const video = page.video();
    await context.close();
    if (video) {
      await video.saveAs('screenshots/milestone5-scroll-demo.webm');
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('captures Milestone 5 mobile and tablet full-page screenshots with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.preloader-overlay')).toHaveCount(0, { timeout: 10000 });
    await page.waitForTimeout(1000);

    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(mobileOverflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/milestone5-mobile-fullpage.png', fullPage: true });

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(350);
    const tabletOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(tabletOverflow).toBeLessThanOrEqual(0);
    await page.screenshot({ path: 'screenshots/milestone5-tablet-fullpage.png', fullPage: true });
  });
});
