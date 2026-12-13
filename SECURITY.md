# Security

SmartQuotation is an internal business app. These controls are in place so it is not a demo-only login wrapper.

## Authentication

- Passwords are stored as bcrypt hashes.
- Sessions use `iron-session` in an httpOnly cookie.
- Cookies are `Secure` in production and expire after 8 hours.
- Login accepts username or email.
- Google sign-in is optional and limited to allowlisted emails that already have an account.
- Unknown Google users cannot self-register.
- Five failed passwords lock the account for 15 minutes.
- Login is also rate-limited by IP.
- First password login requires a password change.
- Password rules: at least 10 characters, with a letter and a number.
- Login, logout, failed login, password change, quotation saves, and invoice saves are written to `AuditLog` and structured server logs.

## Request protection

- Middleware requires a session for UI routes and APIs, except login, logout, and Google sign-in.
- Unauthenticated API calls return `401`.
- Mutating API calls reject cross-origin requests.
- `/dev` preview pages and export routes return 404 in production.
- Security headers: `nosniff`, `DENY` framing, referrer policy, permissions policy, HSTS in production.

## Data integrity

- Quotation line amounts, GST, and grand totals are recalculated on the server from quantity and rate.
- Invoice line totals, CGST, SGST, and grand total are recalculated on the server.
- Client-supplied money totals are ignored.

## Uploads

- Image/PDF uploads require a logged-in session.
- Allowed types: JPG, PNG, WEBP, GIF, PDF.
- Maximum size: 5 MB.
- File contents are checked against magic bytes, not only the filename.
- Stored filenames are random; original names are discarded.
- Catalog import files are limited to XLSX, XLS, CSV, PDF, and DOCX, max 8 MB.

## Secrets

- `SESSION_SECRET` must be unique and at least 32 characters in production.
- `.env` is gitignored.
- Seed no longer prints or resets the admin password on every run.
- Database PINs, when set, are stored hashed and are not returned by APIs.

## Production checklist

1. Rotate `SESSION_SECRET`.
2. Change the admin password on first login.
3. Host the app and database on client-owned accounts.
4. Apply schema with migrations or a reviewed `db push`, never from an automatic production build.
5. Confirm HTTPS is enabled so `Secure` cookies work.
