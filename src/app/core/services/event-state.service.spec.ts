import { EVENT_CONFIG } from '../config/event.config';
import {
  computeCountdownBreakdown,
  resolveLifecycleState,
  resolveRegistrationAvailability,
} from './event-state.service';

describe('EventStateService lifecycle & registration availability (Asia/Kolkata +05:30)', () => {
  it('returns REGISTRATION_COMING_SOON before 16 Dec 2026 00:00 IST', () => {
    const t = Date.parse('2026-12-15T01:04:13+05:30');
    expect(resolveLifecycleState(t, EVENT_CONFIG)).toBe('REGISTRATION_COMING_SOON');
  });

  it('returns REGISTRATION_OPEN at 16 Dec 2026 00:00 IST', () => {
    const t = Date.parse('2026-12-16T00:00:00+05:30');
    expect(resolveLifecycleState(t, EVENT_CONFIG)).toBe('REGISTRATION_OPEN');
  });

  it('returns REGISTRATION_CLOSED when closingTimestampIst has passed', () => {
    const customConfig = {
      ...EVENT_CONFIG,
      registration: {
        ...EVENT_CONFIG.registration,
        closingTimestampIst: '2027-01-31T23:59:59+05:30',
      },
    };
    const t = Date.parse('2027-02-01T10:00:00+05:30');
    expect(resolveLifecycleState(t, customConfig)).toBe('REGISTRATION_CLOSED');
  });

  it('uses 7:30 AM reporting check-in label on EVENT_DAY without breaking provisional 8:00 AM lifecycle timestamp', () => {
    const t = Date.parse('2027-02-06T06:30:00+05:30');
    expect(resolveLifecycleState(t, EVENT_CONFIG)).toBe('EVENT_DAY');
    expect(EVENT_CONFIG.reportingTimeDisplay).toBe('7:30 AM IST');
  });

  it('returns EVENT_LIVE on 6 Feb 2027 between 8:00 AM and 8:00 PM IST', () => {
    const t = Date.parse('2027-02-06T12:00:00+05:30');
    expect(resolveLifecycleState(t, EVENT_CONFIG)).toBe('EVENT_LIVE');
  });

  it('returns EVENT_COMPLETED at or after 6 Feb 2027 8:00 PM IST', () => {
    const t = Date.parse('2027-02-06T20:00:00+05:30');
    expect(resolveLifecycleState(t, EVENT_CONFIG)).toBe('EVENT_COMPLETED');
  });

  it('computes accurate countdown breakdown without negative values', () => {
    const now = Date.parse('2026-12-14T12:00:00+05:30');
    const target = Date.parse('2026-12-16T00:00:00+05:30');
    const breakdown = computeCountdownBreakdown(now, target);
    expect(breakdown.days).toBe(1);
    expect(breakdown.hours).toBe(12);
    expect(breakdown.minutes).toBe(0);
    expect(breakdown.seconds).toBe(0);

    const past = computeCountdownBreakdown(target + 5000, target);
    expect(past.totalMillisecondsRemaining).toBe(0);
    expect(past.days).toBe(0);
    expect(past.seconds).toBe(0);
  });

  it('keeps payment actions disabled before opening even if assets were configured', () => {
    const status = resolveRegistrationAvailability(
      'REGISTRATION_COMING_SOON',
      EVENT_CONFIG,
      { registrationEnabled: true, earlyBirdAvailable: true, regularAvailable: true, paymentAssetsReady: true },
      { googleFormUrl: '#test', paymentQrImageUrl: '#qr', upiRecipientName: 'PSVPEC' }
    );
    expect(status.anyCategorySelectable).toBe(false);
    expect(status.earlyBirdSelectable).toBe(false);
    expect(status.regularSelectable).toBe(false);
  });

  it('keeps payment actions disabled when official assets are missing during open window', () => {
    const status = resolveRegistrationAvailability('REGISTRATION_OPEN', EVENT_CONFIG);
    expect(status.isOpenWindow).toBe(true);
    expect(status.assetsReady).toBe(false);
    expect(status.anyCategorySelectable).toBe(false);
  });

  it('distinguishes early bird available vs closed when open and payment assets ready', () => {
    const bothOpen = resolveRegistrationAvailability(
      'REGISTRATION_OPEN',
      EVENT_CONFIG,
      { registrationEnabled: true, earlyBirdAvailable: true, regularAvailable: true, paymentAssetsReady: true },
      { googleFormUrl: '#form', paymentQrImageUrl: '#qr', upiRecipientName: 'PSVPEC' }
    );
    expect(bothOpen.earlyBirdSelectable).toBe(true);
    expect(bothOpen.regularSelectable).toBe(true);

    const earlyClosed = resolveRegistrationAvailability(
      'REGISTRATION_OPEN',
      EVENT_CONFIG,
      { registrationEnabled: true, earlyBirdAvailable: false, regularAvailable: true, paymentAssetsReady: true },
      { googleFormUrl: '#form', paymentQrImageUrl: '#qr', upiRecipientName: 'PSVPEC' }
    );
    expect(earlyClosed.earlyBirdSelectable).toBe(false);
    expect(earlyClosed.regularSelectable).toBe(true);

    const regClosed = resolveRegistrationAvailability(
      'REGISTRATION_OPEN',
      EVENT_CONFIG,
      { registrationClosed: true, earlyBirdAvailable: true, regularAvailable: true, paymentAssetsReady: true },
      { googleFormUrl: '#form', paymentQrImageUrl: '#qr', upiRecipientName: 'PSVPEC' }
    );
    expect(regClosed.anyCategorySelectable).toBe(false);
  });
});
