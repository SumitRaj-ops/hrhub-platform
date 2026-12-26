# HR Hub Services — Backup and Restore Runbook

This runbook applies to the single-company production HRMS.

## Current backup position

- Production database branch: `production` (Neon).
- A manual Neon snapshot named **HR Hub Services pre-final-completion backup** was created on 2026-12-26.
- Automatic Neon snapshot scheduling is not enabled for this project on its current plan.
- A Neon snapshot protects database state only. It is not a backup of uploaded employee documents or expense receipts stored in object storage.
- The repository contains a GitHub Actions offsite backup workflow at `.github/workflows/manual-backup.yml`, with a weekly Sunday 02:00 UTC schedule and a manual trigger. The schedule is not operational until all required GitHub Actions secrets are configured and a successful run is verified.

## Configure the manual offsite backup

Use an independent S3-compatible destination account and bucket. Do not use the same Neon bucket as the destination.

Add these repository Actions secrets in GitHub Settings → Secrets and variables → Actions:

| Secret | Purpose |
|---|---|
| `HRHUB_DATABASE_URL` | Production Neon PostgreSQL connection string with read access sufficient for `pg_dump` |
| `NEON_S3_ENDPOINT` | Neon Object Storage endpoint |
| `NEON_S3_ACCESS_KEY_ID` | Neon Object Storage access key |
| `NEON_S3_SECRET_ACCESS_KEY` | Neon Object Storage secret key |
| `BACKUP_S3_ENDPOINT` | Independent backup provider's S3 endpoint |
| `BACKUP_S3_REGION` | Destination region |
| `BACKUP_S3_ACCESS_KEY_ID` | Destination write credentials |
| `BACKUP_S3_SECRET_ACCESS_KEY` | Destination secret |
| `BACKUP_S3_BUCKET` | Destination bucket name |

Create a narrowly scoped Neon storage credential with read access to the private file bucket, and destination credentials with write/list/read permissions needed for verification. Never paste credentials into chat or commit them to GitHub.

After setting all secrets, open GitHub Actions → **HR Hub manual offsite backup** → Run workflow for the first run. The workflow exports the database with `pg_dump`, copies private employee/expense files to a timestamped prefix in the independent bucket, and verifies the copied data. Check the run logs for the explicit success message. Once a run succeeds, the workflow is scheduled weekly on Sunday at 02:00 UTC. A failed or unrun workflow is not a completed backup.

Configure lifecycle/retention on the independent destination according to the business retention policy. Keep backup access restricted and test restoration periodically. The workflow supports both manual runs and the weekly Sunday 02:00 UTC schedule. Scheduled runs will fail until all required secrets are configured; verify the first manual run succeeds before relying on the schedule.

## Required operating routine

1. Before every production schema migration or risky data change, create a named manual snapshot of the production branch.
2. Create another manual snapshot at least weekly while the system is in active use.
3. Record the snapshot name, creation time, and reason in the deployment/change log.
4. Run the offsite workflow after material data changes and at the interval approved by the business owner, once credentials are configured.
5. Restrict access to database snapshots, exports, and file backups to authorized administrators. Never commit database dumps, credentials, or uploaded employee files to GitHub.
6. Periodically rehearse restoration into a separate temporary branch/environment before treating the recovery process as proven.

## Database recovery procedure

1. Identify the last known-good snapshot and confirm its timestamp and source branch.
2. Restore that snapshot into a **new branch** first. Do not immediately replace the live production branch.
3. Connect a staging/test deployment to the restored branch and verify schema, users, employee records, attendance, leave, payroll, expenses, documents metadata, and audit records.
4. Compare the restored state with the expected recovery point and document any data loss since the snapshot.
5. Only after an authorized owner approves the recovery, schedule a maintenance window and perform the provider's branch-finalization/swap procedure.
6. Verify backend connectivity and perform the final HRMS acceptance checks after the swap.
7. Restore uploaded files from the independent object-storage backup if required, and confirm database file references match restored objects.

## Important safeguards

- Never run a restore directly over production as an untested first step.
- A point-in-time recovery window and snapshot retention depend on the Neon plan and project settings; confirm the available window in the Neon console before relying on it.
- A database snapshot is not a complete disaster-recovery plan until object-storage files, deployment configuration, and restore rehearsal are covered.
- Keep production and staging credentials separate. Never paste secrets into issues, chat, or source control.

## Current gaps to close before production acceptance

- Configure all GitHub Actions secrets and complete a successful offsite backup run.
- Set and document destination retention/lifecycle policy.
- Perform a restore rehearsal in an isolated branch, including at least one test object-storage file.
- Confirm the final backup/restore procedure with the business owner.
