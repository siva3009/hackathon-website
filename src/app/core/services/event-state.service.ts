import { Injectable, OnDestroy, computed, isDevMode, signal } from '@angular/core';
import { EVENT_CONFIG } from '../config/event.config';
import {
  CountdownBreakdown,
  EventConfig,
  EventLifecycleState,
  RegistrationAvailabilityConfig,
} from '../models/event.model';

export interface LifecyclePresentation {
  readonly state: EventLifecycleState;
  readonly badgeLabel: string;
  readonly countdownHeading: string;
  readonly targetLabel: string;
  readonly primaryCtaLabel: string;
  readonly primaryCtaHref: string;
  readonly primaryCtaEnabled: boolean;
  readonly statusMessage: string;
}

export type RegistrationCategory = 'early_bird' | 'regular';

export interface EffectiveRegistrationStatus {
  readonly lifecycleState: EventLifecycleState;
  readonly isOpenWindow: boolean;
  readonly assetsReady: boolean;
  readonly earlyBirdSelectable: boolean;
  readonly regularSelectable: boolean;
  readonly anyCategorySelectable: boolean;
  readonly statusReason: string;
}

/**
 * Pure helper to determine the lifecycle state for a given epoch timestamp (ms)
 * against explicit Asia/Kolkata (+05:30) event milestones.
 */
export function resolveLifecycleState(
  nowMs: number,
  config: EventConfig = EVENT_CONFIG
): EventLifecycleState {
  const regOpenMs = Date.parse(config.timestamps.registrationOpenIst);
  const regCloseMs = config.registration.closingTimestampIst
    ? Date.parse(config.registration.closingTimestampIst)
    : null;
  const eventDayStartMs = Date.parse(config.timestamps.eventDayStartIst);
  const eventStartMs = Date.parse(config.timestamps.eventStartIst);
  const eventEndMs = Date.parse(config.timestamps.eventEndIst);

  if (nowMs < regOpenMs) {
    return 'REGISTRATION_COMING_SOON';
  }
  if (nowMs >= eventEndMs) {
    return 'EVENT_COMPLETED';
  }
  if (nowMs >= eventStartMs) {
    return 'EVENT_LIVE';
  }
  if (nowMs >= eventDayStartMs) {
    return 'EVENT_DAY';
  }
  if (
    config.registration.availability.registrationClosed ||
    (regCloseMs !== null && nowMs >= regCloseMs)
  ) {
    return 'REGISTRATION_CLOSED';
  }
  return 'REGISTRATION_OPEN';
}

/**
 * Computes organizer-controlled registration availability cleanly separated
 * from the calendar lifecycle state.
 */
