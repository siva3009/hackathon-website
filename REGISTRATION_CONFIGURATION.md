# Registration Configuration Guide — Prince iSolve Hack'27 (Milestone 5)

All registration fees, availability toggles, Google Form URLs, and official UPI payment assets are centralized in [src/app/core/config/event.config.ts](src/app/core/config/event.config.ts) under `EVENT_CONFIG.registration`.

Because this is a static frontend architecture without a backend database, **any update to `event.config.ts` requires rebuilding (`npx ng build --configuration production --base-href /princeisolvehack/`) and redeploying** to `/princeisolvehack/`.

## 1. Registration Availability Flags (`registration.availability`)

| Flag | Purpose | Behavior |
| --- | --- | --- |
| `registrationEnabled` | Master switch | When `false`, disables all registration CTAs and displays a closed notice. |
| `earlyBirdAvailable` | Enables `₹699` tier | Enable **only** while Early Bird (**first 25 qualifying teams**) is actively open and monitored by organizers. Set to `false` once **25 qualifying teams** are verified. |
| `regularAvailable` | Enables `₹899` tier | Enables Normal Registration (**from the 26th team onwards**) when registrations are open and payment assets are ready. |
| `registrationClosed` | Manual close override | Immediately marks registrations closed regardless of calendar timestamp. |
| `paymentAssetsReady` | Asset readiness gate | Must be `true` alongside non-null `googleFormUrl`, `paymentQrImageUrl`, and `upiRecipientName` before payment actions become enabled. |

## 2. Publishing Official Google Form & UPI Payment Assets

1. Place the official organizer-approved UPI QR image in `public/images/upi-qr.png`.
2. Update `EVENT_CONFIG.registration` in `src/app/core/config/event.config.ts`:
   - `googleFormUrl`: `'https://docs.google.com/forms/...'` (and optional `earlyBirdFormUrl` / `regularFormUrl`)
   - `paymentQrImageUrl`: `'images/upi-qr.png'` (relative path so it resolves under `/princeisolvehack/`)
   - `upiRecipientName`: Approved recipient account name
   - `upiId`: Approved UPI ID (or `null` if QR-only)
   - `closingTimestampIst`: Explicit ISO timestamp with `+05:30` offset once confirmed (e.g. `'2027-01-31T23:59:59+05:30'`)
   - `availability.paymentAssetsReady`: `true`
   - `availability.earlyBirdAvailable`: `true` (while **first 25 qualifying teams** remain open)
3. Run unit tests, E2E tests, and rebuild with `--base-href /princeisolvehack/` before uploading.

## 3. First-25-Teams Early Bird Verification (Static Architecture Constraint)

- A static Angular application cannot securely track, lock, or enforce a 25-team capacity limit across concurrent visitors.
- The frontend **does not** display fabricated remaining-slot counts or enforce quotas in client storage.
- Organizers must verify applicable fee tier and early bird eligibility via Google Form responses and UPI payment references before confirming qualification, then set `earlyBirdAvailable: false` (keeping `regularAvailable: true`), rebuild, and redeploy once 25 qualifying teams are confirmed.

## 4. Production Preview Safeguard

- Query-string overrides (`?previewIso=...&previewAvail=...`) used by automated E2E tests in local development are disabled in production builds (`!isDevMode()` checks in `EventStateService`). Live production visitors cannot bypass registration locks via URL parameters.

## 5. Policy Blocker Before Accepting Live Payments

- **Refund & Cancellation Policy**: Currently absent from confirmed event specifications. Organizers must approve and communicate official refund/cancellation terms before accepting live UPI payments on or after **16 December 2026**.
