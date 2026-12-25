# Leave Management API

All routes use the global `/api/v1` prefix and require authentication.

## Employee
- `POST /leave/requests`: apply for leave with `leaveType`, `startDate`, `endDate`, and `reason`.
- `GET /leave/requests/me`: view own requests.
- `PATCH /leave/requests/:id/cancel`: cancel own pending request.

Leave types: `CASUAL`, `SICK`, `EARNED`, `UNPAID`, `OTHER`.
Dates are inclusive calendar days. Applications cannot start in the past or exceed 90 calendar days. Pending or approved overlapping requests are rejected.

## Approvers
- `GET /leave/requests/pending`: list pending requests.
- `PATCH /leave/requests/:id/decision`: body `{"decision":"APPROVED"|"REJECTED","note":"optional"}`.
- Super Admin, HR Admin and HR Executive may review all pending requests.
- Department Manager and Field Supervisor may review requests only from their direct reports.
- A leave request can be decided only once.

## Holidays
- `GET /leave/holidays?from=YYYY-MM-DD&to=YYYY-MM-DD`: list holidays.
- `POST /leave/holidays`: HR roles create a holiday. Required: `name`, `holidayDate`; optional: `isOptional`, `description`.

Every apply/cancel/decision/holiday-create operation is audited.
Leave balances, annual accrual rules, half-day/hourly leave, holiday/weekend exclusion and attendance/payroll integration are planned for a later phase. Apply the SQL migration and regenerate Prisma Client before testing.
