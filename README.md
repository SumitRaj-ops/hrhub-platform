# HR Hub Services — HRMS

Internal Human Resource Management System for **HR Hub Services**.

This repository contains three separately organized layers:
- `frontend/` — responsive web and employee self-service interface
- `backend/` — NestJS application API and business logic
- `database/` — PostgreSQL schema, migrations and seed data

## Product scope

Single-company HRMS for employee records, organization structure, office and field attendance, shifts, leave and holidays, payroll and payslips, recruitment, tasks, performance, expenses and receipt files, assets and asset history, employee documents, notifications, announcements, audit logs and reports.

**Deployment:** frontend and backend are deployed on Render; PostgreSQL is hosted on Neon. See the deployment URLs in the project handover notes maintained by the project owner.

## User roles

Super Admin, HR Admin, HR Executive, Accounts, Department Manager, Field Supervisor and Employee.

## Architecture

- Frontend: Next.js + React + TypeScript
- Backend: Node.js + NestJS + TypeScript
- Database: PostgreSQL + Prisma
- API: REST
- Mobile: responsive web interface (PWA/native app work is separate)

## Current implementation status

The core HRMS modules and their API/UI integrations have been implemented and deployed. Recent additions include private expense receipt upload/download, asset history, half-day leave, approved-leave summaries on payslips, effective-dated salary history, multi-scope database-backed login throttling (email, IP and email/IP pair), stale login-attempt cleanup, and session restoration in the frontend.

The project is **not yet certified as production-ready**. A complete end-to-end test pass across every role and module, security review, backup/restore rehearsal, and company-specific policy configuration are still required before real operational use.

## Important operational limitations

- This is a **single-company** HRMS. Multi-company / multi-tenant functionality is intentionally out of scope.
- Payroll currently uses configured salary components and manually supplied PF/ESI deductions. It does not claim automatic statutory tax, PF or ESI compliance. Have payroll rules reviewed by a qualified professional before paying staff.
- Approved leave days are summarized on payslips; salary deductions are not automatically inferred from leave.
- Leave accrual, working-day/weekend rules and holiday-based leave calculations require the company's written policy and configuration.
- Email delivery and malware scanning for uploaded files are not configured.
- Authentication uses 15-minute bearer access tokens, 30-day rotating refresh tokens in HttpOnly/Secure/SameSite cookies, server-side refresh-session revocation, and automatic access-token renewal. Access tokens are held in memory only; a full independent security assessment is still required.
- GPS is requested only during an explicitly initiated field-attendance action.

## Security principles

Role/permission checks, password hashing, server-side validation, audit logs, private document/receipt storage and database-backed login throttling are implemented. These controls still require a full security and operational review.

## Operations

- Backup and restore procedure: [docs/backup-restore.md](docs/backup-restore.md).
- Final one-pass acceptance plan: [docs/final-acceptance-test-plan.md](docs/final-acceptance-test-plan.md).\n- Complete HRMS feature parity roadmap: [docs/skizzlehr-parity-roadmap.md](docs/skizzlehr-parity-roadmap.md).

## Final acceptance checklist

- [ ] Run end-to-end tests for every module and role.
- [ ] Verify all navigation, forms, uploads/downloads, approvals and error states on mobile and desktop.
- [ ] Confirm backup and restore procedure.
- [ ] Review payroll, leave and attendance policies with the company.
- [ ] Complete security review and configure email/file-scanning infrastructure as required.
- [ ] Obtain business-owner acceptance before live employee use.
