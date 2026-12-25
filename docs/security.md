# Security Baseline

- Hash passwords with a modern password-hashing algorithm such as Argon2id or bcrypt using secure parameters.
- Prefer secure, HttpOnly, SameSite cookies for browser sessions; protect state-changing requests against CSRF.
- Apply role-based permissions on the server, not only by hiding frontend controls.
- Validate and normalize all input server-side.
- Rate-limit authentication and sensitive endpoints.
- Record audit events for login/security events and sensitive employee, payroll and permission changes.
- Encrypt traffic with HTTPS and protect database backups and employee documents.
- Restrict document access by employee/role and use private storage.
- Collect field GPS only when the employee explicitly starts a field attendance action; do not continuously track location by default.
- Never commit credentials, API keys, private employee data or production exports.
- Define retention, access review, incident response and backup-restore procedures before launch.

This is a baseline checklist, not a certification or a substitute for a security review.
