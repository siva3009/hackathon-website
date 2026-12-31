import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  effect,
  inject,
} from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { LogoJourneyService } from '../../core/services/logo-journey.service';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { ThemeService } from '../../core/services/theme.service';
import { ensureGsapRegistered } from '../../shared/animations/gsap-utils';
import type {
  InnovationCoreSceneController,
  JourneyAnchorSnapshot,
  JourneyCanvasRect,
} from '../../three-engine/scenes/innovation-core.scene';
import { isWebGLAvailable } from '../../three-engine/utilities/webgl-capabilities';

@Component({
  selector: 'app-logo-journey',
  standalone: true,
  templateUrl: './logo-journey.component.html',
  styleUrl: './logo-journey.component.scss',
})
export class LogoJourneyComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  private readonly themeService = inject(ThemeService);
  readonly journeyService = inject(LogoJourneyService);

  @ViewChild('journeyBand', { static: true })
  private bandRef!: ElementRef<HTMLDivElement>;

  @ViewChild('webglHost', { static: true })
  private webglHostRef!: ElementRef<HTMLDivElement>;

  private sceneController: InnovationCoreSceneController | null = null;
  private scrollTrigger: ScrollTrigger | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private orientationListener: (() => void) | null = null;
  private travelScrollPx = 1200;
  private aboutProgress = 0.45;
  private destroyed = false;

  constructor() {
    effect(() => {
      const reduced = this.reducedMotion.prefersReducedMotion();
      if (reduced && this.sceneController) {
        this.teardown3d();
      }
    });
    effect(() => {
      const mode = this.themeService.theme();
      this.sceneController?.setTheme(mode);
    });
  }

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    if (reduced || !isWebGLAvailable()) {
      this.journeyService.setWebglState(false, false);
      return;
    }

    this.ngZone.runOutsideAngular(() => {
      this.observeAnchors();
      void this.initJourneyScene();
    });
  }

  private observeAnchors(): void {
    const band = this.bandRef.nativeElement;
    const recalculate = () => {
      if (this.destroyed) return;
      const snapshot = this.measureAnchors();
      this.sceneController?.updateAnchors(snapshot);
      ScrollTrigger.refresh();
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(recalculate);
      this.resizeObserver.observe(band);
      for (const selector of ['#hero', '#about', '#domains', '[data-logo-anchor="hero"]']) {
        const el = band.querySelector(selector);
        if (el) this.resizeObserver.observe(el);
      }
    }

    if (typeof window !== 'undefined') {
      const onOrientationOrResize = () => {
        if (!this.destroyed) recalculate();
      };
      this.orientationListener = onOrientationOrResize;
      window.addEventListener('orientationchange', onOrientationOrResize);
      window.addEventListener('resize', onOrientationOrResize, { passive: true });
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!this.destroyed) {
          requestAnimationFrame(() => recalculate());
        }
      });
    }
  }

  private measureAnchors(): JourneyAnchorSnapshot {
    const band = this.bandRef.nativeElement;
    const isCompact = window.innerWidth < 1024;

    // The stage is sticky at the top, so hero positions relative to the band equal viewport positions at rest
    const bandRect = band.getBoundingClientRect();
    const hostRect = this.webglHostRef.nativeElement.getBoundingClientRect();
    const canvasRect: JourneyCanvasRect = {
      left: 0,
      top: 0,
      width: hostRect.width || window.innerWidth,
      height: hostRect.height || window.innerHeight,
    };

    const heroRect = band
      .querySelector<HTMLElement>('[data-logo-anchor="hero"]')
      ?.getBoundingClientRect();
    const diameterPx = heroRect
      ? Math.max(168, Math.min(340, Math.min(heroRect.width, heroRect.height) * 0.94))
      : isCompact
        ? 200
        : 320;
    const xPx = heroRect
      ? heroRect.left - bandRect.left + heroRect.width / 2
      : canvasRect.width * (isCompact ? 0.5 : 0.72);
    const yPx = heroRect
      ? heroRect.top - bandRect.top + heroRect.height / 2
      : canvasRect.height * 0.48;

    // About and Problem Domains are met where their own navigation links would settle them
    const settledAt = (selector: string, fallback: number): number => {
      const section = band.querySelector<HTMLElement>(selector);
      if (!section) return fallback;
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 88;
      return section.getBoundingClientRect().top - bandRect.top - margin;
    };
    const aboutScroll = settledAt('#about', canvasRect.height * 0.8);
    const domainsScroll = settledAt('#domains', canvasRect.height * 1.7);
    this.travelScrollPx = Math.round(Math.max(600, domainsScroll - 8));
    this.aboutProgress = Math.max(0.2, Math.min(0.75, aboutScroll / this.travelScrollPx));

    // Left turn over the empty right part of the stat tiles, clear of the numbers and the About text
    const statsRect = isCompact
      ? undefined
      : band.querySelector<HTMLElement>('.about-stage-column')?.getBoundingClientRect();
    const aboutDiameter = statsRect
      ? Math.min(diameterPx * 0.8, statsRect.width * 0.5)
      : diameterPx * 0.6;
    const about = {
      xPx: statsRect
        ? statsRect.right - bandRect.left - aboutDiameter * 0.5 - 24
        : canvasRect.width * 0.24,
      yPx: canvasRect.height * (isCompact ? 0.4 : 0.5),
      diameterPx: aboutDiameter,
    };

    // Last dust settles in the free space to the right of the Problem Domains heading
    const domainsRow = isCompact
      ? undefined
      : band.querySelector<HTMLElement>('.domains-top-row')?.getBoundingClientRect();
    const domainsDiameter = diameterPx * (isCompact ? 0.5 : 0.6);
    const domains = {
      xPx: domainsRow
        ? domainsRow.right - bandRect.left - domainsDiameter * 0.75
        : canvasRect.width * 0.74,
      yPx: domainsRow
        ? domainsRow.top - bandRect.top + domainsRow.height / 2 - this.travelScrollPx
        : canvasRect.height * 0.36,
      diameterPx: domainsDiameter,
    };

    return {
      hero: { xPx, yPx, diameterPx },
      about,
      domains,
      aboutProgress: this.aboutProgress,
      travelScrollPx: this.travelScrollPx,
      canvasRect,
      isCompact,
    };
  }

  private async initJourneyScene(): Promise<void> {
    const logoUrl = EVENT_CONFIG.assets.officialLogoUrl;
    if (!logoUrl) {
      this.journeyService.setWebglState(false, false);
      return;
    }

    try {
      const { InnovationCoreSceneController } = await import(
        '../../three-engine/scenes/innovation-core.scene'
      );
      if (this.destroyed || this.reducedMotion.prefersReducedMotion()) return;

      const initialAnchors = this.measureAnchors();
      const ctrl = InnovationCoreSceneController.createIfSupported(
        this.webglHostRef.nativeElement,
        initialAnchors.isCompact,
        this.reducedMotion.prefersReducedMotion(),
        logoUrl,
        initialAnchors,
        {
          onTextureReady: () => {
            this.ngZone.run(() => {
              this.journeyService.setWebglState(true, true);
            });
          },
          onContextLost: () => {
            this.ngZone.run(() => {
              this.journeyService.setWebglState(false, false);
            });
          },
          onContextRestored: () => {
            this.ngZone.run(() => {
              this.journeyService.setWebglState(true, true);
            });
          },
        },
        this.themeService.theme()
      );

      if (!ctrl) {
        this.journeyService.setWebglState(false, false);
        return;
      }

      this.sceneController = ctrl;
      this.ngZone.run(() => {
        this.journeyService.setWebglState(true, this.journeyService.emblemTextureReady());
      });

      this.bindScrollJourney();
    } catch {
      this.ngZone.run(() => this.journeyService.setWebglState(false, false));
    }
  }

  private bindScrollJourney(): void {
    ensureGsapRegistered();
    this.scrollTrigger?.kill();

    const band = this.bandRef.nativeElement;
    this.scrollTrigger = ScrollTrigger.create({
      trigger: band,
      start: 'top top',
      end: () => `+=${this.travelScrollPx}`,
      scrub: 0.35,
      invalidateOnRefresh: true,
      onRefresh: () => {
        this.sceneController?.updateAnchors(this.measureAnchors());
      },
      onUpdate: (self) => this.applyProgress(self.progress),
    });

    // Apply immediate progress in case user loaded via anchor hash
    this.applyProgress(this.scrollTrigger.progress);
    gsap.ticker.lagSmoothing(500, 33);
  }

  private applyProgress(progress: number): void {
    this.sceneController?.setScrollProgress(progress);
    // Lets the glow in the hero fade out as the logo leaves it
    this.bandRef.nativeElement.style.setProperty(
      '--logo-dissolve',
      Math.min(1, (progress / this.aboutProgress) * 2).toFixed(3)
    );
  }

  private teardown3d(): void {
    this.bandRef.nativeElement.style.removeProperty('--logo-dissolve');
    this.scrollTrigger?.kill();
    this.scrollTrigger = null;
    this.sceneController?.dispose();
    this.sceneController = null;
    this.journeyService.setWebglState(false, false);
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.resizeObserver?.disconnect();
    if (this.orientationListener && typeof window !== 'undefined') {
      window.removeEventListener('orientationchange', this.orientationListener);
      window.removeEventListener('resize', this.orientationListener);
    }
    this.teardown3d();
  }
}
