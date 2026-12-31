import { TestBed } from '@angular/core/testing';
import { ThemeService, resolveStoredTheme } from './theme.service';
import { NavbarComponent } from '../../layout/navbar/navbar.component';

describe('ThemeService & Navbar Theme Toggle', () => {
  beforeEach(() => {
    try {
      localStorage.removeItem('pih27-theme');
    } catch {
      // ignore storage unavailable
    }
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    try {
      localStorage.removeItem('pih27-theme');
    } catch {
      // ignore
    }
    document.documentElement.setAttribute('data-theme', 'light');
  });

  it('defaults to light when no stored preference exists and handles storage errors safely', () => {
    expect(resolveStoredTheme(null)).toBe('light');
    expect(
      resolveStoredTheme({
        getItem: () => {
          throw new Error('Blocked');
        },
      })
    ).toBe('light');
    expect(resolveStoredTheme({ getItem: () => 'dark' })).toBe('dark');
    expect(resolveStoredTheme({ getItem: () => 'invalid' })).toBe('light');
  });

  it('toggles between Royal Light and Royal Dark, updates document attribute, and persists selection', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    service.toggleTheme();
    expect(service.theme()).toBe('dark');
    expect(service.isDark()).toBe(true);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('pih27-theme')).toBe('dark');

    service.setTheme('light');
    expect(service.theme()).toBe('light');
    expect(service.isDark()).toBe(false);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('pih27-theme')).toBe('light');
  });

  it('renders interactive theme toggle button immediately before Registration CTA in NavbarComponent', () => {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const actions = el.querySelector('.nav-actions')!;
    const toggleBtn = actions.querySelector('[data-testid="theme-toggle"]') as HTMLButtonElement;
    const ctaLink = actions.querySelector('.nav-cta') as HTMLAnchorElement;
    expect(toggleBtn).toBeTruthy();
    expect(ctaLink).toBeTruthy();
    expect(toggleBtn.nextElementSibling).toBe(ctaLink);
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');

    toggleBtn.click();
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('true');
  });
});
