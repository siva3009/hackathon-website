export type EventLifecycleState =
  | 'REGISTRATION_COMING_SOON'
  | 'REGISTRATION_OPEN'
  | 'REGISTRATION_CLOSED'
  | 'EVENT_DAY'
  | 'EVENT_LIVE'
  | 'EVENT_COMPLETED';

export type AnimationQuality = 'high' | 'balanced' | 'reduced';

export interface ProblemDomain {
  readonly id: string;
  readonly code: string;
  readonly number: string;
  readonly title: string;
  readonly summary: string;
  readonly visualMotif: string;
  readonly keywords: readonly string[];
}

export interface PrizeTier {
  readonly rank: 1 | 2 | 3;
  readonly label: string;
  readonly amountInr: number;
  readonly formattedAmount: string;
  readonly subtitle: string;
}

export interface AgendaItem {
  readonly id: string;
  readonly timeRange: string;
  readonly title: string;
  readonly description: string;
  readonly phase: 'checkin' | 'hacking' | 'break' | 'judging';
}

export interface ImportantDateItem {
  readonly id: string;
  readonly label: string;
  readonly displayDate: string;
  readonly isoTimestamp: string | null;
  readonly statusNote: string;
}

export interface ConvenerContact {
  readonly name: string;
  readonly role: string;
  readonly department: string;
  readonly photoUrl?: string | null;
}

export interface CoordinatorContact {
  readonly name: string;
  readonly role: string;
  readonly department: string;
  readonly photoUrl?: string | null;
  readonly phone: string | null;
  readonly contactChannel?: string | null;
}

export interface SocialLinkItem {
  readonly id: 'website' | 'instagram';
  readonly label: string;
  readonly handle?: string;
  readonly url: string;
}

export interface PlatformListing {
  readonly id: 'unstop' | 'knowafest' | 'hackathon-radar';
  readonly label: string;
  readonly url: string | null;
}

export interface BenefitInclusionItem {
  readonly id: 'kit' | 'lunch' | 'certificate';
  readonly title: string;
  readonly description: string;
}

export interface SponsorItem {
  readonly name: string;
  readonly category?: string;
  readonly logoUrl: string;
  readonly websiteUrl?: string;
}

export interface GalleryPhoto {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
  readonly editionLabel?: string;
}

export interface ResourceDocument {
  readonly id: string;
  readonly title: string;
  readonly category: string;
  readonly description: string;
  readonly url: string;
  readonly downloadable: boolean;
}

export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

export interface SectionVisibilityConfig {
  readonly about: boolean;
  readonly vision: boolean;
  readonly domains: boolean;
  readonly prizes: boolean;
  readonly registration: boolean;
  readonly timeline: boolean;
  readonly agenda: boolean;
  readonly eligibility: boolean;
  readonly benefits: boolean;
  readonly gallery: boolean;
  readonly resources: boolean;
  readonly conveners: boolean;
  readonly staffCoordinators: boolean;
  readonly studentCoordinators: boolean;
  readonly sponsors: boolean;
  readonly faq: boolean;
  readonly contact: boolean;
}

export interface RegistrationAvailabilityConfig {
  /** Master organizer toggle allowing registrations during the open window. */
  readonly registrationEnabled: boolean;
  /** Organizer toggle enabling the ₹699 early bird tier (first 25 teams). */
  readonly earlyBirdAvailable: boolean;
  /** Organizer toggle enabling the ₹899 normal registration tier (26th team onwards). */
  readonly regularAvailable: boolean;
  /** Explicit organizer override to close registrations manually. */
  readonly registrationClosed: boolean;
  /** Explicit organizer confirmation that payment QR & recipient details are approved. */
  readonly paymentAssetsReady: boolean;
}

