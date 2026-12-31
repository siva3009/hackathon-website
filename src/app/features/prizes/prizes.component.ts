import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  effect,
  inject,
  signal,
} from '@angular/core';
import { LucideAngularModule, Trophy, Award, Medal, Shield, BadgeCheck } from 'lucide-angular';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { ThemeService } from '../../core/services/theme.service';
import { bindSectionScrollScrub } from '../../shared/animations/gsap-utils';
import { isWebGLAvailable } from '../../three-engine/utilities/webgl-capabilities';
import type { PrizeTrophiesSceneController } from '../../three-engine/scenes/prize-trophies.scene';

@Component({
  selector: 'app-prizes',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './prizes.component.html',
  styleUrl: './prizes.component.scss',
})
export class PrizesComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  private readonly themeService = inject(ThemeService);
  readonly prizePool = EVENT_CONFIG.prizePool;

  constructor() {
    effect(() => {
      const mode = this.themeService.theme();
      this.sceneController?.setTheme(mode);
    });
  }

  readonly trophyIcon = Trophy;
  readonly awardIcon = Award;
  readonly medalIcon = Medal;
  readonly shieldIcon = Shield;
  readonly badgeCheckIcon = BadgeCheck;

  readonly webglActive = signal(false);
  readonly highlightActive = signal(false);

  @ViewChild('prizesSection', { static: true })
  private prizesSectionRef!: ElementRef<HTMLElement>;

  @ViewChild('trophiesHost', { static: true })
  private trophiesHostRef!: ElementRef<HTMLDivElement>;

  private sceneController: PrizeTrophiesSceneController | null = null;
  private scrubTrigger: ScrollTrigger | null = null;
  private lazyObserver: IntersectionObserver | null = null;
  private sceneInitialized = false;
  private destroyed = false;

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    const isMobile = this.reducedMotion.isCompactViewport();

    if (reduced || isMobile) {
      this.highlightActive.set(true);
    }

    this.ngZone.runOutsideAngular(() => {
      this.scrubTrigger = bindSectionScrollScrub(
        this.prizesSectionRef.nativeElement,
        reduced || isMobile,
        (progress) => {
          this.sceneController?.setScrollProgress(progress);
          const shouldHighlight = progress >= 0.62;
          if (shouldHighlight !== this.highlightActive()) {
            this.ngZone.run(() => this.highlightActive.set(shouldHighlight));
          }
        },
        'top 78%',
        'bottom 45%'
      );

      this.observeAndInitTrophies(reduced, isMobile);
    });
  }

  private observeAndInitTrophies(reduced: boolean, isMobile: boolean): void {
    if (typeof IntersectionObserver === 'undefined') {
      void this.initTrophiesScene(reduced, isMobile);
      return;
    }

    this.lazyObserver = new IntersectionObserver(
      (entries) => {
        if (!this.sceneInitialized && entries.some((e) => e.isIntersecting)) {
          this.sceneInitialized = true;
          this.lazyObserver?.disconnect();
          this.lazyObserver = null;
          void this.initTrophiesScene(reduced, isMobile);
        }
      },
      { rootMargin: '360px 0px' }
    );
    this.lazyObserver.observe(this.prizesSectionRef.nativeElement);
  }

  private async initTrophiesScene(
    reduced: boolean,
    isMobile: boolean
  ): Promise<void> {
    if (!isWebGLAvailable()) {
      this.ngZone.run(() => this.webglActive.set(false));
      return;
    }

    try {
      const { PrizeTrophiesSceneController } = await import(
        '../../three-engine/scenes/prize-trophies.scene'
      );
      if (this.destroyed) return;

      const ctrl = PrizeTrophiesSceneController.create(
        this.trophiesHostRef.nativeElement,
        isMobile,
        reduced,
        {
          onContextLost: () => this.ngZone.run(() => this.webglActive.set(false)),
          onContextRestored: () => this.ngZone.run(() => this.webglActive.set(true)),
        },
        this.themeService.theme()
      );

      this.sceneController = ctrl;
      this.ngZone.run(() => this.webglActive.set(true));
    } catch {
      this.ngZone.run(() => this.webglActive.set(false));
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.lazyObserver?.disconnect();
    this.scrubTrigger?.kill();
    this.sceneController?.dispose();
    this.sceneController = null;
  }
}
