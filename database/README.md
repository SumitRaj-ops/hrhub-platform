# Database

PostgreSQL database managed with Prisma. The canonical schema is `database/schema.prisma`; the migration history lives in `database/migrations/`.

## New database setup

1. Create an empty PostgreSQL database with a provider of your choice.
2. Copy `backend/.env.example` to `backend/.env` on your private development machine.
3. Set `DATABASE_URL` to the database connection string. Never commit this file or share the connection string in chat.
4. From the `backend/` folder run `npm install`.
5. Run `npm run db:generate` to generate Prisma Client.
6. Run `npm run db:deploy` to apply the checked-in migration history to the empty database.
7. Run `npm run admin:create` once, with private `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` set in the backend environment, to create the first Super Admin.
8. Start the API with `npm run start:dev`.

## Migration order

- `20261225_init`: users, roles, permissions, organization structure, employees and audit log.
- `20261226_attendance`: shifts, attendance and breaks.
- `20261226_leave`: holidays and leave requests.
- `20261226_payroll`: salary structures, payroll runs and payslips.

For an existing database, take a verified backup before applying migrations. Do not use `prisma migrate reset` on any database containing real data. For schema changes, create a new migration in development and review the SQL before deployment; do not edit an already-applied migration.

## Safety

Never commit real employee records, passwords, bank details, identity documents, production secrets or database URLs. Use synthetic development data only. Restrict database network access, enable TLS, configure automated backups and test restore procedures. Payroll rules must be reviewed by a qualified payroll/accounting professional before real salary processing.
