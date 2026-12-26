# HR Hub Services — Final Acceptance Test Plan

This is a one-pass acceptance plan for the single-company HRMS. Run it only after feature implementation is declared complete. Do not interrupt feature work with page-by-page manual checks.

## Test environment and safety

- Prefer a staging deployment connected to a restored/test database.
- If staging is unavailable, use clearly marked test accounts and synthetic employee records only.
- Never use real employee salary, identity, bank, medical, or document data in screenshots or test fixtures.
- Do not send real payroll, email, SMS, or external candidate communications during testing.
- Record each result as Pass, Fail, Blocked, or Not Applicable, with role, timestamp, and evidence.
- Do not perform destructive tests against production (deleting employees, purging files, changing paid payroll, or restoring over production).

## Roles to cover

- Super Admin
- HR Admin
- HR Executive
- Accounts
- Department Manager
- Field Supervisor
- Employee

For every module, verify both an authorized role and at least one unauthorized role. Confirm the backend rejects unauthorized API calls; hiding a button alone is not sufficient.

## One-pass module checklist

### 1. Authentication and account security
- Sign in with valid credentials; reject invalid credentials with a generic error.
- Confirm login throttling after repeated failures and that the lockout expires as configured.
- Refresh the page and open a new tab; verify the session restores without storing access tokens in browser storage.
- Verify refresh-token rotation, expired/revoked session rejection, logout, and logout-all-sessions behavior.
- Verify inactive users cannot refresh or access protected endpoints.
- Confirm protected pages and APIs redirect/reject unauthenticated users.

### 2. Dashboard and navigation
- Confirm dashboard loads for each role with only permitted data/actions.
- Open every navigation destination on mobile and desktop.
- Confirm empty states, loading states, validation errors, and API failure states are usable.

### 3. Employees and organization
- Create, view, edit, search, filter, and deactivate a synthetic employee.
- Verify required fields, duplicate identifiers, department/designation relationships, and access restrictions.
- Confirm employees can see only their permitted profile data.

### 4. Attendance and shifts
- Check in, start/end a break, and check out; verify timestamps and daily totals.
- Verify duplicate or invalid transitions are rejected.
- Test shift assignment and attendance review with permitted roles.
- Test field attendance location permission only after explicitly choosing field attendance.
- Verify late check-in notification to the direct manager.

### 5. Leave and holidays
- Submit full-day and single-day half-day leave.
- Verify approval, rejection, cancellation, overlapping dates, invalid ranges, and role permissions.
- Create a holiday and verify it appears in the calendar and triggers the intended notification.
- Confirm leave calculations follow configured policy; do not assume weekends/holidays are excluded unless policy says so.
- Verify cancellation notifications for pending leave.

### 6. Payroll and payslips
- Configure an effective-dated salary structure and confirm historical structures remain intact.
- Generate a payroll period, inspect earnings/deductions/net pay, approve, mark paid, and open payslips using synthetic values.
- Verify approved leave-day summaries and half-day counts.
- Verify PF/ESI and tax values are treated as manually configured unless the company has separately approved statutory rules.
- Confirm employees cannot see another employee's payslip.

### 7. Recruitment
- Create a job opening, add a synthetic candidate, update candidate stage, and download an authorized resume.
- Verify file type/size validation, permissions, and notifications to the job creator.
- Do not contact real candidates during acceptance testing.

### 8. Tasks and performance
- Create and assign a task, update its status, and verify the correct parties receive notifications.
- Verify team/department visibility and unauthorized access restrictions.
- Create performance goals/reviews and confirm the intended employee/manager visibility.

### 9. Expenses and receipts
- Submit a synthetic expense with a valid PDF/JPEG/PNG receipt.
- Verify receipt download, replace, approval/rejection, and payment flow.
- Reject oversized, unsupported, and invalid-signature files.
- Confirm private files cannot be fetched by an unauthorized user.

### 10. Assets and asset history
- Create an asset, assign/reassign it, and change its status.
- Verify each relevant action is recorded in asset history and visible only to permitted roles.

### 11. Employee documents
- Upload and download permitted synthetic documents.
- Verify private access controls, file type/size validation, and audit events.
- Confirm no public bucket/object URL exposes a private document.

### 12. Notifications and announcements
- Verify in-app notification creation, unread/read state, navigation links, and recipient scoping.
- Test announcement audiences (ALL, HR, EMPLOYEES), publish-now, and draft publication.
- Confirm actors are excluded where designed and unrelated roles/users do not receive restricted announcements.
- Email delivery is out of scope until a provider is configured.

### 13. Reports, audit logs, and permissions
- Compare report totals with the synthetic source records.
- Verify audit entries for sensitive create/update/approve/pay actions.
- Confirm users cannot read audit logs or reports beyond their permission scope.
- Attempt direct API access with insufficient permissions and confirm server-side denial.

### 14. Backup, restore, and file recovery
- Create a fresh named database snapshot before the rehearsal.
- Restore into an isolated branch/environment, never over production as the first step.
- Verify restored users, employees, attendance, leave, payroll, expenses, metadata, and audit records.
- Separately restore a test object-storage file and verify its database reference.
- Record actual recovery point and recovery time. Mark this section Blocked if independent file backup or restore rehearsal is not configured.

## Completion criteria

Acceptance is complete only when:
- Every applicable test has a recorded result.
- No unresolved critical/high-severity defect remains.
- Role-based API authorization is verified.
- Backup and restore, including private uploaded files, has been rehearsed.
- Company-specific attendance, leave, and payroll policies are approved by the business owner.
- The business owner signs off before real employee use.

A successful frontend/backend build is not a substitute for this acceptance pass.
