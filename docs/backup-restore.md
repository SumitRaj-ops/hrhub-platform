# HR Hub Services — Backup and Restore Runbook

This runbook applies to the single-company production HRMS.

## Current backup position

- Production database branch: `production` (Neon).
- A manual Neon snapshot named **HR Hub Services pre-final-completion backup** was created on 2026-12-26.
- Automatic snapshot scheduling is not enabled for this project on its current plan. The schedule configuration attempt was rejected by Neon.
- Branch protection is also unavailable on the current plan.
- A Neon snapshot protects database state only. It is not a backup of uploaded employee documents or expense receipts stored in object storage.

## Required operating routine

1. Before every production schema migration or risky data change, create a named manual snapshot of the production branch.
2. Create another manual snapshot at least weekly while the system is in active use.
3. Record the snapshot name, creation time, and reason in the deployment/change log.
4. Keep a separate backup/export process for the private file-storage bucket used by employee documents and expense receipts. Do not assume a database snapshot includes these files.
5. Restrict access to database snapshots, exports, and file backups to authorized administrators. Never commit database dumps, credentials, or uploaded employee files to GitHub.
6. Periodically rehearse restoration into a separate temporary branch/environment before treating the recovery process as proven.

## Database recovery procedure

1. Identify the last known-good snapshot and confirm its timestamp and source branch.
2. Restore that snapshot into a **new branch** first. Do not immediately replace the live production branch.
3. Connect a staging/test deployment to the restored branch and verify schema, users, employee records, attendance, leave, payroll, expenses, documents metadata, and audit records.
4. Compare the restored state with the expected recovery point and document any data loss since the snapshot.
5. Only after an authorized owner approves the recovery, schedule a maintenance window and perform the provider's branch-finalization/swap procedure.
6. Verify backend connectivity and perform the final HRMS acceptance checks after the swap.
7. Restore uploaded files from the separately maintained object-storage backup if required, and confirm database file references match restored objects.

## Important safeguards

- Never run a restore directly over production as an untested first step.
- A point-in-time recovery window and snapshot retention depend on the Neon plan and project settings; confirm the available window in the Neon console before relying on it.
- A database snapshot is not a complete disaster-recovery plan until object-storage files, deployment configuration, and restore rehearsal are covered.
- Keep production and staging credentials separate. Never paste secrets into issues, chat, or source control.

## Current gaps to close before production acceptance

- Enable scheduled snapshots by moving to a plan that supports backup scheduling, or keep the manual snapshot routine above.
- Confirm and document the object-storage provider, bucket, retention, and independent backup/restore process.
- Perform a restore rehearsal in an isolated branch.
- Confirm the final backup/restore procedure with the business owner.
