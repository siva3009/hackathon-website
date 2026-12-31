import { EventConfig } from '../models/event.model';

/**
 * Centralized event configuration for Prince iSolve Hack'27.
 * All public dates, fees, availability toggles, organizer assets, FAQs,
 * contacts, and section visibility flags live here as the single source of truth.
 *
 * IMPORTANT:
 * - Static Angular configuration cannot securely enforce a 25-team early bird limit;
 *   organizers must confirm applicable fees and early bird eligibility before payment
 *   and update `earlyBirdAvailable: false` before rebuilding/publishing.
 * - Registration Google Form URL, UPI QR image, recipient name, UPI ID, closing date,
 *   and official PPT template URL remain null until supplied by the organizing committee.
 * - Provisional 8:00 AM event lifecycle start timestamp is retained pending organizer
 *   confirmation; participant reporting/check-in begins at 7:30 AM IST.
 */
export const EVENT_CONFIG: EventConfig = {
  eventName: "Prince iSolve Hack'27",
  shortName: "iSolve Hack'27",
  eventCategory: 'National Level 12 Hours Hackathon',
  internalCodename: 'PROJECT ROYAL DOOMSDAY',
  institution: 'Prince Shri Venkateshwara Padmavathy Engineering College',
  institutionShort: 'PSVPEC',
  institutionWebsiteUrl: 'https://psvpec.in/',
  officialEventWebsiteUrl: 'https://www.psvpec.in/princeisolvehack/',
  organizerDepartmentsShort: 'ECE × EEE × MECH',
  organizers: [
    'Department of Electronics and Communication Engineering (ECE)',
    'Department of Electrical and Electronics Engineering (EEE)',
    'Department of Mechanical Engineering (MECH)',
  ],
  tagline: 'ENGINEER THE IMPOSSIBLE',
  taglineIsProvisional: true,
  expectedParticipationDisplay: '150–200 expected participants',
  timezone: 'Asia/Kolkata',
  timezoneOffset: '+05:30',
  eventDateDisplay: '06 February 2027',
  eventDurationDisplay: 'National Level 12 Hours Hackathon',
  reportingTimeDisplay: '7:30 AM IST',
  scheduleSpanDisplay: '7:30 AM – 8:00 PM IST',
  eventTimeDisplay: 'Check-In 7:30 AM · Schedule 7:30 AM – 8:00 PM IST',
  registrationOpeningDateDisplay: '16 December 2026',
  registrationOpeningTimeIsProvisionalMidnight: true,
  timestamps: {
    // Provisional midnight IST default on 16 Dec 2026; adjust hour when confirmed.
    registrationOpenIst: '2026-12-16T00:00:00+05:30',
    eventDayStartIst: '2027-02-06T00:00:00+05:30',
    // Provisional 8:00 AM lifecycle start retained pending organizer confirmation;
    // participant reporting/check-in starts at 7:30 AM IST.
    eventStartIst: '2027-02-06T08:00:00+05:30',
    eventEndIst: '2027-02-06T20:00:00+05:30',
  },
  venue: {
    name: 'Prince Shri Venkateshwara Padmavathy Engineering College',
    shortName: 'PSVPEC',
    addressLine: 'Mambakkam–Medavakkam Main Road, Ponmar',
    cityStatePin: 'Chennai, Tamil Nadu – 600127',
    fullAddress:
      'Prince Shri Venkateshwara Padmavathy Engineering College (PSVPEC), Mambakkam–Medavakkam Main Road, Ponmar, Chennai, Tamil Nadu – 600127.',
    mapsEmbedUrl:
      'https://www.google.com/maps?q=Prince%20Shri%20Venkateshwara%20Padmavathy%20Engineering%20College%2C%20Ponmar%2C%20Chennai%20600127&output=embed',
    mapsLinkUrl:
      'https://www.google.com/maps/search/?api=1&query=Prince+Shri+Venkateshwara+Padmavathy+Engineering+College+Ponmar+Chennai+600127',
  },
  prizePool: {
    headline: '₹30,000+ PRIZE POOL',
    totalCashNote: 'Total Cash Prizes: ₹30,000',
    specialAwardsNote:
      'Shields for special award recipients. Overall cash prize winners are excluded from these special awards.',
    participationCertificateNote:
      'Participation e-certificates will be provided for all participants.',
    tiers: [
      {
        rank: 1,
        label: 'First Prize',
        amountInr: 15000,
        formattedAmount: '₹15,000',
        subtitle: 'Overall',
      },
      {
        rank: 2,
        label: 'Second Prize',
        amountInr: 10000,
        formattedAmount: '₹10,000',
        subtitle: 'Overall',
      },
      {
        rank: 3,
        label: 'Third Prize',
        amountInr: 5000,
        formattedAmount: '₹5,000',
        subtitle: 'Overall',
      },
    ],
  },
  registration: {
    earlyBirdFeeInr: 699,
    earlyBirdLimitTeams: 25,
    regularFeeInr: 899,
    teamSizeMin: 2,
    teamSizeMax: 4,
    modeLabel: 'Direct registration through official Google Forms',
    paymentModeLabel: 'Official organizer-approved UPI QR code',
    inclusionsSummary: [
      'Team size of 2–4 participants (same college)',
      'Registration kit included',
      'Lunch included',
      'Participation e-certificate for every participant',
      'Full hackathon participation (check-in 7:30 AM IST)',
    ],
    availability: {
      registrationEnabled: true,
      earlyBirdAvailable: true,
      regularAvailable: true,
      registrationClosed: false,
      paymentAssetsReady: false,
    },
    pricingPendingVerification: false,
    googleFormUrl: null,
    earlyBirdFormUrl: null,
    regularFormUrl: null,
    paymentQrImageUrl: null,
    upiRecipientName: null,
    upiId: null,
    paymentInstructions: [
      'Confirm the applicable per-team fee category with the organizers before payment (Early Bird ₹699 for the first 25 qualifying teams, or Normal Registration ₹899 from the 26th team onwards).',
      'Ensure all 2–4 members belong to the same college and prepare your presentation using the prescribed official PPT template once published.',
      'Scan the official organizer-approved UPI QR code shown in the payment panel to pay once per team.',
      'Capture the UPI transaction reference/receipt and submit all team details through the official Google Form for organizer verification.',
    ],
    closingTimestampIst: null,
    authorizedLiveTeamCount: null,
  },
  domains: [
    {
      id: 'ai-emerging',
      code: 'DOM-01',
      number: '01',
      title: 'AI & Emerging Technologies',
      summary:
        'Explore artificial intelligence, machine learning and emerging technological solutions for real-world challenges.',
      visualMotif: 'Adaptive neural inference core and algorithmic compute lattice',
      keywords: ['Artificial Intelligence', 'Machine Learning', 'Emerging Tech'],
    },
    {
      id: 'iot-smart',
      code: 'DOM-02',
      number: '02',
      title: 'IoT & Smart Systems',
      summary:
        'Develop connected devices, intelligent automation and smart engineering systems.',
      visualMotif: 'Interconnected embedded nodes and intelligent control fabric',
      keywords: ['Connected Devices', 'Automation', 'Smart Systems'],
    },
    {
      id: 'healthcare',
      code: 'DOM-03',
      number: '03',
      title: 'Healthcare Tech',
      summary:
        'Create technology-driven solutions that improve healthcare, accessibility and well-being.',
      visualMotif: 'Assistive diagnostic architecture and patient-centered telemetry',
      keywords: ['Healthcare', 'Accessibility', 'Well-Being'],
    },
    {
      id: 'open-innovation',
      code: 'DOM-04',
      number: '04',
      title: 'Open Innovation',
      summary:
        'Develop original multidisciplinary solutions addressing meaningful real-world problems.',
      visualMotif: 'Cross-disciplinary engineering synthesis chamber',
      keywords: ['Multidisciplinary', 'Original Build', 'Real-World Impact'],
    },
  ],
  agenda: [
    {
      id: 'checkin',
      timeRange: '7:30 AM – 8:30 AM',
      title: 'Registration & Check-In',
      description: 'Reporting starts at 7:30 AM IST. Team verification, valid college ID check, and registration kit distribution.',
      phase: 'checkin',
    },
    {
      id: 'opening',
      timeRange: '8:30 AM – 9:00 AM',
      title: 'Opening Ceremony',
      description: 'Inaugural address by institutional leadership and official rules briefing.',
      phase: 'checkin',
    },
    {
      id: 'setup',
      timeRange: '9:00 AM – 9:30 AM',
      title: 'Team Settling & Setup',
      description: 'Workstation allocation, power verification, and development environment initialization.',
      phase: 'checkin',
    },
    {
      id: 'hack-1',
      timeRange: '9:30 AM – 1:00 PM',
      title: 'Hacking Phase 1',
      description: 'Solution architecture, prototyping, and primary engineering sprint.',
      phase: 'hacking',
    },
    {
      id: 'lunch',
      timeRange: '1:00 PM – 1:45 PM',
      title: 'Lunch Break',
      description: 'Lunch provided for every registered participant.',
      phase: 'break',
    },
    {
      id: 'hack-2',
      timeRange: '1:45 PM – 5:00 PM',
      title: 'Hacking Phase 2',
      description: 'System integration, testing, and hardware-software validation.',
      phase: 'hacking',
    },
    {
      id: 'tea',
      timeRange: '5:00 PM – 5:15 PM',
      title: 'Tea / Snack Break',
      description: 'Scheduled break before the final development sprint.',
      phase: 'break',
    },
    {
      id: 'sprint',
      timeRange: '5:15 PM – 6:30 PM',
      title: 'Final Development Sprint',
      description: 'Prototype polish, prescribed PPT alignment, and demo readiness.',
      phase: 'hacking',
    },
    {
      id: 'submissions',
      timeRange: '6:30 PM – 7:30 PM',
      title: 'Project Submission & Presentations',
      description: 'Final project submission and live technical demonstrations before the judging panel.',
      phase: 'judging',
    },
    {
      id: 'judging',
      timeRange: '7:30 PM – 8:00 PM',
      title: 'Judging & Results',
      description: 'Final evaluation, overall cash prize & special award shield announcements.',
      phase: 'judging',
    },
  ],
  eligibility: [
    'All undergraduate (UG) and postgraduate (PG) students are eligible to participate.',
    'National-level event: eligible teams from colleges across India may participate independently.',
    'Team size must be a minimum of 2 and a maximum of 4 participants.',
    'Participants from different colleges cannot form a combined team — all members of a team must belong to the same college.',
  ],
  rules: [
    'Participants must follow the prescribed PPT template.',
    'Inter-college teams are not allowed. All members of a team must belong to the same college.',
    'Every participant must carry a valid college ID card.',
    'Participants must be available for the entire duration of the hackathon.',
  ],
  pptTemplateNote:
    'Registration is direct with no pre-registration shortlisting or selection round. The downloadable official PPT template will be published here once supplied by the organizing committee.',
  pptTemplateUrl: null,
  benefitsIncluded: [
    {
      id: 'kit',
      title: 'Registration Kit',
      description: 'Provided to every registered participant during morning check-in.',
    },
    {
      id: 'lunch',
      title: 'Lunch',
      description: 'Scheduled lunch included during the 1:00 PM – 1:45 PM break.',
    },
    {
      id: 'certificate',
      title: 'Participation E-Certificate',
      description: 'Official participation e-certificate issued to every participant.',
    },
  ],
  benefitHighlights: [
    'National-level hackathon experience',
    'Team-based innovation',
    'Competitive prize opportunities',
  ],
  importantDates: [
    {
      id: 'reg-open',
      label: 'Registration Opens',
      displayDate: '16 December 2026',
      isoTimestamp: '2026-12-16T00:00:00+05:30',
      statusNote: 'Direct team registration opens via official Google Forms.',
    },
    {
      id: 'reg-close',
      label: 'Registration Closes',
      displayDate: 'To Be Announced',
      isoTimestamp: null,
      statusNote: 'Awaiting official closing date confirmation from organizers.',
    },
    {
      id: 'event-day',
      label: 'Hackathon Day',
      displayDate: '06 February 2027 · Check-In 7:30 AM IST',
      isoTimestamp: '2027-02-06T08:00:00+05:30',
      statusNote: 'Full participant schedule runs 7:30 AM – 8:00 PM IST at PSVPEC.',
    },
  ],
  assets: {
    officialLogoUrl: 'logos/prince-isolve-official.webp',
    officialLogoSmallUrl: 'logos/prince-isolve-official-160.webp',
    officialLogoHeroSrcset:
      'logos/prince-isolve-official-420.webp 420w, logos/prince-isolve-official.webp 677w',
    officialLogoAlt:
      "Prince iSOLVE official circular logo — Process, Innovate, Succeed",
    officialLogoYearNote:
      "Official supplied circular logo artwork contains 'Hack'26' wording; configurable for Hack'27 asset replacement before public release.",
    brochureUrl: null,
    resources: [],
    galleryImages: [],
  },
  contacts: {
    officialEmail: 'princeisolvehack26@psvpec.in',
    instagramHandle: '@prince_isolve_hack_26',
    instagramUrl: 'https://www.instagram.com/prince_isolve_hack_26',
    conveners: [
      {
        name: 'Dr. G. Indira',
        role: 'Principal',
        department: 'PSVPEC',
        photoUrl: null,
      },
      {
        name: 'Dr. K K Senthil Kumar',
        role: 'Vice Principal',
        department: 'PSVPEC',
        photoUrl: null,
      },
    ],
    staffCoordinators: [
      {
        name: 'Ms. M. Shalini',
        role: 'Assistant Professor / ECE',
        department: 'Department of ECE',
        phone: '+91 7358148482',
        photoUrl: null,
      },
      {
        name: 'Ms. K. Presilla Vasanthini',
        role: 'Assistant Professor / EEE',
        department: 'Department of EEE',
        phone: '+91 9789021793',
        photoUrl: null,
      },
    ],
    studentCoordinators: [
      {
        name: 'Mr. Surhendhaar V',
        role: 'Student Coordinator',
        department: 'Organizing Committee',
        phone: '+91 89030 73373',
        photoUrl: null,
      },
      {
        name: 'Mr. Vasiharan B',
        role: 'Student Coordinator',
        department: 'Organizing Committee',
        phone: '+91 70105 71781',
        photoUrl: null,
      },
      {
        name: 'Mr. Sivaram S',
        role: 'Student Coordinator',
        department: 'Organizing Committee',
        phone: '+91 80987 77032',
        photoUrl: null,
      },
      {
        name: 'Mr. Mohammed Shameem S',
        role: 'Student Coordinator',
        department: 'Organizing Committee',
        phone: null,
        photoUrl: null,
      },
    ],
    socialLinks: [
      {
        id: 'website',
        label: 'Website',
        handle: 'www.psvpec.in/princeisolvehack/',
        url: 'https://www.psvpec.in/princeisolvehack/',
      },
      {
        id: 'instagram',
        label: 'Instagram',
        handle: '@prince_isolve_hack_26',
        url: 'https://www.instagram.com/prince_isolve_hack_26',
      },
    ],
    platformListings: [
      { id: 'unstop', label: 'Unstop', url: null },
      { id: 'knowafest', label: 'Knowafest', url: null },
      { id: 'hackathon-radar', label: 'Hackathon Radar', url: null },
    ],
  },
  sponsors: [],
  faq: [
    {
      id: 'what-is',
      question: "What is Prince iSolve Hack'27?",
      answer:
        "Prince iSolve Hack'27 is a National Level 12 Hours Hackathon organized by the Departments of ECE, EEE, and Mechanical Engineering (MECH) at Prince Shri Venkateshwara Padmavathy Engineering College (PSVPEC), bringing together student teams for hands-on innovation and prototyping.",
    },
    {
      id: 'when-where',
      question: 'When and where is it conducted?',
      answer:
        'The hackathon is conducted on campus on 6 February 2027 at Prince Shri Venkateshwara Padmavathy Engineering College (PSVPEC), Mambakkam–Medavakkam Main Road, Ponmar, Chennai, Tamil Nadu – 600127. Registration opens on 16 December 2026.',
    },
    {
      id: 'who-can-participate',
      question: 'Who can participate?',
      answer:
        'All undergraduate (UG) and postgraduate (PG) students are eligible to participate. As a national-level event, eligible teams from different institutions across the country may participate independently.',
    },
    {
      id: 'team-size',
      question: 'How many participants are allowed per team?',
      answer:
        'Each team must have a minimum of 2 and a maximum of 4 participants.',
    },
    {
      id: 'mixed-college',
      question: 'Are mixed-college teams permitted?',
      answer:
        'No. Inter-college (mixed-college) teams are not allowed. All members of a team must belong to the same college and carry a valid college ID card.',
    },
    {
      id: 'registration-fee',
      question: 'What is the registration fee?',
      answer:
        'The Early Bird offer is ₹699 per team (for the first 25 qualifying teams) and Normal Registration is ₹899 per team (from the 26th team onwards). Registration fees are charged per team rather than per individual.',
    },
    {
      id: 'early-bird',
      question: 'How does the first-25-teams early bird offer work?',
      answer:
        'The ₹699 per-team Early Bird fee applies to the first 25 qualifying teams while organizer-controlled early bird availability is active. From the 26th team onwards, Normal Registration at ₹899 per team applies. Organizers confirm applicable fees and early bird eligibility before payment.',
    },
    {
      id: 'whats-included',
      question: 'What does the registration fee include?',
      answer:
        'Both Early Bird and Normal Registration include hackathon participation for a team of 2–4 members, a registration kit, lunch, and a participation e-certificate for every participant.',
    },
    {
      id: 'certificates',
      question: 'Will participants receive certificates?',
      answer:
        'Yes. Participation e-certificates will be provided for every registered participant.',
    },
    {
      id: 'domains',
      question: 'What are the four problem domains?',
      answer:
        'The four official domains are: (01) AI & Emerging Technologies, (02) IoT & Smart Systems, (03) Healthcare Tech, and (04) Open Innovation.',
    },
    {
      id: 'prize-pool',
      question: 'What is the prize pool?',
      answer:
        'The event features a ₹30,000+ prize pool with overall cash prizes of ₹15,000 for First Prize, ₹10,000 for Second Prize, and ₹5,000 for Third Prize (total cash prizes ₹30,000).',
    },
    {
      id: 'special-awards',
      question: 'Are special awards available?',
      answer:
        'Yes. Shields are awarded to special award recipients. Overall cash prize winners are excluded from special awards.',
    },
    {
      id: 'ppt-template',
      question: 'Is a PPT template required?',
      answer:
        'Yes. Participants must follow the prescribed PPT template for their presentation. Note that registration is direct and this requirement is not a pre-registration shortlisting or selection round. The downloadable official PPT template will be published once supplied by the organizers.',
    },
    {
      id: 'reporting-time',
      question: 'What is the reporting time?',
      answer:
        'Reporting and check-in begin at 7:30 AM IST (7:30 AM – 8:30 AM) on 6 February 2027. The full participant schedule runs from 7:30 AM to 8:00 PM IST, and participants must be available for the entire duration of the hackathon.',
    },
    {
      id: 'contact',
      question: 'How can participants contact the organizers?',
      answer:
        'You can email princeisolvehack26@psvpec.in, connect on Instagram (@prince_isolve_hack_26), or reach the approved staff and student coordinators listed in the Conveners & Coordinators and Venue & Contact sections.',
    },
    {
      id: 'how-register',
      question: 'How can participants register?',
      answer:
        'Registration is direct through Google Forms paired with the official organizer-approved UPI QR code. Once official registration assets are published on or after 16 December 2026, teams confirm their fee tier, complete the UPI payment, and submit the form for organizer verification.',
    },
  ],
  sectionVisibility: {
    about: true,
    vision: true,
    domains: true,
    prizes: true,
    registration: true,
    timeline: true,
    agenda: true,
    eligibility: true,
    benefits: true,
    gallery: true,
    resources: true,
    conveners: true,
    staffCoordinators: true,
    studentCoordinators: true,
    sponsors: true,
    faq: true,
    contact: true,
  },
  animationQuality: 'high',
};
