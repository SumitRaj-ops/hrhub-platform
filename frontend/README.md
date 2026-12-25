# Frontend

Next.js 15 + React 19 + TypeScript application for the HR Hub Services internal HRMS.

## Current screens
- `/` — HRMS dashboard and module navigation (summary cards remain placeholders).
- `/login` — calls `POST /api/v1/auth/login`.
- `/employees` — authenticated employee directory with search and status filter.
- `/employees/new` — creates employee records through `POST /api/v1/employees`.
- `/employees/[id]` — fetches an employee profile from `GET /api/v1/employees/:id`.
- `/organization` — lists and creates branches, departments and designations through the organization API.
- `/payroll` — payroll workflow overview; live payroll data is not connected yet.

## Local setup
1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`.
3. Set `NEXT_PUBLIC_API_URL` to the backend API base URL (default: `http://localhost:4000/api/v1`).
4. Start the backend and configure its `FRONTEND_URL` to the frontend origin.
5. Start the frontend: `npm run dev`
6. Open `http://localhost:3000`.

## Authentication and security status
- The frontend calls the existing bearer-token login API.
- The access token is held in React memory only; it is not written to localStorage or sessionStorage. A browser refresh clears the session and requires signing in again.
- The current backend returns the bearer token in JSON. This is an integration baseline, not production-grade session security. Before real employee data is used, implement secure HttpOnly SameSite cookies, CSRF protection, token refresh/revocation, login rate limiting, HTTPS, security tests and a role/access review.
- Employee endpoints are protected by backend JWT and role guards. Unauthorized API access is rejected by the backend.
- Do not put production credentials, employee personal data, bank details or identity documents in this repository.

## Not yet connected
Dashboard metrics, attendance, leave, payroll, recruitment, employee document storage and edit-profile workflows are not live. The API integration has not yet been compiled or runtime-tested, and the database migrations/admin account have not been provisioned against a real database.
