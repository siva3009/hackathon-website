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
  private scrollEndPx = 1280;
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
      for (const selector of ['#hero', '#about', '#domains', '[data-logo-anchor="about"]']) {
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
    const hostEl = this.webglHostRef.nativeElement;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const isCompact = vw < 1024;

    const headerEl = typeof document !== 'undefined' ? document.querySelector<HTMLElement>('header.site-header') : null;
    const navOffset = headerEl ? Math.round(headerEl.getBoundingClientRect().height + 6) : 82;

    const canvasEl = hostEl.querySelector<HTMLElement>('canvas') ?? hostEl;
    const rawCanvasRect = canvasEl.getBoundingClientRect();
    const useMeasuredCanvasRect =
      rawCanvasRect.width > 100 &&
      rawCanvasRect.height > 100 &&
      rawCanvasRect.top >= -4 &&
      rawCanvasRect.top <= navOffset;
    const canvasRect: JourneyCanvasRect = useMeasuredCanvasRect
      ? {
          left: rawCanvasRect.left,
          top: rawCanvasRect.top,
          width: rawCanvasRect.width,
          height: rawCanvasRect.height,
        }
      : { left: 0, top: 0, width: vw, height: vh };

    const heroAnchor = band.querySelector<HTMLElement>('[data-logo-anchor="hero"]');
    const aboutSection = band.querySelector<HTMLElement>('#about');
    const aboutAnchor = band.querySelector<HTMLElement>('[data-logo-anchor="about"]');
    const domainsAnchor = band.querySelector<HTMLElement>('[data-logo-anchor="domains"]');
    const domainsSection = band.querySelector<HTMLElement>('#domains');

    const bandDocTop = band.getBoundingClientRect().top + scrollY;
    const domainsDocTop = domainsSection
      ? domainsSection.getBoundingClientRect().top + scrollY
      : bandDocTop + vh * 1.8;
    this.scrollEndPx = Math.max(580, Math.round(domainsDocTop - bandDocTop - vh * 0.14));

    const heroRect = heroAnchor?.getBoundingClientRect();
    const heroDiameter = heroRect
      ? Math.max(168, Math.min(340, Math.min(heroRect.width, heroRect.height) * 0.94))
      : isCompact
        ? 200
        : 320;
    const heroDocCenterY = heroRect ? heroRect.top + scrollY + heroRect.height / 2 : bandDocTop + vh * 0.48;
    const heroXPx = heroRect ? heroRect.left + heroRect.width / 2 : isCompact ? vw * 0.5 : vw * 0.72;
    const heroYPx = Math.max(navOffset + heroDiameter * 0.5 + 4, heroDocCenterY - bandDocTop);

    const aboutRect = aboutAnchor?.getBoundingClientRect();
    const aboutDiameter = isCompact
      ? Math.max(148, heroDiameter * 0.76)
      : Math.max(210, Math.min(286, heroDiameter * 0.84));
    const aboutSectionDocTop = aboutSection
      ? aboutSection.getBoundingClientRect().top + scrollY
      : bandDocTop + vh * 0.82;
    const scrollMarginTop =
      aboutSection && typeof getComputedStyle !== 'undefined'
        ? parseFloat(getComputedStyle(aboutSection).scrollMarginTop || '88') || 88
        : 88;
    const aboutNavScrollY = Math.max(bandDocTop + 40, Math.round(aboutSectionDocTop - scrollMarginTop));
    const aboutProgress = Math.max(
      0.36,
      Math.min(0.76, (aboutNavScrollY - bandDocTop) / this.scrollEndPx)
    );
    const aboutSettledScrollY = bandDocTop + aboutProgress * this.scrollEndPx;
    const aboutDocCenterY =
      aboutRect && aboutRect.height > 20
        ? aboutRect.top + scrollY + aboutRect.height / 2
        : aboutSectionDocTop + 190;
    const aboutXPx =
      aboutRect && aboutRect.width > 40 && !isCompact
        ? aboutRect.left + aboutRect.width / 2
        : vw * 0.5;
    const aboutYPx =
      aboutRect && aboutRect.height > 20
        ? aboutDocCenterY - aboutSettledScrollY
        : vh * 0.4;

    const domRect = domainsAnchor?.getBoundingClientRect();
    const domainsDiameter = isCompact
      ? Math.max(120, heroDiameter * 0.62)
      : Math.max(160, Math.min(210, heroDiameter * 0.62));
    const domainsDocCenterY = domRect
      ? domRect.top + scrollY + domRect.height / 2
      : domainsDocTop + 130;
    const domainsScrollY = bandDocTop + 0.91 * this.scrollEndPx;
    const domainsXPx =
      domRect && domRect.width > 40 && !isCompact
        ? domRect.left + domRect.width / 2
        : isCompact
          ? vw * 0.5
          : vw * 0.74;
    const domainsYPx = isCompact
      ? Math.max(navOffset + domainsDiameter * 0.5 + 8, vh * 0.24)
      : Math.max(
          navOffset + domainsDiameter * 0.5 + 6,
          Math.min(vh - domainsDiameter * 0.5 - 12, domainsDocCenterY - domainsScrollY)
        );

    return {
      hero: { xPx: heroXPx, yPx: heroYPx, diameterPx: heroDiameter },
      about: { xPx: aboutXPx, yPx: aboutYPx, diameterPx: aboutDiameter },
      domains: { xPx: domainsXPx, yPx: domainsYPx, diameterPx: domainsDiameter },
      aboutProgress,
      canvasRect,
      viewportWidth: vw,
      viewportHeight: vh,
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
      end: () => `+=${this.scrollEndPx}`,
      scrub: 0.35,
      invalidateOnRefresh: true,
      onRefresh: () => {
        this.sceneController?.updateAnchors(this.measureAnchors());
      },
      onUpdate: (self) => {
        this.sceneController?.setScrollProgress(self.progress);
      },
    });

    // Apply immediate progress in case user loaded via anchor hash
    this.sceneController?.setScrollProgress(this.scrollTrigger.progress);
    gsap.ticker.lagSmoothing(500, 33);
  }

  private teardown3d(): void {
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
