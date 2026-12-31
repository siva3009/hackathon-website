# Milestone 5 Report — Official Event Update, Graphite Design Refinement & Pre-Launch Preparation

## 1. Updated Official Specifications (Superseding Milestone 1–4 Placeholders)

All public UI sections, centralized configuration ([src/app/core/config/event.config.ts](src/app/core/config/event.config.ts)), TypeScript models ([src/app/core/models/event.model.ts](src/app/core/models/event.model.ts)), SEO metadata/JSON-LD ([src/index.html](src/index.html)), and automated tests have been updated to the official **Prince iSolve Hack'27** specifications:

| Specification | Replaced (Milestone 1–4) | Official Updated Value (Milestone 5) |
| --- | --- | --- |
| **Event Identity & Category** | Generic `12-Hour Engineering Hackathon` subtitle | **Prince iSolve Hack'27** · **National Level 12 Hours Hackathon** |
| **Organizing Bodies** | `EEE`, `ECE`, and `Tinkerers' Lab` | **ECE**, **EEE**, and **MECH** (`Tinkerers' Lab` removed pending separate confirmation) |
| **Expected Participation** | Unspecified scale | **150–200 expected participants** (explicitly labelled expected only, never live count) |
| **Prize Pool** | `₹25,000+ PRIZE POOL` (`₹15,000` / `₹8,000` / `₹5,000`) | **`₹30,000+ PRIZE POOL`** (`₹15,000` / `₹10,000` / `₹5,000`, total `₹30,000`), **Special Award shields** (overall cash winners excluded), **Participation e-certificates** for all participants |
| **Early Bird / Normal Tiers** | Early Bird `₹699` first 15 qualifying teams / Normal `₹899` 16th onwards | Early Bird `₹699` per team (**First 25 qualifying teams**) / Normal `₹899` per team (**From the 26th team onwards**) |
| **Participant Benefits (`#benefits`)** | Minimal food hospitality line | Dedicated **What's Included** 3-card layout (**Registration Kit**, **Lunch**, **Participation E-Certificate**) + 3 experience highlights |
| **Problem Domains (`#domains`)** | 8 previous engineering tracks | **4 official domains (`01`–`04`)**: **AI & Emerging Technologies**, **IoT & Smart Systems**, **Healthcare Tech**, **Open Innovation** |
| **Official Agenda (`#agenda`)** | 8:00 AM – 8:00 PM schedule | Exact **10-slot `7:30 AM – 8:00 PM IST` schedule** (`12.5 hours` total span including **7:30 AM** check-in and breaks), retaining the official **12-hour hackathon identity** |
| **Eligibility & Rules (`#eligibility`)** | Allowed inter-college mixed teams; no PPT template rule | **All UG & PG students** eligible, **2–4 participants**, **same college only** (`Inter-college teams are not allowed`), **prescribed PPT template** (direct registration, no shortlisting), valid college ID card, full duration availability |
| **Conveners & Coordinators** | Empty coordinator placeholders | **Conveners**: Dr. G. Indira (Principal), Dr. K K Senthil Kumar (Vice Principal); **Staff Coordinators**: Ms. M. Shalini (`tel:+917358148482`), Ms. K. Presilla Vasanthini (`tel:+919789021793`); **Student Coordinators**: Mr. Surhendhaar V, Mr. Vasiharan B, Mr. Sivaram S (`tel:` links), Mr. Mohammed Shameem S (`phone: null` → `Contact not provided`) |
| **Contact, Social & Platforms** | Pending official email & social placeholders | Website `https://www.psvpec.in/princeisolvehack/`, Instagram `@prince_isolve_hack_26`, Email `princeisolvehack26@psvpec.in`; `Unstop`, `Knowafest`, `Hackathon Radar` set to `null` and hidden until supplied |
| **FAQ & SEO Metadata** | 12 prior FAQ entries; `https://psvpec.in/...` `₹25,000+` SEO | **16 updated FAQs** + `Prince iSolve Hack'27 | National Level 12 Hours Hackathon | PSVPEC` title + `https://www.psvpec.in/princeisolvehack/` canonical + updated JSON-LD |

## 2. Revised Colour System & 3D Material Polish

- Retained the Platinum-Emerald Doomsday identity as the dominant system (`#064E3B`, `#047857`, `#10B981`, `#6EE7B7`, `#CBD5E1`, `#F1F5F9`, `#FFFFFF`, `#163B32`) without converting the site into a dark theme.
- Added subtle secondary tokens in [src/styles/_tokens.scss](src/styles/_tokens.scss) and applied restrained detailing across navigation, cards, separators, agenda rails, coordinator cards, FAQ, and footer:
  - `--color-carbon-black: #171717`
  - `--color-graphite: #343a38` (`--graphite-text`)
  - `--color-soft-charcoal: #525856` (`--charcoal-muted`)
  - `--carbon-border: rgba(23, 23, 23, 0.12)`, `--carbon-divider: rgba(23, 23, 23, 0.08)`, `--carbon-shadow-soft: rgba(0, 0, 0, 0.06)`, `--carbon-shadow-medium: rgba(0, 0, 0, 0.12)`