export function resolveRegistrationAvailability(
  lifecycleState: EventLifecycleState,
  config: EventConfig = EVENT_CONFIG,
  availabilityOverride?: Partial<RegistrationAvailabilityConfig>,
  assetsOverride?: {
    googleFormUrl?: string | null;
    paymentQrImageUrl?: string | null;
    upiRecipientName?: string | null;
  }
): EffectiveRegistrationStatus {
  const avail: RegistrationAvailabilityConfig = {
    ...config.registration.availability,
    ...availabilityOverride,
  };

  const formUrl =
    assetsOverride?.googleFormUrl !== undefined
      ? assetsOverride.googleFormUrl
      : config.registration.googleFormUrl;
  const qrUrl =
    assetsOverride?.paymentQrImageUrl !== undefined
      ? assetsOverride.paymentQrImageUrl
      : config.registration.paymentQrImageUrl;
  const recipient =
    assetsOverride?.upiRecipientName !== undefined
      ? assetsOverride.upiRecipientName
      : config.registration.upiRecipientName;

  const assetsReady = Boolean(
    avail.paymentAssetsReady && formUrl && qrUrl && recipient
  );

  if (lifecycleState === 'REGISTRATION_COMING_SOON') {
    return {
      lifecycleState,
      isOpenWindow: false,
      assetsReady,
      earlyBirdSelectable: false,
      regularSelectable: false,
      anyCategorySelectable: false,
      statusReason: `Registration opens on ${config.registrationOpeningDateDisplay}. Payment actions remain unavailable until opening.`,
    };
  }

  if (
    lifecycleState === 'REGISTRATION_CLOSED' ||
    avail.registrationClosed ||
    !avail.registrationEnabled
  ) {
    return {
      lifecycleState:
        avail.registrationClosed || !avail.registrationEnabled
          ? 'REGISTRATION_CLOSED'
          : lifecycleState,
      isOpenWindow: false,
      assetsReady,
      earlyBirdSelectable: false,
      regularSelectable: false,
      anyCategorySelectable: false,
      statusReason: 'Registrations are currently closed by the organizing committee.',
    };
  }

  if (
    lifecycleState === 'EVENT_DAY' ||
    lifecycleState === 'EVENT_LIVE' ||
    lifecycleState === 'EVENT_COMPLETED'
  ) {
    return {
      lifecycleState,
      isOpenWindow: false,
      assetsReady,
      earlyBirdSelectable: false,
      regularSelectable: false,
      anyCategorySelectable: false,
      statusReason:
        lifecycleState === 'EVENT_COMPLETED'
          ? `${config.eventName} has concluded.`
          : `Registration window has ended for the ${config.eventDateDisplay} hackathon.`,
    };
  }

  if (!assetsReady) {
    return {
      lifecycleState,
      isOpenWindow: true,
      assetsReady: false,
      earlyBirdSelectable: false,
      regularSelectable: false,
      anyCategorySelectable: false,
      statusReason:
        'Official Google Form and organizer-approved UPI payment details are awaiting publication.',
    };
  }

  const earlyBirdSelectable = avail.earlyBirdAvailable;
  const regularSelectable = avail.regularAvailable;

  return {
    lifecycleState,
    isOpenWindow: true,
    assetsReady: true,
    earlyBirdSelectable,
    regularSelectable,
    anyCategorySelectable: earlyBirdSelectable || regularSelectable,
    statusReason:
      earlyBirdSelectable || regularSelectable
        ? 'Select your applicable team fee category below to view official UPI payment instructions and open the registration form.'
        : 'All registration categories are currently paused by the organizing committee.',
  };
}

/**
 * Computes a non-negative DD:HH:MM:SS breakdown toward a target epoch timestamp.
 */
export function computeCountdownBreakdown(
  nowMs: number,
  targetMs: number | null
): CountdownBreakdown {
  if (targetMs === null) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMillisecondsRemaining: 0,
    };
  }

  const diff = Math.max(0, targetMs - nowMs);
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalMillisecondsRemaining: diff,
  };
}

export interface DevPreviewOverrides {
  readonly googleFormUrl?: string | null;
  readonly paymentQrImageUrl?: string | null;
  readonly upiRecipientName?: string | null;
  readonly upiId?: string | null;
  readonly availability?: Partial<RegistrationAvailabilityConfig>;
}

@Injectable({
  providedIn: 'root',
})
export class EventStateService implements OnDestroy {
  readonly config = EVENT_CONFIG;

  private readonly nowMs = signal<number>(Date.now());
  private readonly overrideNowMs = signal<number | null>(null);
  private readonly devOverrides = signal<DevPreviewOverrides | null>(null);
  private readonly tickerId: ReturnType<typeof setInterval> | null;

  /** Effective current epoch time in ms (dev-mode testing overrides ignored in production). */
  readonly effectiveNowMs = computed<number>(
    () => (isDevMode() ? this.overrideNowMs() : null) ?? this.nowMs()
  );

