# Client handover

This document is the operational checklist for taking SmartQuotation live.

## What the client receives

- Source code for quotations, invoices, catalogs, PDF, and Word export
- Database schema and seed scripts
- Login for the owner and up to two staff accounts
- Optional Google sign-in for allowlisted company emails
- Audit logging for login and document changes
- Security controls listed in `SECURITY.md`

## First login

1. Start the app.
2. Open `/login`.
3. Sign in with the owner account:
   - Username: `admin`
   - Temporary password: the value from `SEED_ADMIN_PASSWORD`, or `ChangeMe!Smart2026` if that was not set
4. The app redirects to the password page.
5. Change the password immediately.
6. If staff will use the app, seed their emails and give each person their own temporary password.
7. If Google login is required, add the company Gmail addresses to `GOOGLE_ALLOWED_EMAILS`.
8. Company GSTIN, address, and terms stay on the quotation and invoice templates already in the app.

## What the client must own

- Hosting account (Vercel or equivalent)
- PostgreSQL database
- Domain and HTTPS
- A unique `SESSION_SECRET`
- Backup process for the database
- The new owner password
- Staff passwords, if employees will log in
- Google OAuth client, if Google login is enabled

## Environment

```env
DATABASE_URL="postgresql://..."
SESSION_SECRET="a-unique-secret-at-least-32-characters"
NODE_ENV="production"
```

## Database notes

Local and some hosted databases were historically updated with `prisma db push`. That is fine for development, but production should use migrations.

If `prisma migrate status` reports unapplied migrations on a database that already has the tables:

```bash
npx prisma migrate resolve --applied 20250509000000_init
npx prisma migrate resolve --applied 20260509161339_add_section_code_to_product
npx prisma migrate resolve --applied 20261213130000_handover_security
```

Only do this after confirming the live schema already matches. Then future deploys can use:

```bash
npx prisma migrate deploy
```

Do **not** put `prisma db push` in the production build command.

## Deploy

1. Set environment variables on the host.
2. Build with `npx prisma generate && npx next build`.
3. Apply schema on the database.
4. Run seed only if the admin user does not already exist.
5. Sign in, change the password, and export one quotation PDF, one Word file, and one invoice PDF.

## Acceptance checks

- `admin` / `admin` is rejected
- Logged-out visits to `/quotation-types` redirect to `/login`
- Logged-out `/api/quotations` returns 401
- First login forces a password change
- Quotation and invoice PDFs still show the existing company GSTIN, address, and terms
- Quotation PDF and DOCX download
- Invoice PDF download
- `/dev/mr-preview` is unavailable in production

## Support boundaries

This handover covers the application as delivered. Hosting bills, domain renewal, database backups, and later feature work are client-side unless a separate support agreement is signed.
