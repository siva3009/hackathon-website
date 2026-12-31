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
import {
  LucideAngularModule,
  BrainCircuit,
  Network,
  HeartPulse,
  Compass,
  Cpu,
  LucideIconData,
} from 'lucide-angular';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { LogoJourneyService } from '../../core/services/logo-journey.service';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { ThemeService } from '../../core/services/theme.service';
import {
  bindLightSectionReveal,
  bindSectionScrollScrub,
} from '../../shared/animations/gsap-utils';
import { isWebGLAvailable } from '../../three-engine/utilities/webgl-capabilities';
import type { DomainVaultSceneController } from '../../three-engine/scenes/domain-vault.scene';

@Component({
  selector: 'app-domains',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './domains.component.html',
  styleUrl: './domains.component.scss',
})
export class DomainsComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  private readonly themeService = inject(ThemeService);
  readonly journeyService = inject(LogoJourneyService);

  constructor() {
    effect(() => {
      const mode = this.themeService.theme();
      this.vaultController?.setTheme(mode);
    });
  }
  readonly domains = EVENT_CONFIG.domains;
  readonly formattedCount = String(this.domains.length).padStart(2, '0');

  readonly webglActive = signal(false);

  private readonly iconMap: Record<string, LucideIconData> = {
    'ai-emerging': BrainCircuit,
    'iot-smart': Network,
    healthcare: HeartPulse,
    'open-innovation': Compass,
  };

  @ViewChild('domainsSection', { static: true })
  private domainsSectionRef!: ElementRef<HTMLElement>;

  @ViewChild('vaultHost', { static: true })
  private vaultHostRef!: ElementRef<HTMLDivElement>;

  private vaultController: DomainVaultSceneController | null = null;
  private scrubTrigger: ScrollTrigger | null = null;
  private revealTween: gsap.core.Tween | null = null;
  private lazyObserver: IntersectionObserver | null = null;
  private sceneInitialized = false;
  private destroyed = false;

  getIcon(domainId: string): LucideIconData {
    return this.iconMap[domainId] ?? Cpu;
  }

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();
    const isMobile = this.reducedMotion.isCompactViewport();

    this.ngZone.runOutsideAngular(() => {
      const cards = Array.from(
        this.domainsSectionRef.nativeElement.querySelectorAll<HTMLElement>('[data-domain-card]')
      );
      this.revealTween = bindLightSectionReveal(
        this.domainsSectionRef.nativeElement,
        cards,
        reduced
      );

      // Activate vault scrub after travelling logo completes Stage 05 handover
      this.scrubTrigger = bindSectionScrollScrub(
        this.domainsSectionRef.nativeElement,
        reduced || isMobile,
        (progress) => {
          this.vaultController?.setScrollProgress(progress);
        },
        'top 48%',
        'bottom 25%'
      );

      this.observeAndInitVault(reduced, isMobile);
    });
  }

  private observeAndInitVault(reduced: boolean, isMobile: boolean): void {
    if (typeof IntersectionObserver === 'undefined') {
      void this.initVaultScene(reduced, isMobile);
      return;
    }

    this.lazyObserver = new IntersectionObserver(
      (entries) => {
        if (!this.sceneInitialized && entries.some((e) => e.isIntersecting)) {
          this.sceneInitialized = true;
          this.lazyObserver?.disconnect();
          this.lazyObserver = null;
          void this.initVaultScene(reduced, isMobile);
        }
      },
      { rootMargin: '360px 0px' }
    );
    this.lazyObserver.observe(this.domainsSectionRef.nativeElement);
  }

  private async initVaultScene(
    reduced: boolean,
    isMobile: boolean
  ): Promise<void> {
    if (!isWebGLAvailable()) {
      this.ngZone.run(() => this.webglActive.set(false));
      return;
    }

    try {
      const { DomainVaultSceneController } = await import(
        '../../three-engine/scenes/domain-vault.scene'
      );
      if (this.destroyed) return;

      const ctrl = DomainVaultSceneController.create(
        this.vaultHostRef.nativeElement,
        isMobile,
        reduced,
        {
          onContextLost: () => this.ngZone.run(() => this.webglActive.set(false)),
          onContextRestored: () => this.ngZone.run(() => this.webglActive.set(true)),
        },
        this.themeService.theme()
      );

      this.vaultController = ctrl;
      this.ngZone.run(() => this.webglActive.set(true));
    } catch {
      this.ngZone.run(() => this.webglActive.set(false));
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.lazyObserver?.disconnect();
    this.scrubTrigger?.kill();
    this.revealTween?.scrollTrigger?.kill();
    this.revealTween?.kill();
    this.vaultController?.dispose();
    this.vaultController = null;
  }
}