  /** Effective registration config (allows dev-only verification without altering production). */
  readonly effectiveRegistrationConfig = computed(() => {
    const dev = isDevMode() ? this.devOverrides() : null;
    if (!dev) {
      return this.config.registration;
    }
    return {
      ...this.config.registration,
      googleFormUrl:
        dev.googleFormUrl !== undefined
          ? dev.googleFormUrl
          : this.config.registration.googleFormUrl,
      paymentQrImageUrl:
        dev.paymentQrImageUrl !== undefined
          ? dev.paymentQrImageUrl
          : this.config.registration.paymentQrImageUrl,
      upiRecipientName:
        dev.upiRecipientName !== undefined
          ? dev.upiRecipientName
          : this.config.registration.upiRecipientName,
      upiId:
        dev.upiId !== undefined ? dev.upiId : this.config.registration.upiId,
      availability: {
        ...this.config.registration.availability,
        ...dev.availability,
      },
    };
  });

  /** Current event lifecycle state computed in Asia/Kolkata (+05:30) time. */
  readonly lifecycleState = computed<EventLifecycleState>(() => {
    const reg = this.effectiveRegistrationConfig();
    const effectiveConfig: EventConfig = {
      ...this.config,
      registration: reg,
    };
    return resolveLifecycleState(this.effectiveNowMs(), effectiveConfig);
  });

  /** Organizer-controlled registration & payment readiness status. */
  readonly registrationStatus = computed<EffectiveRegistrationStatus>(() => {
    const reg = this.effectiveRegistrationConfig();
    return resolveRegistrationAvailability(
      this.lifecycleState(),
      this.config,
      reg.availability,
      {
        googleFormUrl: reg.googleFormUrl,
        paymentQrImageUrl: reg.paymentQrImageUrl,
        upiRecipientName: reg.upiRecipientName,
      }
    );
  });

  /** Whether official registration form & payment QR assets are published & approved. */
  readonly isRegistrationLiveReady = computed<boolean>(
    () => this.registrationStatus().assetsReady
  );

  /** Target timestamp (ms) relevant to the active lifecycle state. */
  readonly targetTimestampMs = computed<number | null>(() => {
    const state = this.lifecycleState();
    switch (state) {
      case 'REGISTRATION_COMING_SOON':
        return Date.parse(this.config.timestamps.registrationOpenIst);
      case 'REGISTRATION_OPEN':
      case 'REGISTRATION_CLOSED':
      case 'EVENT_DAY':
        return Date.parse(this.config.timestamps.eventStartIst);
      case 'EVENT_LIVE':
        return Date.parse(this.config.timestamps.eventEndIst);
      case 'EVENT_COMPLETED':
        return null;
    }
  });

  /** Live DD:HH:MM:SS breakdown toward the active lifecycle target. */
  readonly countdown = computed<CountdownBreakdown>(() =>
    computeCountdownBreakdown(this.effectiveNowMs(), this.targetTimestampMs())
  );

