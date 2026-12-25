# Backend API

NestJS 10 + TypeScript service for the internal HR Hub Services HRMS.

## Local setup

1. Install Node.js 20 or newer.
2. From this directory run `npm install`.
3. Copy `.env.example` to `.env` and set a real PostgreSQL `DATABASE_URL`.
4. Run `npm run db:generate` after PostgreSQL/Prisma setup.
5. Run `npm run start:dev`.

The API prefix is `/api/v1`. Health check: `GET /api/v1/health`.

Authentication, business modules and live database integration are not yet enabled. Do not use this starter as a production service.
