# Multi-Company SaaS Architecture Rollout

## Goal
Turn HR Hub into a shared SaaS platform where each customer company has isolated HR data, users, configuration, and reporting. Existing HR Hub Services data must remain intact.

## Current findings
- The current Prisma schema has no Company/Tenant entity or tenant key.
- Branch, Department, Designation, Employee, payroll, attendance, leave, recruitment, tasks, performance, expenses, assets, documents, announcements, notifications, and audit records are globally queried.
- Several business identifiers are globally unique (for example branch/department/designation codes, employeeCode, jobCode, assetCode, and payroll month/year). These need tenant-scoped uniqueness.
- Authentication loads global UserRole records and JWT context has no active company.
- Organization endpoints list and mutate records without a company scope.
- A Company label alone is not sufficient: tenant scope must be enforced in backend queries and relational integrity.

## Target design
1. Company is the tenant root. Each company has a stable UUID, name, slug, status, plan metadata, and timestamps.
2. CompanyMembership links a User to one or more Companies, with an active membership and company-scoped role assignment. Platform-level support access must be separate and audited.
3. Every tenant-owned table receives a non-null companyId after a safe backfill. This includes organization setup and all operational records, not just Employee.
4. JWT/request context contains the selected active company, validated against a live membership on every request. Company switching is an authenticated operation.
5. Every list/read/write query is scoped by the active company. IDs from another tenant must behave as not found/forbidden and must never be joined into a response.
6. Tenant-owned unique keys become composite unique constraints (companyId + business key). Foreign-key relationships between tenant-owned records must prevent cross-company references.
7. Background jobs, notifications, reports, file object keys, exports, and audit logs must retain company scope.
8. Platform owner/support actions are separate from customer roles and require audit trails.

## Safe migration sequence
- Phase A: schema inventory and target data model (this document).
- Phase B: add Company and CompanyMembership, create one initial company for existing HR Hub Services data, and backfill memberships without changing current login behavior.
- Phase C: add companyId to organization and employee tables; migrate unique constraints and add same-company relational checks.
- Phase D: propagate companyId to all transactional tables and file metadata; backfill through parent relations.
- Phase E: introduce active-company authentication/context and company-scoped roles.
- Phase F: scope every service/controller, reports, notifications, audit, storage, and all nested relation reads.
- Phase G: add isolation tests for cross-tenant reads, writes, IDs, relationships, reports, notifications, and files.
- Phase H: only then enable tenant onboarding and create a second customer company.

## Release safety gates
- Never create a second live tenant while any route or background workflow is unscoped.
- Keep the existing company as the only tenant until all tables and routes are scoped.
- Use additive, reversible migrations where practical; do not drop or rewrite existing customer data.
- Do not claim multi-tenant isolation or production readiness until automated cross-tenant tests pass.