export interface RegistrationConfig {
  readonly earlyBirdFeeInr: number;
  readonly earlyBirdLimitTeams: number;
  readonly regularFeeInr: number;
  readonly teamSizeMin: number;
  readonly teamSizeMax: number;
  readonly modeLabel: string;
  readonly paymentModeLabel: string;
  readonly inclusionsSummary: readonly string[];
  readonly availability: RegistrationAvailabilityConfig;
  /** Provisional flag reminding organizers to verify fees before public launch. */
  readonly pricingPendingVerification: boolean;
  /** Official Google Form URL (null until published by organizers). */
  readonly googleFormUrl: string | null;
  /** Optional approved prefilled Google Form URL for Early Bird tier. */
  readonly earlyBirdFormUrl: string | null;
  /** Optional approved prefilled Google Form URL for Normal Registration tier. */
  readonly regularFormUrl: string | null;
  /** Official UPI QR image path under public/ (null until provided by organizers). */
  readonly paymentQrImageUrl: string | null;
  /** Official organizer-approved UPI recipient name (null until provided). */
  readonly upiRecipientName: string | null;
  /** Official organizer-approved UPI ID (null until provided by organizers). */
  readonly upiId: string | null;
  /** Verified step-by-step instructions displayed alongside approved payment assets. */
  readonly paymentInstructions: readonly string[];
  /** Explicit ISO timestamp with +05:30 offset, or null if not yet announced. */
  readonly closingTimestampIst: string | null;
  /**
   * Only set when backed by an authorized, reliable live data feed.
   * Keep null to prevent artificial scarcity counters.
   */
  readonly authorizedLiveTeamCount: number | null;
}

export interface EventConfig {
  readonly eventName: string;
  readonly shortName: string;
  readonly eventCategory: string;
  readonly internalCodename: string;
  readonly institution: string;
  readonly institutionShort: string;
  readonly institutionWebsiteUrl: string;
  readonly officialEventWebsiteUrl: string;
  readonly organizerDepartmentsShort: string;
  readonly organizers: readonly string[];
  readonly tagline: string;
  readonly taglineIsProvisional: boolean;
  readonly expectedParticipationDisplay: string;
  readonly timezone: 'Asia/Kolkata';
  readonly timezoneOffset: '+05:30';
  readonly eventDateDisplay: string;
  readonly eventDurationDisplay: string;
  readonly reportingTimeDisplay: string;
  readonly scheduleSpanDisplay: string;
  readonly eventTimeDisplay: string;
  readonly registrationOpeningDateDisplay: string;
  readonly registrationOpeningTimeIsProvisionalMidnight: boolean;
  readonly timestamps: {
    readonly registrationOpenIst: string;
    readonly eventDayStartIst: string;
    readonly eventStartIst: string;
    readonly eventEndIst: string;
  };
  readonly venue: {
    readonly name: string;
    readonly shortName: string;
    readonly addressLine: string;
    readonly cityStatePin: string;
    readonly fullAddress: string;
    readonly mapsEmbedUrl: string;
    readonly mapsLinkUrl: string;
  };
  readonly prizePool: {
    readonly headline: string;
    readonly totalCashNote: string;
    readonly specialAwardsNote: string;
    readonly participationCertificateNote: string;
    readonly tiers: readonly PrizeTier[];
  };
  readonly registration: RegistrationConfig;
  readonly domains: readonly ProblemDomain[];
  readonly agenda: readonly AgendaItem[];
  readonly eligibility: readonly string[];
  readonly rules: readonly string[];
  readonly pptTemplateNote: string;
  readonly pptTemplateUrl: string | null;
  readonly benefitsIncluded: readonly BenefitInclusionItem[];
  readonly benefitHighlights: readonly string[];
  readonly importantDates: readonly ImportantDateItem[];
  readonly assets: {
    readonly officialLogoUrl: string | null;
    readonly officialLogoSmallUrl: string | null;
    readonly officialLogoHeroSrcset: string | null;
    readonly officialLogoAlt: string;
    readonly officialLogoYearNote: string | null;
    readonly brochureUrl: string | null;
    readonly resources: readonly ResourceDocument[];
    readonly galleryImages: readonly GalleryPhoto[];
  };
  readonly contacts: {
    readonly officialEmail: string;
    readonly instagramHandle: string;
    readonly instagramUrl: string;
    readonly conveners: readonly ConvenerContact[];
    readonly staffCoordinators: readonly CoordinatorContact[];
    readonly studentCoordinators: readonly CoordinatorContact[];
    readonly socialLinks: readonly SocialLinkItem[];
    readonly platformListings: readonly PlatformListing[];
  };
  readonly sponsors: readonly SponsorItem[];
  readonly faq: readonly FaqItem[];
  readonly sectionVisibility: SectionVisibilityConfig;
  readonly animationQuality: AnimationQuality;
}

export interface CountdownBreakdown {
  readonly days: number;
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  readonly totalMillisecondsRemaining: number;
}
