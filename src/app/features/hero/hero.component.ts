import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  inject,
} from '@angular/core';
import {
  LucideAngularModule,
  ArrowRight,
  Calendar,
  MapPin,
  Trophy,
  ChevronDown,
  Shield,
  Users,
} from 'lucide-angular';
import { EVENT_CONFIG } from '../../core/config/event.config';
import { EventStateService } from '../../core/services/event-state.service';
import { LogoJourneyService } from '../../core/services/logo-journey.service';
import { ReducedMotionService } from '../../core/services/reduced-motion.service';
import { playHeroEntrance } from '../../shared/animations/gsap-utils';
import { CountdownComponent } from '../countdown/countdown.component';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [LucideAngularModule, CountdownComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
})
export class HeroComponent implements AfterViewInit, OnDestroy {
  private readonly ngZone = inject(NgZone);
  private readonly reducedMotion = inject(ReducedMotionService);
  readonly eventState = inject(EventStateService);
  readonly journeyService = inject(LogoJourneyService);
  readonly config = EVENT_CONFIG;

  readonly arrowIcon = ArrowRight;
  readonly calendarIcon = Calendar;
  readonly mapPinIcon = MapPin;
  readonly trophyIcon = Trophy;
  readonly chevronDownIcon = ChevronDown;
  readonly shieldIcon = Shield;
  readonly usersIcon = Users;

  readonly showFallbackLogo = computed(
    () => !this.journeyService.emblem3dActive() || !this.journeyService.emblemTextureReady()
  );

  readonly primaryCtaLabel = computed(() => {
    const state = this.eventState.lifecycleState();
    if (state === 'REGISTRATION_COMING_SOON') {
      return 'REGISTRATION OPENS 16 DEC';
    }
    return this.eventState.presentation().primaryCtaLabel;
  });

  readonly primaryCtaHref = computed(() => {
    const state = this.eventState.lifecycleState();
    if (state === 'REGISTRATION_COMING_SOON') {
      return '#registration';
    }
    return this.eventState.presentation().primaryCtaHref;
  });

  /** Centralized Hero pricing card state tied strictly to EventConfig & live availability. */
  readonly heroPricing = computed(() => {
    const reg = this.eventState.effectiveRegistrationConfig();
    const avail = reg.availability;
    const lifecycle = this.eventState.lifecycleState();
    const isUnavailable =
      !avail.registrationEnabled ||
      avail.registrationClosed ||
      lifecycle === 'REGISTRATION_CLOSED' ||
      lifecycle === 'EVENT_DAY' ||
      lifecycle === 'EVENT_LIVE' ||
      lifecycle === 'EVENT_COMPLETED';

    const showEarlyBird = !isUnavailable && avail.earlyBirdAvailable;
    return {
      isUnavailable,
      showEarlyBird,
      earlyBirdFeeInr: reg.earlyBirdFeeInr,
      regularFeeInr: reg.regularFeeInr,
      earlyBirdLimitTeams: reg.earlyBirdLimitTeams,
      savingsInr: Math.max(0, reg.regularFeeInr - reg.earlyBirdFeeInr),
    };
  });

  @ViewChild('eyebrowEl', { static: true })
  private eyebrowRef!: ElementRef<HTMLElement>;

  @ViewChild('titleEl', { static: true })
  private titleRef!: ElementRef<HTMLElement>;

  @ViewChild('taglineEl', { static: true })
  private taglineRef!: ElementRef<HTMLElement>;

  @ViewChild('metricsEl', { static: true })
  private metricsRef!: ElementRef<HTMLElement>;

  @ViewChild('actionsEl', { static: true })
  private actionsRef!: ElementRef<HTMLElement>;

  private entranceTimeline: gsap.core.Timeline | null = null;

  ngAfterViewInit(): void {
    const reduced = this.reducedMotion.prefersReducedMotion();

    this.ngZone.runOutsideAngular(() => {
      this.entranceTimeline = playHeroEntrance(
        {
          eyebrow: this.eyebrowRef.nativeElement,
          title: this.titleRef.nativeElement,
          tagline: this.taglineRef.nativeElement,
          metrics: this.metricsRef.nativeElement,
          actions: this.actionsRef.nativeElement,
        },
        reduced
      );
    });
  }

  ngOnDestroy(): void {
    this.entranceTimeline?.kill();
  }
}
