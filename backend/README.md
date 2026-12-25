# Backend API

NestJS 10 + TypeScript service for the internal HR Hub Services HRMS.

## Local setup

1. Install Node.js 20 or newer.
2. From this directory run `npm install`.
3. Copy `.env.example` to `.env`; configure PostgreSQL and generate a private random `JWT_SECRET` of at least 32 characters.
4. Run `npm run db:generate`, then `npm run db:migrate`.
5. Run `npm run start:dev`.

API routes:
- `GET /api/v1/health` — service health
- `POST /api/v1/auth/login` — login for an existing ACTIVE user
- `GET /api/v1/auth/me` — current user (Bearer access token required)

There is deliberately no public signup endpoint. Users and role assignments must be provisioned by a trusted administrator process. Access tokens expire after 15 minutes. Production deployment still requires HTTPS, rate limiting, refresh/session strategy, security review and tested backups.
