# Payroll Management API

All endpoints use the global `/api/v1` prefix and require authentication.

## Salary structure
- `POST /payroll/salary-structures` — Super Admin, HR Admin or Accounts.
- Required: `employeeId`, `basicSalary`, `effectiveFrom`.
- Optional monthly amounts: `hra`, `otherEarnings`, `pfDeduction`, `esiDeduction`, `otherDeductions`.
- `GET /payroll/salary-structures/:employeeId` — payroll roles only.

The current implementation stores one active salary structure per employee. Updating it replaces the current structure; salary history/versioning is a future improvement.

## Payroll run
- `POST /payroll/runs` with `month` (1–12) and `year`: creates monthly payslips for active employees with an active salary structure effective by the end of that month.
- `GET /payroll/runs`: list payroll runs.
- `PATCH /payroll/runs/:id/approve`: Super Admin or Accounts.
- `PATCH /payroll/runs/:id/mark-paid`: Super Admin or Accounts.

A month/year can be processed only once. Payroll state progresses PROCESSED → APPROVED → PAID. Payslips are snapshots and do not change when a salary structure is edited later.

## Employee self-service
- `GET /payroll/payslips/me`: own approved/paid payslips.
- `GET /payroll/payslips/:id`: own payslip; payroll roles can view all.

## Important calculation scope
Amounts are configured monthly values. Gross = basic + HRA + other earnings. Net = gross − PF deduction − ESI deduction − other deductions. PF and ESI are stored as supplied amounts; this module does not determine statutory eligibility, wage ceilings, contribution rates, tax, professional tax, or employer contributions. Validate current Indian statutory rules and company policy with qualified payroll/accounting support before live payroll. Attendance-based proration, unpaid-leave deductions, overtime, arrears, bank transfer files, PDF payslips, salary history and full statutory compliance are future work.
