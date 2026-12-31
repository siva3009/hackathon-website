import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';

export type RoyalThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'pih27-theme';

/**
 * Resolves the initial application theme safely without throwing if storage is blocked.
 * Defaults to Royal Light (`'light'`) when no saved preference exists.
 */
export function resolveStoredTheme(storage?: Pick<Storage, 'getItem'> | null): RoyalThemeMode {
  try {
    const saved = storage?.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in restricted/private environments
  }
  return 'light';
}

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  readonly theme = signal<RoyalThemeMode>(this.readInitialTheme());
  readonly isDark = computed<boolean>(() => this.theme() === 'dark');

  constructor() {
    this.applyDomTheme(this.theme());
  }

  setTheme(mode: RoyalThemeMode): void {
    this.theme.set(mode);
    this.applyDomTheme(mode);
    this.persistTheme(mode);
  }

  toggleTheme(): void {
    this.setTheme(this.theme() === 'dark' ? 'light' : 'dark');
  }

  systemPrefersDark(): boolean {
    try {
      return (
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      );
    } catch {
      return false;
    }
  }

  private readInitialTheme(): RoyalThemeMode {
    const attr = this.document?.documentElement?.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') {
      return attr;
    }
    const storage = typeof localStorage !== 'undefined' ? localStorage : null;
    return resolveStoredTheme(storage);
  }

  private applyDomTheme(mode: RoyalThemeMode): void {
    const root = this.document?.documentElement;
    if (!root) return;
    root.setAttribute('data-theme', mode);
    root.style.colorScheme = mode;
    const metaTheme = this.document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', mode === 'dark' ? '#080F1C' : '#F1F4F8');
    }
  }

  private persistTheme(mode: RoyalThemeMode): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      }
    } catch {
      // Ignore storage write errors when storage is disabled
    }
  }
}
