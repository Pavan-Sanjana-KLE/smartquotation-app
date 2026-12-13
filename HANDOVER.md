# Client handover

This document is the operational checklist for taking SmartQuotation live.

## What the client receives

- Source code for quotations, invoices, catalogs, PDF, and Word export
- Database schema and seed scripts
- Google sign-in for the owner and allowlisted staff emails
- Audit logging for login and document changes
- Security controls listed in `SECURITY.md`

## First login

1. Start the app.
2. Open `/login`.
3. Sign in with the owner Google account listed in `GOOGLE_ALLOWED_EMAILS`.
4. If staff will use the app, add their Gmail addresses to `GOOGLE_ALLOWED_EMAILS` and seed matching user emails.
5. Company GSTIN, address, and terms stay on the quotation and invoice templates already in the app.

## What the client must own

- Hosting account (Vercel or equivalent)
- PostgreSQL database
- Domain and HTTPS
- A unique `SESSION_SECRET`
- Backup process for the database
- Google OAuth client and the allowlisted company emails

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
5. Sign in with Google and export one quotation PDF, one Word file, and one invoice PDF.

## Acceptance checks

- Username/password login is disabled
- Logged-out visits to `/quotation-types` redirect to `/login`
- Logged-out `/api/quotations` returns 401
- Only allowlisted Google accounts can enter
- Quotation and invoice PDFs still show the existing company GSTIN, address, and terms
- Quotation PDF and DOCX download
- Invoice PDF download
- `/dev/mr-preview` is unavailable in production

## Support boundaries

This handover covers the application as delivered. Hosting bills, domain renewal, database backups, and later feature work are client-side unless a separate support agreement is signed.
