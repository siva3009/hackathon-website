# Required Official Assets — Prince iSolve Hack'27 (Milestone 5)

Tracks external documents, payment assets, photography, and links needed before production publication in [src/app/core/config/event.config.ts](src/app/core/config/event.config.ts). Missing assets are stored as `null` or `[]` so no broken links or fabricated placeholders appear in the live UI.

| Asset Key (`event.config.ts`) | Target Location / Format | Current Status | Notes / Policy Check |
| --- | --- | --- | --- |
| `registration.googleFormUrl` | External HTTPS URL (plus optional tier URLs) | **Missing (`null`)** | Required before registration dialog/links become active (`paymentAssetsReady: true`). |
| `registration.paymentQrImageUrl` | `public/images/upi-qr.png` | **Missing (`null`)** | Official organizer-approved UPI QR image. Keep relative asset path for `/princeisolvehack/`. |
| `registration.upiRecipientName` & `upiId` | Config strings | **Missing (`null`)** | Approved UPI recipient account name (required) and optional UPI ID. |
| `registration.closingTimestampIst` | ISO-8601 string with `+05:30` | **Missing (`null`)** | Currently displayed as `To Be Announced`. |
| `pptTemplateUrl` | `public/documents/prince-isolve-hack-27-ppt-template.pptx` (or approved link) | **Missing (`null`)** | Eligibility section displays `Template Link Pending Publication` until supplied. |
| `assets.officialLogoUrl` | `public/logos/prince-isolve-official.webp` (`-420.webp`, `-160.webp`, `prince-isolve-og.png`, `favicon*`) | **Integrated (`Hack'26` Artwork Flagged)** | Non-destructively cropped `677×661` official logo + responsive WebP/OG/favicon assets integrated. **Flag**: artwork currently shows `Prince iSOLVE Hack'26`; replace configurable asset once approved `Hack'27` logo is supplied. |
| `assets.brochureUrl` & `assets.resources` | `public/documents/*.pdf` | **Missing (`null` / `[]`)** | Official event brochure/rules PDF; Resources section stays hidden until supplied. |
| `conveners[*].photoUrl`, `staffCoordinators[*].photoUrl`, `studentCoordinators[*].photoUrl` | `public/images/coordinators/*` | **Optional (`photoUrl?: string`)** | UI supports approved photographs once supplied; crisp icon badges render cleanly today. |
| `studentCoordinators` (Mr. Mohammed Shameem S phone) | Phone string | **Not Provided (`null`)** | Rendered cleanly as `Contact not provided` without fake numbers or call buttons. |
| `platformListings` (Unstop, Knowafest, Hackathon Radar) | External HTTPS URLs (`PlatformListing.url`) | **Not Provided (`null`)** | Automatically hidden in Contact section until official event-listing URLs are supplied. |
| `assets.galleryImages` | `public/images/gallery/*.webp` | **Missing (`[]`)** | Authorized college photographs only; Gallery stays hidden until supplied. |
| `sponsors` | `public/logos/sponsors/*` | **Missing (`[]`)** | Confirmed 2027 sponsor logos only; Sponsors section stays hidden until supplied. |
| Optional 3D Models (`.glb`/`.gltf`) | `public/models/*` | **Optional (Procedural Three.js Active)** | Hero Core, Domain Vault, and Prize Trophies procedural Three.js scenes are complete and active. |
