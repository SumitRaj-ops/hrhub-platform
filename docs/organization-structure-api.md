# Organization Structure API

All routes are under `/api/v1/organization` and require a valid access token.

## Access
- Read: Super Admin, HR Admin, HR Executive, Department Manager, Field Supervisor.
- Create/update: Super Admin, HR Admin, HR Executive.
- Every create/update writes an audit log entry.

## Branches
- `GET /branches` — list branches.
- `POST /branches` — create branch. Required: `name`, `code`. Optional: `address`, `city`, `state`.
- `PATCH /branches/:id` — update supplied fields; `isActive` can enable/disable a branch.

## Departments
- `GET /departments` — list departments.
- `POST /departments` — create department. Required: `name`, `code`. Optional: `description`.
- `PATCH /departments/:id` — update supplied fields.

## Designations
- `GET /designations` — list designations.
- `POST /designations` — create designation. Required: `title`, `code`. Optional: `description`.
- `PATCH /designations/:id` — update supplied fields.

## Notes
- IDs in update paths must be UUIDs.
- Codes are unique in their respective tables; duplicate codes return HTTP 409.
- Employee records link to these entities using `branchId`, `departmentId`, and `designationId`.
- Database migration and runtime tests are still required before production use.
