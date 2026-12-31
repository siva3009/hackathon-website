# Pre-Launch Checklist — Prince iSolve Hack'27 (Milestone 5)

Target Production URL: `https://www.psvpec.in/princeisolvehack/`

## 1. Content, Schedule & Legal Sign-Off
- [ ] Confirm organizer approval for public display of staff & student coordinator phone numbers on the public website.
- [ ] Confirm `www.psvpec.in` vs. `psvpec.in` canonical hostname preference and HTTPS redirect rule with PSVPEC web administrators.
- [ ] Confirm registration opening hour on `16 December 2026` (currently defaults to `00:00:00+05:30` midnight IST) and set explicit `closingTimestampIst` once finalized.
- [ ] Confirm provisional event-day lifecycle start timestamp (`2027-02-06T08:00:00+05:30`) vs. `7:30 AM IST` reporting time with organizing departments (`ECE × EEE × MECH`).
- [ ] Finalize and publish an official **Refund & Cancellation Policy** prior to accepting live UPI payments.
- [ ] Confirm whether provisional secondary tagline (`ENGINEER THE IMPOSSIBLE`) stays as secondary copy.

## 2. Official Registration & Document Assets (`src/app/core/config/event.config.ts`)
- [ ] Supply official Google Form URL (`registration.googleFormUrl` and optional tier URLs).
- [ ] Place official organizer-approved UPI QR image at `public/images/upi-qr.png` and set `registration.paymentQrImageUrl: 'images/upi-qr.png'`.
- [ ] Set `registration.upiRecipientName` and `registration.upiId` (if applicable).
- [ ] Supply official downloadable PPT template file and set `pptTemplateUrl` in `event.config.ts`.
- [ ] **Flagged Logo Year Discrepancy**: Supplied official circular logo (`public/logos/prince-isolve-official.webp`) contains `Prince iSOLVE Hack'26` lettering; replace with organizer-approved `Hack'27` artwork in `event.config.ts` (`assets.officialLogoUrl` / `-420.webp` / `-160.webp` / `prince-isolve-og.png` / favicons) prior to public launch.
- [ ] Optional/as authorized: confirm coordinator contact number for `Mr. Mohammed Shameem S` (if provided), approved coordinator photos (`photoUrl`), brochure PDF (`assets.brochureUrl`), Unstop / Knowafest / Hackathon Radar URLs (`platformListings`), gallery photos (`assets.galleryImages`), and sponsors (`sponsors`).

## 3. Registration Availability Switches (`registration.availability`)
- [ ] Set `paymentAssetsReady: true` **only after** Google Form URL, UPI QR image, UPI recipient details, and refund/cancellation terms are approved.
- [ ] Monitor Early Bird (**first 25 qualifying teams** at `₹699`); reconcile incoming forms and UPI references directly, then flip `earlyBirdAvailable: false`, rebuild, and redeploy once 25 qualifying teams are confirmed.
- [ ] Confirm organizers understand static frontend controls cannot enforce the 25-team cap server-side; organizers confirm applicable fees and eligibility before payment confirmation.

## 4. Final Technical Gate Before Upload
- [ ] Run `npx ng test --watch=false` (`19/19` passing).
- [ ] Run `npx playwright test` (`18/18` passing).
- [ ] Run `npx ng build --configuration production --base-href /princeisolvehack/` (`0` errors, `0` warnings under strict `500 kB` / `4 kB` budgets).
- [ ] Verify built bundle locally under `/princeisolvehack/` (zero 404 assets, zero console errors, production preview safeguard verified).
- [ ] Upload `dist/prince-isolve-hack-27/browser/*` to `/princeisolvehack/` only with explicit institutional web-admin authorization (see [DEPLOYMENT.md](DEPLOYMENT.md)).
