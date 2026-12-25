# Frontend

Next.js 15 + React 19 + TypeScript application for the HR Hub Services internal HRMS.

## Current screens
- `/` — responsive company HRMS dashboard and module navigation.
- `/employees` — employee directory preview with search and status filters.
- `/employees/new` — employee creation form preview with local validation only.
- `/employees/[id]` — employee profile template; no live record is fetched.
- `/organization` — branches, departments and designations workspace preview.
- `/payroll` — payroll workflow overview and documented API route references.
- `/login` — visual login form only; it is not connected to authentication yet.

## Run locally
1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Open `http://localhost:3000`

## Integration status
Dashboard metrics and payroll page are preview UI only. No live employee, attendance, leave, payroll or authentication data is fetched yet. Connect the frontend to the backend only after database migrations, backend build, API tests, secure cookie/session handling and role-based access checks are complete.
