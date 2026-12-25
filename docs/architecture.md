# Technical Architecture

## High-level flow
Browser / PWA → Next.js frontend → NestJS REST API → Prisma ORM → PostgreSQL.

Private employee files should be stored in private object storage, accessed through short-lived authorized URLs. Do not store uploaded documents in the public frontend directory.

## Repository boundaries
- `frontend/`: UI, routing, forms, client-side validation and API client.
- `backend/`: authentication, authorization, business rules, API endpoints and audit events.
- `database/`: Prisma schema, migrations and development seed data.
- `docs/`: requirements, architecture, security and operational notes.

## Initial data domains
Users, employees, roles, permissions, departments, designations, branches, shifts, attendance, leave requests, salary structures and audit logs.

## API conventions
- Version routes under `/api/v1`.
- Validate every request on the server.
- Use pagination and filtering for employee and report lists.
- Return consistent error shapes; never expose stack traces to clients.
- Enforce authorization on every protected endpoint.

## Environments
Use separate local/development, staging and production configurations. Secrets belong in environment variables or a managed secret store, never in Git.

## Deployment direction
Deploy frontend and backend as separate services where practical. Use a managed PostgreSQL service with automated backups. Final provider, domain, hosting plan and budget will be selected before production deployment; no live services are provisioned by this starter commit.