  /** Current formatted IST wall-clock readout. */
  readonly currentIstFormatted = computed<string>(() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: this.config.timezone,
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(new Date(this.effectiveNowMs()));
    } catch {
      return `${new Date(this.effectiveNowMs()).toISOString()} (IST +05:30)`;
    }
  });

  /** UI presentation tokens derived from the active lifecycle state. */
  readonly presentation = computed<LifecyclePresentation>(() => {
    const state = this.lifecycleState();
    const status = this.registrationStatus();

    switch (state) {
      case 'REGISTRATION_COMING_SOON':
        return {
          state,
          badgeLabel: 'REGISTRATION OPENS 16 DEC 2026',
          countdownHeading: 'Registration Opening Countdown',
          targetLabel: '16 December 2026',
          primaryCtaLabel: 'REGISTRATION OPENS DEC 16',
          primaryCtaHref: '#registration',
          primaryCtaEnabled: true,
          statusMessage:
            'Team registrations open on 16 December 2026. Review event rules, domains, and fee guidelines below.',
        };
      case 'REGISTRATION_OPEN':
        return {
          state,
          badgeLabel: status.anyCategorySelectable
            ? 'REGISTRATION OPEN'
            : 'REGISTRATION DETAILS PENDING',
          countdownHeading: 'Hackathon Launch Countdown',
          targetLabel: '06 February 2027 · 08:00 AM IST',
          primaryCtaLabel: status.anyCategorySelectable
            ? 'REGISTER NOW'
            : 'REGISTRATION DETAILS',
          primaryCtaHref: '#registration',
          primaryCtaEnabled: true,
          statusMessage: status.statusReason,
        };
      case 'REGISTRATION_CLOSED':
        return {
          state,
          badgeLabel: 'REGISTRATION CLOSED',
          countdownHeading: 'Hackathon Launch Countdown',
          targetLabel: '06 February 2027 · 08:00 AM IST',
          primaryCtaLabel: 'REGISTRATION CLOSED',
          primaryCtaHref: '#registration',
          primaryCtaEnabled: false,
          statusMessage:
            'Registrations have closed. Confirmed teams should review check-in instructions (7:30 AM IST) and the official hackathon agenda.',
        };
      case 'EVENT_DAY':
        return {
          state,
          badgeLabel: 'EVENT DAY · CHECK-IN BEGINS 7:30 AM IST',
          countdownHeading: 'Opening Whistle Countdown',
          targetLabel: '06 February 2027 · Check-In 7:30 AM IST',
          primaryCtaLabel: 'VIEW EVENT AGENDA',
          primaryCtaHref: '#agenda',
          primaryCtaEnabled: true,
          statusMessage:
            `Today is ${this.config.eventName} at ${this.config.institutionShort}. Check-in opens at ${this.config.reportingTimeDisplay} with valid college ID.`,
        };
      case 'EVENT_LIVE':
        return {
          state,
          badgeLabel: 'HACKATHON LIVE NOW',
          countdownHeading: '12-Hour Sprint Remaining',
          targetLabel: '06 February 2027 · 08:00 PM IST',
          primaryCtaLabel: 'VIEW LIVE SCHEDULE',
          primaryCtaHref: '#agenda',
          primaryCtaEnabled: true,
          statusMessage:
            `${this.config.eventName} is currently live on campus. Presentations & judging conclude at 8:00 PM IST.`,
        };
      case 'EVENT_COMPLETED':
        return {
          state,
          badgeLabel: 'EVENT COMPLETED',
          countdownHeading: `${this.config.eventName} Concluded`,
          targetLabel: 'Concluded 06 February 2027 · 08:00 PM IST',
          primaryCtaLabel: 'EVENT ARCHIVE',
          primaryCtaHref: '#about',
          primaryCtaEnabled: true,
          statusMessage:
            `${this.config.eventName} has concluded. Thank you to all participating teams, faculty, and organizers.`,
        };
    }
  });

  constructor() {
    if (typeof window !== 'undefined') {
      this.tickerId = setInterval(() => {
        this.nowMs.set(Date.now());
      }, 1000);
    } else {
      this.tickerId = null;
    }
  }

  /**
   * Dev-mode only clock override so production builds cannot bypass live
   * registration timing or availability restrictions.
   */
  setClockOverride(isoTimestampWithOffset: string | null): void {
    if (!isDevMode()) {
      return;
    }
    if (!isoTimestampWithOffset) {
      this.overrideNowMs.set(null);
      return;
    }
    const parsed = Date.parse(isoTimestampWithOffset);
    if (!Number.isNaN(parsed)) {
      this.overrideNowMs.set(parsed);
    }
  }

  /**
   * Dev-mode only availability/asset override for automated verification.
   */
  setDevPreviewOverrides(overrides: DevPreviewOverrides | null): void {
    if (!isDevMode()) {
      return;
    }
    this.devOverrides.set(overrides);
  }

  getGoogleFormUrlForCategory(category: RegistrationCategory): string | null {
    const reg = this.effectiveRegistrationConfig();
    if (category === 'early_bird') {
      return reg.earlyBirdFormUrl ?? reg.googleFormUrl;
    }
    return reg.regularFormUrl ?? reg.googleFormUrl;
  }

  ngOnDestroy(): void {
    if (this.tickerId !== null) {
      clearInterval(this.tickerId);
    }
  }
}
