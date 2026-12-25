# Database

PostgreSQL database with Prisma schema.

## Setup

1. Provision a PostgreSQL database (local or managed).
2. Set `DATABASE_URL` in the backend environment using `backend/.env.example` as a template.
3. From `backend/`, install dependencies with `npm install`.
4. Generate the Prisma client: `npm run db:generate`.
5. Create the first development migration: `npm run db:migrate`.

Never commit real employee records, passwords, bank details, identity documents or production secrets. Use synthetic development data only.

The initial schema covers users, roles, permissions, branches, departments, designations, employees and audit logs. Additional HR modules will be added in later phases.
