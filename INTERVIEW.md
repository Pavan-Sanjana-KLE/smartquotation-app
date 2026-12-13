# Interview notes

SmartQuotation is a freelance business app for one company. The owner and one or two employees use the same hosted app from laptop or phone.

## Demo login

Use the interview account, not the client owner password:

- Username: `demo`
- Password: `Demo!Smart2026`

This account does not force a password change, so a live demo can start immediately.

The client owner account is separate:

- Username: `admin`
- Temporary password: `ChangeMe!Smart2026`
- First login asks for a new password

## What to say in an interview

- This is a private internal tool, not a public signup product.
- Username/password is the handover login and the interview login.
- Google sign-in is optional and only works for allowlisted company emails.
- Unknown Google accounts cannot create themselves an account.
- Passwords are hashed. Sessions are httpOnly cookies.
- Failed logins lock the account and are rate-limited.
- Quotation and invoice totals are recalculated on the server.
- Login, logout, password changes, and document saves are written to an audit log.

## Local demo

```bash
npm run db:seed
npm run dev
```

Open [http://localhost:3005](http://localhost:3005) and sign in as `demo`.
