# HR Hub — Complete HRMS Feature Roadmap

## Product goal
Build an original HRMS with feature coverage comparable to mature products such as SkizzleHR. This is a capability target, not a claim that every capability already exists. Do not copy third-party source code, branding, or proprietary UI.

## Fixed product boundaries
- Single-company application deployment.
- No multi-company or multi-tenant feature.
- No public job portal.
- No calling or telephony system.
- Recruitment remains an internal HR hiring workflow.

## Existing implemented foundation
- Authentication, role/permission controls, refresh sessions and login throttling.
- Dashboard, employee records, organization structure and employee self-service.
- Attendance, shifts, breaks and field attendance consent flow.
- Leave requests, half-day leave and holiday calendar.
- Salary structures, payroll runs, payslips and approved-leave summaries.
- Internal recruitment, candidates and resume handling.
- Tasks, performance reviews/goals, expenses and receipts, assets and asset history.
- Employee documents, notifications/announcements, reports and audit logs.

## Remaining parity work — implement before final acceptance
1. **Employee lifecycle:** onboarding checklists, document/asset issue checklist, probation tracking, confirmation, exit/clearance and final settlement workflow.
2. **Learning & development:** implemented foundation — course catalogue, lessons/resources, employee self-enrolment, completion tracking, assessments and completion certificate codes; extend with richer assessments, certificate PDF templates and reporting during parity hardening.
3. **Attendance depth:** implemented foundation — attendance regularization requests, overtime approvals, comp-off credits, configurable standard work minutes, overtime threshold, weekly-off policy and regularization/credit validity. Remaining: grace/late policy integration, overnight shifts, location/geofence policy controls and attendance exports. Location must only be collected with clear user action and consent.
4. **Leave policy depth:** implemented foundation — leave-type policies, employee balances, monthly/annual accrual, carry-forward caps, manual adjustments, holiday/weekend counting rules, calendar settings, auto-approval option and manager/HR approval workflow. Remaining: historical policy versioning, multi-stage approval routing, balance reconciliation and scheduled accrual/carry-forward jobs.
5. **Payroll depth:** existing salary structure, payroll run, approval and payslip foundation. Advanced payroll database foundation now added for configurable salary components, employee loans/advances, reimbursements and effective-dated statutory configuration. Implemented in first version: salary component setup/list, employee loan/advance request and HR/Accounts review, reimbursement request/review, statutory configuration storage, payroll self-service request screens, and payslip print-to-PDF/CSV export. Implemented: approved reimbursements are reserved to one payroll run and shown separately from salary gross on payslips; approved loan installments are reserved per payroll run and settled only when payroll is marked paid, with idempotent repayment records. Remaining: receipt uploads, richer component-to-salary-structure mapping, statutory calculations only after qualified review, and end-to-end authorization/export tests.
6. **Performance depth:** review cycles, configurable competencies, 360-degree feedback, goals/OKRs and manager/employee workflows.
7. **Employee experience:** self-service profile updates with approval, company announcements, policy acknowledgements, help/FAQ and responsive mobile UX/PWA improvements.
8. **Analytics:** configurable HR dashboards, headcount/attrition/attendance/leave/payroll reports, exports and access-scoped reporting.
9. **Integrations and operations:** email provider setup if approved, private-file malware scanning, offsite database and object-storage backups, restore rehearsal, monitoring and operational runbooks.
10. **AI assistance:** optional HR knowledge assistant with permission-aware retrieval, no autonomous payroll/employment decisions, and human approval for consequential actions.

## Latest implementation update (2026-12-26)
- Payroll reimbursement separation added to Prisma schema, API payroll-run calculation and employee payslip UI; additive production database migration applied.
- GitHub Actions CI and Render deployments are being rechecked for the latest payroll changes before marking them live.

## Delivery and acceptance rules
- Complete implementation work first; do not interrupt with manual page-by-page user testing.
- Build/CI checks and internal code/database checks may run during development.
- After feature work is declared complete, run one consolidated acceptance pass across every module and all seven roles using synthetic data in an isolated environment.
- Do not call the product 100% complete or production-ready until critical/high defects are closed, authorization is verified, database and uploaded-file backup/restore are rehearsed, and the business owner approves attendance, leave and payroll policies.
