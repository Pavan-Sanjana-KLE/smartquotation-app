# SmartQuotation

SmartQuotation is a freelance business app for swimming-pool quotations, Klean Tech quotations, GST invoices, product catalogs, and PDF/Word export.

It is a private internal tool for one company. Access is limited to allowlisted Google accounts. There is no public signup and no username/password login.

**Live app:** [https://smartquotation-app-teal.vercel.app](https://smartquotation-app-teal.vercel.app)

## Screenshots

These screenshots were captured from the running app.

### Google sign-in

![SmartQuotation Google sign-in](docs/screenshots/01-login.png)

### Dashboard

![SmartQuotation dashboard](docs/screenshots/02-dashboard.png)

### MR Swimming Pools quotation

![MR quotation workspace](docs/screenshots/03-mr-quotation.png)

### Klean Tech quotation wizard

![Klean Tech quotation wizard](docs/screenshots/04-klean-tech.png)

### Invoice workspace

![MR invoice workspace](docs/screenshots/05-invoices.png)

### Quotation history

![Quotation history](docs/screenshots/06-history.png)

### Quotation document preview

![Quotation preview](docs/screenshots/07-quotation-preview.png)

### Invoice preview

![Invoice preview](docs/screenshots/08-invoice-preview.png)

## What the app does

- Create and edit MR swimming-pool quotations from templates or sample quotes
- Create Klean Tech quotations with product catalog, GST, and preview
- Create GST tax invoices and keep invoice history
- Export quotations and invoices as PDF and Word
- Keep company GSTIN, address, and terms on the existing document templates
- Restrict entry to allowlisted Google emails
- Recalculate quotation and invoice totals on the server
- Record login, logout, and document saves in an audit log

## Stack

- Next.js 15 App Router, React 19, TypeScript
- PostgreSQL and Prisma
- Google Identity Services for sign-in
- iron-session httpOnly cookies
- Puppeteer and `@sparticuz/chromium` for PDF
- `docx` for Word export
- Tailwind CSS

## Access

1. Open the app.
2. Click **Continue with Google**.
3. Use a Gmail address listed in `GOOGLE_ALLOWED_EMAILS`.

Unknown Google accounts cannot create an account. Interviewers cannot sign in unless their email is added to the allowlist for that session.

## Local setup

1. Install dependencies

   ```bash
   npm install
   ```

2. Copy the environment file

   ```bash
   copy .env.example .env
   ```

   Set at least:

   - `DATABASE_URL`
   - `SESSION_SECRET` with 32+ characters
   - `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_ALLOWED_EMAILS`

3. Create the schema

   For a database that was previously kept in sync with `prisma db push`:

   ```bash
   npx prisma db push
   ```

   For a fresh production database with a complete migration history:

   ```bash
   npx prisma migrate deploy
   ```

4. Seed the owner account and catalogs

   ```bash
   npm run db:seed
   ```

   Set `SEED_OWNER_EMAIL` to the owner Gmail. Staff accounts are created only when `SEED_EMPLOYEE1_EMAIL` or `SEED_EMPLOYEE2_EMAIL` are set, and those emails must also be allowlisted.

5. Run the app

   ```bash
   npm run dev
   ```

   Open [http://localhost:3005](http://localhost:3005).

## Local database with Docker

```bash
docker compose up -d
```

Then set:

```env
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5433/smartquotation?schema=public"
```

Port **5433** is used so this container does not collide with another Postgres on 5432.

## Production

Set these environment variables on the host:

- `DATABASE_URL`
- `SESSION_SECRET`
- `NODE_ENV=production`
- `GOOGLE_CLIENT_ID`
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- `GOOGLE_ALLOWED_EMAILS`

Build:

```bash
npx prisma generate && npx next build
```

Apply schema separately. Do not run `prisma db push` from the production build.

If this database was originally created with `db push`, baseline the existing migrations before using `migrate deploy`. See `HANDOVER.md`.

## Interview demo

1. Open the live app or the local app.
2. Sign in with an allowlisted Google account.
3. Show the dashboard, one quotation, PDF/Word export, and one invoice.
4. Mention that this is a private freelance app, not a public product.

More notes: `INTERVIEW.md`, `FEATURES.md`, `SECURITY.md`, `HANDOVER.md`.

## Security notes

- Username/password login is disabled. Entry is Google sign-in only.
- Unauthenticated API requests return 401.
- `/dev` preview routes are disabled in production.
- Quotation and invoice totals are recalculated on the server.
- Uploads require a session and are checked by type, size, and file signature.

## License

Private / client use.
