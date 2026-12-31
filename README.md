# Prince iSolve Hack'27 — Official Event Web Platform

Static Angular 21 + Three.js + GSAP web platform for **Prince iSolve Hack'27**, a **National Level 12 Hours Hackathon** organized by **Prince Shri Venkateshwara Padmavathy Engineering College (PSVPEC)** through the **Department of Electronics and Communication Engineering (ECE)**, **Department of Electrical and Electronics Engineering (EEE)**, and **Department of Mechanical Engineering (MECH)** on **6 February 2027** (on-campus check-in begins **7:30 AM IST**; schedule spans **7:30 AM – 8:00 PM IST**).

## Official Snapshot (Milestone 5)

- **Official Website**: `https://www.psvpec.in/princeisolvehack/`
- **Prize Pool**: `₹30,000+ PRIZE POOL` (`₹15,000` First Prize, `₹10,000` Second Prize, `₹5,000` Third Prize; plus shields for Special Award recipients excluding overall winners, and participation e-certificates for all participants)
- **Team & Eligibility**: All undergraduate (UG) and postgraduate (PG) students; **2–4 participants per team** from the **same college** (`Inter-college teams are not allowed`); **150–200 expected participants**
- **Registration Tiers**: Early Bird `₹699` per team (**First 25 qualifying teams**) / Normal Registration `₹899` per team (**From the 26th team onwards**) — opens **16 December 2026**
- **Domains (01–04)**: AI & Emerging Technologies, IoT & Smart Systems, Healthcare Tech, Open Innovation
- **Official Contacts**: `princeisolvehack26@psvpec.in` · `@prince_isolve_hack_26`

## Technology Stack

- **Framework**: Angular 21 (standalone components, Angular Signals, `@defer` lazy sections, strict TypeScript)
- **Styling**: SCSS design tokens + Tailwind CSS v4 (**Project Royal Doomsday** palette: Midnight Navy `#0B1326`, Royal Navy `#152A49`, Metallic Gold `#D4AF37`, Champagne Gold `#F4D67B`, Electric Blue `#168BFF`, Cyber Cyan `#48C9E8`, Titanium Silver `#B8C7D9`, Platinum `#F1F4F8`, with restrained Carbon Black `#171717` and Graphite `#343A40` detailing)
- **Official Branding**: Non-destructively cropped transparent official circular logo (`public/logos/prince-isolve-official.webp` + `-420.webp` / `-160.webp` variants, `prince-isolve-og.png`, and favicons) highlighted in the Preloader, Navbar, Hero centerpiece, and Footer *(flagged: supplied emblem displays `Hack'26` artwork pending `Hack'27` release)*
- **3D Graphics**: Exactly 3 lazy-loaded Three.js scenes (`innovation-core-scene` procedural scroll-driven 3D official medallion travelling across Hero -> About -> Domains handover on a bounded sticky stage, `domain-vault-scene`, `prize-trophies-scene`) tuned to Electric Blue, Cyber Cyan, Champagne Gold, Titanium Silver, and Midnight Navy materials with PMREM studio reflections, offscreen pause, and non-WebGL fallbacks
- **Animations**: GSAP + ScrollTrigger scrub-synchronized 3D logo choreography (position, X/Y/Z rotation, scale, and perspective reversing upward) + `prefers-reduced-motion` support
- **Icons**: Lucide Angular
- **Testing**: Vitest (Angular unit tests, `24/24`) + Playwright Chromium (`30/30` E2E, Royal Light/Dark themes & responsive checks)

## Local Development

```bash
npm install
npx ng serve --port 4201
```

Open `http://localhost:4201/`.

## Testing & Production Build

```bash
npx ng test --watch=false
npx playwright test
npx ng build --configuration production --base-href /princeisolvehack/
```

## Documentation Index

- [REGISTRATION_CONFIGURATION.md](REGISTRATION_CONFIGURATION.md) — Organizer guide for Google Forms, UPI QR assets, and Early Bird (first 25 teams) / Normal availability toggles
- [DEPLOYMENT.md](DEPLOYMENT.md) — Static subdirectory hosting guide for `https://www.psvpec.in/princeisolvehack/`
- [ASSETS_REQUIRED.md](ASSETS_REQUIRED.md) — Pending official branding, registration payment, PPT template, coordinator photo, gallery, and sponsor assets
- [CONTENT_VERIFICATION.md](CONTENT_VERIFICATION.md) — Confirmed Milestone 5 specifications vs. superseded items and remaining pending decisions
- [TEST_REPORT.md](TEST_REPORT.md) — Unit (`24/24`), Playwright E2E (`30/30`), subdirectory (`/princeisolvehack/`), and production build (`495.21 kB` initial, `0` warnings) report
- [MILESTONE_5_REPORT.md](MILESTONE_5_REPORT.md) — Complete Milestone 5 update summary, colour refinement, test results, and launch blockers
- [PRE_LAUNCH_CHECKLIST.md](PRE_LAUNCH_CHECKLIST.md) — Organizer sign-off and pre-publication checklist
