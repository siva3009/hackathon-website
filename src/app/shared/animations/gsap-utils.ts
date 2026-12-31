import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let pluginsRegistered = false;

export function ensureGsapRegistered(): void {
  if (
    !pluginsRegistered &&
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    gsap.registerPlugin(ScrollTrigger);
    pluginsRegistered = true;
  }
}

export interface HeroRevealTargets {
  readonly eyebrow: HTMLElement;
  readonly title: HTMLElement;
  readonly tagline: HTMLElement;
  readonly metrics: HTMLElement;
  readonly actions: HTMLElement;
}

/**
 * Runs a single-pass entrance timeline for the Hero typography block.
 */
export function playHeroEntrance(
  targets: HeroRevealTargets,
  reducedMotion: boolean
): gsap.core.Timeline | null {
  ensureGsapRegistered();
  const ordered = [
    targets.eyebrow,
    targets.title,
    targets.tagline,
    targets.metrics,
    targets.actions,
  ];

  if (reducedMotion) {
    gsap.set(ordered, { opacity: 1, y: 0, clearProps: 'transform' });
    return null;
  }

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo(
    ordered,
    { opacity: 0, y: 22 },
    { opacity: 1, y: 0, duration: 0.65, stagger: 0.08, clearProps: 'transform' }
  );
  return tl;
}

export function bindHeroScrollPerspective(
  triggerEl: HTMLElement,
  reducedMotion: boolean,
  onProgress: (progress: number) => void
): ScrollTrigger | null {
  if (
    reducedMotion ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }
  ensureGsapRegistered();
  return ScrollTrigger.create({
    trigger: triggerEl,
    start: 'top top',
    end: 'bottom top',
    scrub: 0.4,
    onUpdate: (self) => {
      onProgress(self.progress);
    },
  });
}

/**
 * Lightweight one-shot scroll reveal for editorial & schedule sections.
 * Elements remain readable in the DOM even before scroll triggers fire.
 */
export function bindLightSectionReveal(
  triggerEl: HTMLElement,
  targets: HTMLElement[],
  reducedMotion: boolean
): gsap.core.Tween | null {
  if (
    reducedMotion ||
    targets.length === 0 ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }
  ensureGsapRegistered();
  return gsap.from(targets, {
    y: 14,
    duration: 0.5,
    stagger: 0.05,
    ease: 'power2.out',
    clearProps: 'transform',
    scrollTrigger: {
      trigger: triggerEl,
      start: 'top 86%',
      once: true,
    },
  });
}

/**
 * Generic scrub-based ScrollTrigger helper used solely by the two selective
 * 3D sections (Problem Domains & Prize Pool).
 */
export function bindSectionScrollScrub(
  triggerEl: HTMLElement,
  reducedMotion: boolean,
  onProgress: (progress: number) => void,
  start = 'top 78%',
  end = 'bottom 30%'
): ScrollTrigger | null {
  if (
    reducedMotion ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return null;
  }
  ensureGsapRegistered();
  return ScrollTrigger.create({
    trigger: triggerEl,
    start,
    end,
    scrub: 0.45,
    onUpdate: (self) => {
      onProgress(self.progress);
    },
  });
}
