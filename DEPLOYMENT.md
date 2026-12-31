# Deployment Guide — Prince iSolve Hack'27 (Milestone 5)

Target Production URL: `https://www.psvpec.in/princeisolvehack/`

> **Notice**: Do not deploy or overwrite files on the live institutional server without explicit authorization from the organizing departments (`ECE × EEE × MECH`), conveners, and PSVPEC web administrators. Confirm whether institutional DNS/TLS standardizes on `https://www.psvpec.in/princeisolvehack/` or `https://psvpec.in/princeisolvehack/` before final publication.

## 1. Production Build Command

```bash
npx ng build --configuration production --base-href /princeisolvehack/
```

Build output is emitted to:
`dist/prince-isolve-hack-27/browser/`

## 2. Static Subdirectory Hosting Configuration

Upload the contents of `dist/prince-isolve-hack-27/browser/` into the `/princeisolvehack/` document directory on the institutional web server.

### Apache (`.htaccess` inside `/princeisolvehack/`)

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /princeisolvehack/
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /princeisolvehack/index.html [L]
</IfModule>

<IfModule mod_headers.c>
  <FilesMatch "\.(js|css|webp|avif|png|svg|woff2)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "index\.html$">
    Header set Cache-Control "no-cache, no-store, must-revalidate"
  </FilesMatch>
</IfModule>
```

### Nginx (`server` block snippet)

```nginx
location /princeisolvehack/ {
  alias /var/www/psvpec/princeisolvehack/;
  try_files $uri $uri/ /princeisolvehack/index.html;
}
```

## 3. Pre-Deployment Verification Steps

1. Populate all missing registration and template assets tracked in [ASSETS_REQUIRED.md](ASSETS_REQUIRED.md) inside [src/app/core/config/event.config.ts](src/app/core/config/event.config.ts).
2. Confirm a written **refund and cancellation policy** decision with the organizers prior to accepting live UPI payments.
3. Confirm explicit consent/institutional authorization for public coordinator phone numbers.
4. Run `npx ng test --watch=false`, `npx playwright test`, and `npx ng build --configuration production --base-href /princeisolvehack/`.
5. Confirm `0` build errors and `0` build warnings under strict `500 kB` initial and `4 kB` component-style budgets.
6. Verify the built `dist/prince-isolve-hack-27/browser/` bundle locally under `/princeisolvehack/` and complete [PRE_LAUNCH_CHECKLIST.md](PRE_LAUNCH_CHECKLIST.md).
