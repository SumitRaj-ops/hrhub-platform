# HR Hub Services — HRMS

Internal Human Resource Management System for **Human Resources Hub Services**.

This repository contains three separately organized layers:
- `frontend/` — responsive web and employee self-service interface
- `backend/` — application API and business logic
- `database/` — PostgreSQL schema, migrations and seed data

## Product scope
Employee records, office and field attendance, leave, payroll, recruitment, tasks, performance, expenses, assets, documents, notices and reports.

## User roles
Super Admin, HR Admin, HR Executive, Accounts, Department Manager, Field Supervisor and Employee.

## Architecture direction
- Frontend: Next.js + React + TypeScript (PWA-ready)
- Backend: Node.js + NestJS + TypeScript
- Database: PostgreSQL + Prisma
- API: REST
- Mobile: responsive PWA first; native app can follow later

## Development status
**Phase 1 — foundation** is being prepared. This repository currently contains planning and starter structure, not a production-ready HRMS.

## Security principles
Role-based access, password hashing, server-side validation, audit logs, private employee document storage, and GPS only during an explicitly initiated field-attendance action.

See `docs/requirements.md`, `docs/architecture.md` and `docs/security.md`.
