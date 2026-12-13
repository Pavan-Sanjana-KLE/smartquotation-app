# Interview notes

SmartQuotation is a freelance business app for one company. The owner and one or two employees use the same hosted app from laptop or phone.

## Demo login

Open the app and sign in with an allowlisted Google account. There is no username/password login and no demo password.

## What to say in an interview

- This is a private internal tool, not a public signup product.
- Entry is Google sign-in for allowlisted company emails only.
- Unknown Google accounts cannot create themselves an account.
- Sessions are httpOnly cookies.
- Quotation and invoice totals are recalculated on the server.
- Login, logout, and document saves are written to an audit log.

## Local demo

```bash
npm run db:seed
npm run dev
```

Open [http://localhost:3005](http://localhost:3005) and continue with the allowlisted Google account.