- Refined all **3 existing Three.js scenes** ([doomsday-materials.ts](src/app/three-engine/materials/doomsday-materials.ts), [core-geometry.ts](src/app/three-engine/geometry/core-geometry.ts), [domain-vault.scene.ts](src/app/three-engine/scenes/domain-vault.scene.ts), [prize-trophies.scene.ts](src/app/three-engine/scenes/prize-trophies.scene.ts)) with `graphiteHardware`, `carbonSeam`, and low-opacity `contactShadow` geometry details on joints, seams, bolts, trophy bases, and podiums while keeping light studio WebGL backgrounds and adding **zero additional Three.js scenes**.

## 3. Files Modified & Created (Milestone 5)

- **Core Models, Config & State**: `src/app/core/models/event.model.ts`, `src/app/core/config/event.config.ts`, `src/app/core/services/event-state.service.ts`
- **Root, SEO & Styles**: `src/index.html`, `src/app/app.ts`, `src/app/app.html`, `src/styles/_tokens.scss`, `src/styles/_surfaces.scss`, `src/styles/_typography.scss`
- **Layout & Feature Components**: `src/app/shared/components/preloader/preloader.component.html`, `src/app/layout/navbar/*`, `src/app/layout/footer/*`, `src/app/features/hero/*`, `src/app/features/about/*`, `src/app/features/domains/*`, `src/app/features/prizes/*`, `src/app/features/timeline/*`, `src/app/features/agenda/*`, `src/app/features/eligibility/*`, `src/app/features/benefits/*` (new), `src/app/features/registration/*`, `src/app/features/coordinators/*`, `src/app/features/faq/*`, `src/app/features/contact/*`
- **Three.js Engine**: `src/app/three-engine/materials/doomsday-materials.ts`, `src/app/three-engine/geometry/core-geometry.ts`, `src/app/three-engine/scenes/domain-vault.scene.ts`, `src/app/three-engine/scenes/prize-trophies.scene.ts`
- **Tests, Screenshots & Docs**: `src/app/core/services/event-state.service.spec.ts`, `src/app/app.spec.ts`, `e2e/milestone1.spec.ts`..`e2e/milestone5.spec.ts`, `screenshots/milestone5-*.png` (13 captures) + `screenshots/milestone5-scroll-demo.webm`, `README.md`, `CONTENT_VERIFICATION.md`, `ASSETS_REQUIRED.md`, `REGISTRATION_CONFIGURATION.md`, `TEST_REPORT.md`, `PRE_LAUNCH_CHECKLIST.md`, `DEPLOYMENT.md`, `MILESTONE_5_REPORT.md`

## 4. Verification Results & Performance Comparison

| Check | Milestone 4 | Milestone 5 (Final) |
| --- | --- | --- |
| **Angular Unit Tests (`ng test --watch=false`)** | `16 / 16` passed | **`19 / 19` passed** (`0` failed, `0` skipped, `11.22s`) |
| **Playwright E2E (`playwright test`)** | `16 / 16` passed | **`18 / 18` passed** (`0` failed, `0` skipped, `3.5m`) |
| **Production Build (`--base-href /princeisolvehack/`)** | `493.57 kB` raw / `139.73 kB` transfer | **`485.62 kB` raw / `139.70 kB` transfer** (`0` errors, **`0` warnings**) |
| **Subdirectory Runtime (`/princeisolvehack/`)** | Verified (`0` errors, safeguards intact) | **Verified** (`baseHref: "/princeisolvehack/"`, `0` failed requests, `0` console/page errors, `0px` desktop/mobile overflow, preview overrides blocked, `domContentLoadedMs: 198`, `loadEventMs: 622`) |

## 5. Missing Registration Assets, Outstanding Approvals & Production Blockers

1. **Missing Registration & Template Assets**:
   - Official Google Form URL (`registration.googleFormUrl` / optional tier URLs)
   - Organizer-approved UPI QR image (`registration.paymentQrImageUrl`)
   - Approved UPI recipient name (`upiRecipientName`) and UPI ID (`upiId`, if supplied)
   - Registration closing date (`closingTimestampIst`)
   - Downloadable prescribed PPT template file (`pptTemplateUrl`)
   - Optional/not provided items intentionally kept null/hidden: `Mr. Mohammed Shameem S` contact (`null`), `Unstop` / `Knowafest` / `Hackathon Radar` links (`null`), coordinator photographs (`photoUrl`), official 2027 logo (`officialLogoUrl`), brochure PDF (`brochureUrl`), gallery images, and sponsors.
2. **Outstanding Organizer Approvals & Confirmations**:
   - **Refund & Cancellation Policy**: Must be approved and communicated before accepting live payments (`paymentAssetsReady` remains `false`).
   - **Public Coordinator Contacts**: Confirm organizer authorization for staff numbers and individual consent + institutional approval for student numbers.
   - **Operational Schedule & Quota Enforcement**: Confirm `2027-02-06T08:00:00+05:30` provisional start vs. `7:30 AM IST` reporting display, registration opening hour on `16 December 2026`, `ENGINEER THE IMPOSSIBLE` secondary tagline, `Tinkerers' Lab` exclusion, and `www.psvpec.in` vs. `psvpec.in` hosting hostname preference.
   - **Early Bird Manual Verification**: Confirm organizers will reconcile the **first 25 qualifying teams** off-site and manually set `earlyBirdAvailable: false` before rebuilding and republishing once capacity is reached.
