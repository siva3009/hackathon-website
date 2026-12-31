import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { App } from './app';
import { EVENT_CONFIG } from './core/config/event.config';
import { EventStateService } from './core/services/event-state.service';
import { ContactComponent } from './features/contact/contact.component';
import { GalleryComponent } from './features/gallery/gallery.component';
import { RegistrationComponent } from './features/registration/registration.component';
import { SponsorsComponent } from './features/sponsors/sponsors.component';

describe('App & Milestone 5 Official Specifications', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        App,
        GalleryComponent,
        SponsorsComponent,
        ContactComponent,
        RegistrationComponent,
      ],
      deferBlockBehavior: DeferBlockBehavior.Playthrough,
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it("should render Prince iSolve Hack'27 hero, exactly 4 domains, 16 FAQs, and footer", async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';
    expect(compiled.querySelector('h1')?.textContent).toContain('PRINCE iSOLVE');
    expect(text).toContain('NATIONAL LEVEL 12 HOURS HACKATHON');
    expect(text).toContain('2–4 PARTICIPANTS PER TEAM');
    expect(text).toContain('Venue: PSVPEC');
    expect(compiled.querySelectorAll('[data-domain-card]').length).toBe(4);
    expect(compiled.querySelectorAll('.faq-item').length).toBe(16);
    expect(compiled.querySelector('footer.site-footer')).toBeTruthy();
  });

  it('should display ₹30,000+ prize pool, exact ₹15,000 / ₹10,000 / ₹5,000 tiers, and special award shields', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('₹30,000+ PRIZE POOL');
    expect(text).toContain('₹15,000');
    expect(text).toContain('₹10,000');
    expect(text).toContain('₹5,000');
    expect(text).not.toContain('₹25,000+');
    expect(text).not.toContain('₹8,000');
    expect(text).toContain('Shields for special award recipients');
    expect(text).toContain('Participation e-certificates will be provided for all participants');
  });

  it('should render official ECE, EEE, MECH organizers without Tinkerers Lab and exact 4 domains', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Department of Electronics and Communication Engineering (ECE)');
    expect(text).toContain('Department of Electrical and Electronics Engineering (EEE)');
    expect(text).toContain('Department of Mechanical Engineering (MECH)');
    expect(text).not.toContain("Tinkerers' Lab");

    expect(text).toContain('AI & Emerging Technologies');
    expect(text).toContain('IoT & Smart Systems');
    expect(text).toContain('Healthcare Tech');
    expect(text).toContain('Open Innovation');
  });

  it('should render registration tiers (first 25 early bird, 26th onwards normal), 7:30 AM check-in, and rules', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';
    expect(text).toContain('FIRST 25 QUALIFYING TEAMS');
    expect(text).toContain('From the 26th team onwards');
    expect(text).not.toContain('First 15');
    expect(text).not.toContain('16th team');
    expect(text).toContain('7:30 AM – 8:30 AM');
    expect(compiled.querySelectorAll('.agenda-row').length).toBe(10);
    expect(text).toContain('Registration Kit');
    expect(text).toContain('Lunch');
    expect(text).toContain('Participation E-Certificate');
    expect(text).toContain('prescribed PPT template');
    expect(text).toContain('Inter-college teams are not allowed');
  });

  it('should compute accurate per-person splits across 2, 3, and 4 participants in Team Cost Estimator', () => {
    const regFix = TestBed.createComponent(RegistrationComponent);
    regFix.detectChanges();
    const el = regFix.nativeElement as HTMLElement;

    expect(el.textContent).toContain('₹174.75 per person');
    expect(el.textContent).toContain('₹224.75 per person');

    regFix.componentInstance.selectTeamSize(2);
    regFix.detectChanges();
    expect(el.textContent).toContain('₹349.50 per person');
    expect(el.textContent).toContain('₹449.50 per person');

    regFix.componentInstance.selectTeamSize(3);
    regFix.detectChanges();
    expect(el.textContent).toContain('₹233.00 per person');
    expect(el.textContent).toContain('approximately ₹299.67 per person');
  });

  it('should render conveners, tel links, missing student contact cleanly, and hide unconfigured platforms', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const text = compiled.textContent ?? '';

    expect(compiled.querySelector('#conveners')).toBeTruthy();
    expect(compiled.querySelector('#staff-coordinators')).toBeTruthy();
    expect(compiled.querySelector('#student-coordinators')).toBeTruthy();
    expect(text).toContain('Dr. G. Indira');
    expect(text).toContain('Dr. K K Senthil Kumar');
    expect(text).toContain('Ms. M. Shalini');
    expect(text).toContain('Ms. K. Presilla Vasanthini');
    expect(compiled.querySelector('a[href="tel:+917358148482"]')).toBeTruthy();
    expect(compiled.querySelector('a[href="tel:+919789021793"]')).toBeTruthy();

    expect(text).toContain('Mr. Surhendhaar V');
    expect(text).toContain('Mr. Vasiharan B');
    expect(text).toContain('Mr. Sivaram S');
    expect(text).toContain('Mr. Mohammed Shameem S');
    expect(text).toContain('Contact not provided');

    const studentSection = compiled.querySelector('#student-coordinators')!;
    expect(studentSection.querySelectorAll('a[href^="tel:"]').length).toBe(3);
    expect(studentSection.querySelectorAll('button').length).toBe(0);

    expect(text).toContain('princeisolvehack26@psvpec.in');
    expect(text).toContain('@prince_isolve_hack_26');
    expect(compiled.querySelector('[data-testid="platform-listings"]')).toBeNull();
    expect(text).not.toContain('Unstop');
    expect(text).not.toContain('Knowafest');
    expect(text).not.toContain('Hackathon Radar');

    // Empty optional sections remain hidden by default
    expect(compiled.querySelector('#gallery')).toBeNull();
    expect(compiled.querySelector('#resources')).toBeNull();
    expect(compiled.querySelector('#sponsors')).toBeNull();
  });

  it('should render gallery, sponsors, and platform listings only when configured', async () => {
    const galleryFix = TestBed.createComponent(GalleryComponent);
    galleryFix.componentRef.setInput('overridePhotos', [
      { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', alt: 'Test Photo', caption: 'Demo' },
    ]);
    galleryFix.detectChanges();
    expect((galleryFix.nativeElement as HTMLElement).querySelector('#gallery')).toBeTruthy();

    const sponsorFix = TestBed.createComponent(SponsorsComponent);
    sponsorFix.componentRef.setInput('overrideSponsors', [
      { name: 'Test Partner', logoUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=', category: 'Partner' },
    ]);
    sponsorFix.detectChanges();
    expect((sponsorFix.nativeElement as HTMLElement).querySelector('#sponsors')).toBeTruthy();

    const contactFix = TestBed.createComponent(ContactComponent);
    contactFix.componentRef.setInput('overridePlatforms', [
      { id: 'unstop', label: 'Unstop', url: 'https://unstop.com/example' },
      { id: 'knowafest', label: 'Knowafest', url: null },
      { id: 'hackathon-radar', label: 'Hackathon Radar', url: null },
    ]);
    contactFix.detectChanges();
    const platformEl = (contactFix.nativeElement as HTMLElement).querySelector(
      '[data-testid="platform-listings"]'
    );
    expect(platformEl).toBeTruthy();
    expect(platformEl?.textContent).toContain('Unstop');
    expect(platformEl?.textContent).not.toContain('Knowafest');
    expect(platformEl?.textContent).not.toContain('Hackathon Radar');
  });

  it('should render official circular logo in hero, navbar, and footer with Hack 26 artwork flagged in config', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    for (const block of await fixture.getDeferBlocks()) {
      await block.render(DeferBlockState.Complete);
    }
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    const navLogo = compiled.querySelector('.brand-official-logo') as HTMLImageElement | null;
    const heroAnchor = compiled.querySelector('[data-logo-anchor="hero"]');
    const heroLogo = compiled.querySelector('.hero-official-logo') as HTMLImageElement | null;
    const footerLogo = compiled.querySelector('.footer-official-logo') as HTMLImageElement | null;

    expect(navLogo).toBeTruthy();
    expect(heroAnchor).toBeTruthy();
    expect(heroLogo).toBeTruthy();
    expect(footerLogo).toBeTruthy();
    expect(navLogo?.getAttribute('src')).toContain('prince-isolve-official');
    expect(heroLogo?.getAttribute('src')).toContain('prince-isolve-official');
    expect(footerLogo?.getAttribute('src')).toContain('prince-isolve-official');
    expect(compiled.querySelector('.logo-journey-band')).toBeTruthy();
    expect(compiled.querySelector('[data-testid="logo-journey-canvas-host"]')).toBeTruthy();

    expect(EVENT_CONFIG.assets.officialLogoUrl).toBe('logos/prince-isolve-official.webp');
    expect(EVENT_CONFIG.assets.officialLogoYearNote).toContain("Hack'26");
  });

  it('should preserve registration and pending asset safeguards in EVENT_CONFIG', () => {
    expect(EVENT_CONFIG.registration.earlyBirdLimitTeams).toBe(25);
    expect(EVENT_CONFIG.registration.googleFormUrl).toBeNull();
    expect(EVENT_CONFIG.registration.paymentQrImageUrl).toBeNull();
    expect(EVENT_CONFIG.registration.upiRecipientName).toBeNull();
    expect(EVENT_CONFIG.registration.upiId).toBeNull();
    expect(EVENT_CONFIG.registration.closingTimestampIst).toBeNull();
    expect(EVENT_CONFIG.pptTemplateUrl).toBeNull();
    expect(EVENT_CONFIG.contacts.studentCoordinators.find((s) => s.name === 'Mr. Mohammed Shameem S')
        ?.phone
    ).toBeNull();
    expect(EVENT_CONFIG.contacts.platformListings.every((p) => p.url === null)).toBe(true);
  });

  it('should render Early Bird ₹699 offer in Hero and dynamically adapt when earlyBirdAvailable is false', async () => {
    const state = TestBed.inject(EventStateService);
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const heroEl = (fixture.nativeElement as HTMLElement).querySelector('#hero')!;
    const offerEl = heroEl.querySelector('[data-testid="hero-early-bird-offer"]')!;
    expect(offerEl.textContent).toContain('EARLY BIRD OFFER');
    expect(offerEl.textContent).toContain('₹699');
    expect(offerEl.textContent).toMatch(/\/?\s*TEAM/i);
    expect(offerEl.textContent).toContain('₹899');
    expect(offerEl.textContent).toMatch(/first 25 teams only/i);
    expect(offerEl.textContent).toMatch(/save ₹200 per team/i);
    expect(heroEl.textContent).toMatch(/registration kit/i);
    expect(heroEl.textContent).toMatch(/lunch/i);
    expect(heroEl.textContent).toMatch(/participation e-certificate/i);

    state.setDevPreviewOverrides({
      availability: { earlyBirdAvailable: false, regularAvailable: true },
    });
    fixture.detectChanges();
    expect(offerEl.textContent).not.toContain('EARLY BIRD OFFER');
    expect(offerEl.textContent).not.toContain('₹699');
    expect(offerEl.textContent).toContain('₹899');

    const aboutEl = (fixture.nativeElement as HTMLElement).querySelector('#about')!;
    expect(aboutEl.textContent).toContain('Where Innovation');
    expect(aboutEl.textContent).toContain('National Level 12 Hours Hackathon');
    expect(aboutEl.textContent).not.toContain('02 · EMBLEM PERSPECTIVE STAGE');
  });
});
