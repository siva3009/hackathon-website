# Milestone 4 Final Refinement Report — Prince iSOLVE Hack'27

## 1. Visual & Code Audit Findings
1. **Bundle Budget Creep**: In Milestone 3, initial bundle reached `527.77 kB` and `registration.component.scss` reached `4.82 kB`, requiring temporary budget threshold increases.
2. **Unused Component Signals & Imports**: Detected unused `fallbackReason` signal in `HeroComponent`, unused `scrollProgress` signal writes during scroll in `DomainsComponent`, unused `preloaderDone` signal in `App`, and unused `QrCode` import in `RegistrationDialogComponent`.
3. **Vertical Spacing Rhythm**: Section padding of `5.5rem`–`7rem` created overly tall gaps between adjacent sections during full-page scrolling.
4. **SEO & Canonical Metadata**: Added explicit `<link rel="canonical" href="https://psvpec.in/princeisolvehack/">`, refined page title (`Prince iSOLVE Hack'27 | 12-Hour Engineering Hackathon | PSVPEC`), and added Twitter summary + Event JSON-LD `url`/`description` without advertising fake live registration offers.
5. **Mobile Touch Targets**: Increased Team Cost Estimator toggle buttons (`size-btn`) from `36px` to `42px` minimum height and added vertical tap padding on footer navigation links.

## 2. Implemented Refinements & Performance Comparison
- **Code Deferral (`@defer`)**: Deferred `<app-registration-dialog>` (`@defer (when dialogOpen())`), optional sections (`@defer (on idle)`), and below-the-fold FAQ/Contact/Footer (`@defer (on immediate)`) with a `MutationObserver` in `NavbarComponent` for active-link tracking.
- **Stylesheet & Budget Restoration**: Consolidated shared `.reg-status-strip` into `_surfaces.scss` and streamlined `registration.component.scss`, restoring strict Angular CLI budgets (`500 kB` initial warning, `4 kB` component-style warning) with **0 build warnings**.
- **Spacing & Typography**: Unified section padding to `4rem 1rem 4.25rem` (mobile) and `4.75rem 1.75rem 5rem` (desktop) and added standardized `.section-heading`, `.section-lead`, and `.numeric-stat` tokens.

| Metric | Milestone 3 | Milestone 4 (Final) |
| --- | --- | --- |
| Initial Bundle (Raw) | `527.77 kB` (needed 600 kB budget) | **`493.57 kB`** (passes strict `500 kB` budget) |
| Initial Transfer (Est.) | `139.58 kB` | `139.73 kB` (lazy chunks split 12 modules) |
| Build Warnings | 0 (after raised limits) | **0** (under strict original `500 kB` / `4 kB` limits) |
| Unit Tests | 16 / 16 passed | **16 / 16 passed** |
| Playwright E2E Tests | 14 / 14 passed | **16 / 16 passed** (10 viewports + video) |

## 3. Lab Measurements & Lighthouse Status
- **Chromium Lab Web Vitals (`/princeisolvehack/`, `1440×900`, software SwiftShader)**: `FCP 740 ms`, `LCP 740 ms`, `CLS 0.0445`, `Long Tasks 4896 ms`.
- **Lighthouse CLI**: Timed out in the local sandbox (`ETIMEDOUT`); treat all lab timings above as indicative headless measurements rather than guaranteed field performance.

## 4. Remaining Production Blockers
1. Official Google Form URL (`googleFormUrl`), organizer-approved UPI QR image (`paymentQrImageUrl`), `upiRecipientName`, `upiId`, and `closingTimestampIst`.
2. Approved **refund and cancellation policy** decision before enabling live UPI payments.
3. Optional authorized content: 2027 official logo (`officialLogoUrl`), brochure PDF (`brochureUrl`), coordinator contacts, gallery photographs, official event email, and sponsor logos.
4. Early bird verification process: organizers must confirm the first 15 qualifying teams via Google Form/UPI reconciliation and manually flip `earlyBirdAvailable: false` before rebuilding/deploying.
