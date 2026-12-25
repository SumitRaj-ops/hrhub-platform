# Backend API

NestJS 10 + TypeScript service for the internal HR Hub Services HRMS.

## Local setup

1. Install Node.js 20 or newer.
2. From this directory run `npm install`.
3. Copy `.env.example` to `.env`; configure PostgreSQL, a random `JWT_SECRET` of at least 32 characters, and one-time initial admin credentials.
4. Run `npm run db:generate`, then `npm run db:migrate`.
5. Create the first Super Admin once: `npm run admin:create`. The script refuses to overwrite an existing account and stores only a bcrypt password hash.
6. Run `npm run start:dev`.

For GitHub-only setup, add repository Actions secrets named `DATABASE_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`, then run the **Create Initial Super Admin** workflow once. Use a unique password of at least 12 characters. Never paste credentials into chat, logs, source files, or commits. The workflow is intentionally manual and the script refuses to overwrite an existing account.

## API routes

- `GET /api/v1/health` — service health
- `POST /api/v1/auth/login` — login for an existing ACTIVE user
- `GET /api/v1/auth/me` — current user (Bearer access token required)

There is deliberately no public signup endpoint. Access tokens expire after 15 minutes and contain the user's role names. Role guard/decorator building blocks are included for protected HR routes.

## Production readiness

This is an implementation foundation, not a production-ready deployment. Before real employee data is used, add login rate limiting, secure browser session/HttpOnly cookie and CSRF handling, refresh/revocation strategy, password reset and MFA policy, security testing, HTTPS, monitoring, tested backups and privacy/access review.
