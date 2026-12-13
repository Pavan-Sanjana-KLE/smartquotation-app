# SmartQuotation

Business web app for swimming-pool quotations, Klean Tech quotations, GST invoices, product catalogs, and PDF/Word export.

## Stack

- Next.js 15 (App Router), TypeScript
- PostgreSQL + Prisma ORM
- iron-session with httpOnly cookies
- bcrypt password hashes
- Puppeteer / `@sparticuz/chromium` for PDF
- `docx` for Word export

## Prerequisites

- Node.js 20+
- PostgreSQL 16+
- Optional: Docker, for the local database in `docker-compose.yml`

## Setup

1. Install dependencies

   ```bash
   npm install
   ```

2. Copy environment file

   ```bash
   copy .env.example .env
   ```

   Set:

   - `DATABASE_URL` — PostgreSQL connection string
   - `SESSION_SECRET` — unique value, at least 32 characters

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

   Owner login, unless you set `SEED_ADMIN_PASSWORD`:

   - Username: `admin`
   - Temporary password: `ChangeMe!Smart2026`

   Interview/demo login in development:

   - Username: `demo`
   - Password: `Demo!Smart2026`

   Staff accounts are created only when `SEED_EMPLOYEE1_EMAIL` / `SEED_EMPLOYEE2_EMAIL` are set.

   Google sign-in appears only when a Google client ID is configured. Only allowlisted emails can enter. Seed does **not** reset existing passwords unless `SEED_RESET_PASSWORD=true`.

5. Run locally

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
- `SESSION_SECRET` (unique, 32+ characters)
- `NODE_ENV=production`
- Optional Google: `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_ALLOWED_EMAILS`

Build:

```bash
npx prisma generate && npx next build
```

Apply schema separately. Do not run `prisma db push` from the production build.

If this database was originally created with `db push`, baseline the existing migrations before using `migrate deploy`. See `HANDOVER.md`.

## Security notes

- Demo login `admin` / `admin` is removed.
- Unauthenticated API requests return 401.
- `/dev` preview routes are disabled in production.
- Quotation and invoice totals are recalculated on the server.
- Uploads require a session and are checked by type, size, and file signature.

See `SECURITY.md` and `HANDOVER.md` for the full checklist.

## License

Private / client use.
