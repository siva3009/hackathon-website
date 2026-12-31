import { Injectable, OnDestroy, computed, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ReducedMotionService implements OnDestroy {
  private readonly mediaQuery: MediaQueryList | null;
  private readonly prefersReduced = signal<boolean>(false);
  private readonly isMobileSignal = signal<boolean>(false);
  private readonly listener: ((event: MediaQueryListEvent) => void) | null = null;
  private readonly resizeListener: (() => void) | null = null;

  readonly prefersReducedMotion = this.prefersReduced.asReadonly();
  readonly isCompactViewport = this.isMobileSignal.asReadonly();

  readonly effectiveParticleScale = computed<number>(() => {
    if (this.prefersReduced()) {
      return 0.2;
    }
    return this.isMobileSignal() ? 0.45 : 1;
  });

  constructor() {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.prefersReduced.set(this.mediaQuery.matches);
      this.listener = (event: MediaQueryListEvent) => {
        this.prefersReduced.set(event.matches);
      };
      this.mediaQuery.addEventListener('change', this.listener);

      const updateViewport = () => {
        this.isMobileSignal.set(window.innerWidth < 768);
      };
      updateViewport();
      this.resizeListener = updateViewport;
      window.addEventListener('resize', this.resizeListener, { passive: true });
    } else {
      this.mediaQuery = null;
    }
  }

  ngOnDestroy(): void {
    if (this.mediaQuery && this.listener) {
      this.mediaQuery.removeEventListener('change', this.listener);
    }
    if (typeof window !== 'undefined' && this.resizeListener) {
      window.removeEventListener('resize', this.resizeListener);
    }
  }
}
