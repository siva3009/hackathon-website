# Content Verification Log — Prince iSolve Hack'27 (Milestone 5)

Tracks confirmed official Milestone 5 specifications in [src/app/core/config/event.config.ts](src/app/core/config/event.config.ts), superseded prior values, and remaining items pending organizer supply/approval.

## 1. Confirmed Official Specifications (Milestone 5)

- **Event Name & Category**: Prince iSolve Hack'27 · National Level 12 Hours Hackathon
- **Institution**: Prince Shri Venkateshwara Padmavathy Engineering College (PSVPEC) (`https://psvpec.in/`)
- **Official Event Website / Canonical URL**: `https://www.psvpec.in/princeisolvehack/`
- **Organizing Departments**:
  - Department of Electronics and Communication Engineering (ECE)
  - Department of Electrical and Electronics Engineering (EEE)
  - Department of Mechanical Engineering (MECH)
  *(Tinkerers' Lab removed pending separate confirmation.)*
- **Event Date, Check-In & Agenda**: `6 February 2027`, reporting/check-in starts **7:30 AM IST**; official 10-slot participant schedule runs `7:30 AM – 8:00 PM IST` (`12.5 hours` including morning check-in and breaks) while retaining the **National Level 12 Hours Hackathon** event identity.
- **Venue**: PSVPEC, Mambakkam–Medavakkam Main Road, Ponmar, Chennai, Tamil Nadu – 600127 (click-to-load interactive campus map)
- **Expected Participation**: `150–200` expected participants (explicitly framed as expected scale, not live registration count)
- **Eligibility & Team Rules**:
  - All undergraduate (UG) and postgraduate (PG) students from any institution
  - **2–4 participants per team**
  - **Inter-college teams are not allowed** — all members of a team must belong to the same college
  - Prescribed PPT template required (direct registration with **no pre-registration shortlisting/selection**)
  - Valid college ID card mandatory + full event duration availability
- **Registration Schedule & Pricing**:
  - Opens **16 December 2026**
  - **Early Bird Offer**: `₹699` per team (**First 25 qualifying teams**)
  - **Normal Registration**: `₹899` per team (**From the 26th team onwards**)
  - Per-person estimator: Early Bird `₹349.50` / `₹233.00` / `₹174.75` and Normal `₹449.50` / `approximately ₹299.67` / `₹224.75` for 2 / 3 / 4 participants
- **Official Inclusions (`What's Included`)**: Registration Kit, Lunch, Participation E-Certificate (+ national-level hackathon experience, team-based innovation, competitive prize opportunities; no unconfirmed accommodation, TA/DA, kits beyond Registration Kit, or snacks advertised as guaranteed inclusions)
- **Prize Pool**: `₹30,000+ PRIZE POOL` — First Prize `₹15,000`, Second Prize `₹10,000`, Third Prize `₹5,000` (Total cash prizes: `₹30,000`); Shields for Special Award recipients (overall cash winners excluded); Participation e-certificates for all participants.
- **Four Innovation Domains (01–04)**:
  1. `01` AI & Emerging Technologies
  2. `02` IoT & Smart Systems
  3. `03` Healthcare Tech
  4. `04` Open Innovation
- **Leadership & Coordinators**:
  - **Conveners**: Dr. G. Indira (Principal, PSVPEC), Dr. K K Senthil Kumar (Vice Principal, PSVPEC)
  - **Staff Coordinators**: Ms. M. Shalini (Assistant Professor / ECE, `+91 7358148482`), Ms. K. Presilla Vasanthini (Assistant Professor / EEE, `+91 9789021793`)
  - **Student Coordinators**: Mr. Surhendhaar V (`+91 89030 73373`), Mr. Vasiharan B (`+91 70105 71781`), Mr. Sivaram S (`+91 80987 77032`), Mr. Mohammed Shameem S (`phone: null` — displayed as `Contact not provided` without fake numbers/buttons)
- **Official Digital Channels**: Website `https://www.psvpec.in/princeisolvehack/`, Instagram `@prince_isolve_hack_26` (`https://www.instagram.com/prince_isolve_hack_26`), Email `princeisolvehack26@psvpec.in` (Unstop, Knowafest, Hackathon Radar configured as `null` and hidden until supplied).

## 2. Provisional / Pending Organizer Resolution

- **Tagline (`ENGINEER THE IMPOSSIBLE`)**: Retained as secondary copy only (`taglineIsProvisional: true`).
- **Event Start Lifecycle Timestamp (`timestamps.eventStartIst`)**: Retains provisional `2027-02-06T08:00:00+05:30` alongside `7:30 AM IST` reporting display; confirm exact lifecycle start alignment with organizers.
- **Registration Opening Hour**: Defaults to `2026-12-16T00:00:00+05:30` (`registrationOpeningTimeIsProvisionalMidnight: true`).
- **Registration Closing Date (`closingTimestampIst`)**: `null` (`To Be Announced`).
- **Registration Payment Assets (`paymentAssetsReady: false`)**: `googleFormUrl`, `earlyBirdFormUrl`, `regularFormUrl`, `paymentQrImageUrl`, `upiRecipientName`, and `upiId` are `null`; CTAs stay disabled until supplied.
- **Downloadable Official PPT Template (`pptTemplateUrl`)**: `null` until supplied (`Template Link Pending Publication`).
- **Refund & Cancellation Policy**: Absent / unresolved — organizers must approve and communicate terms before accepting payments.
- **Official Circular Logo Artwork (`assets.officialLogoUrl`)**: **Integrated (`logos/prince-isolve-official.webp`)** from the organizer-supplied artwork (`Process · Innovate · Succeed.`, `Royal Gold × Midnight Navy × Electric Blue`). **Pre-Launch Flag**: The supplied circular artwork displays `Prince iSOLVE Hack'26` inside the emblem; it is preserved unaltered per branding instructions and kept configurable in `event.config.ts` so an approved `Hack'27` emblem can swap in before production release.
- **Contact Publication & Hostname Authorization**: Confirm institutional/individual authorization for displaying coordinator phone numbers publicly and confirm `www.psvpec.in` vs. `psvpec.in` DNS/TLS preference before production launch.
