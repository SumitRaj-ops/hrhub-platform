# Attendance Management API

All routes use the `/api/v1` prefix and require a valid access token.

## Employee self-service
- `POST /attendance/check-in`: body includes `source` (`OFFICE` or `FIELD`), optional `shiftId`, `notes`.
- `POST /attendance/check-out`: completes today's open attendance.
- `POST /attendance/break/start` and `POST /attendance/break/end`: start/end one break at a time.
- `GET /attendance/me`: today's attendance, shift and break records.

For FIELD check-in and check-out, the client must obtain one-time location permission and send `locationConsent: true`, `latitude` and `longitude`. The server stores only the submitted attendance coordinates; it does not continuously track devices. OFFICE attendance does not require GPS.

## HR and managers
- `GET /attendance?date=YYYY-MM-DD&employeeId=<uuid>&source=OFFICE&page=1&limit=25`: list daily attendance.
- `GET /attendance/shifts`: list shifts.
- `POST /attendance/shifts`: create a shift with `name`, `code`, `startTime`, `endTime`, optional `graceMinutes` and `breakMinutes`.

Read access: Super Admin, HR Admin, HR Executive, Department Manager, Field Supervisor.
Shift creation: Super Admin, HR Admin, HR Executive.
Employees can access only their own check-in/out, breaks and daily self-view endpoints.

## Time and status
- Work date is calculated in `Asia/Kolkata`.
- A check-in after shift start plus grace minutes is marked `LATE`; without a shift it is marked `PRESENT`.
- The database unique constraint prevents more than one attendance record per employee per work date.
- Overtime duration calculation, half-day rules, absence automation, shift assignment, approvals and payroll integration are future work.
- Apply the SQL migration and regenerate Prisma Client before runtime testing. This module has not yet been built or tested against a live database.
