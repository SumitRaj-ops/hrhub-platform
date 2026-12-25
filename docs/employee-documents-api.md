# Employee Documents API

All routes require a valid Bearer JWT.

- `GET /api/v1/employees/:employeeId/documents` — HR roles or the linked employee may list metadata for this employee.
- `POST /api/v1/employees/:employeeId/documents?documentType=PDF&displayName=Offer%20Letter` — HR roles only; multipart form field `file`.
- `GET /api/v1/employees/:employeeId/documents/:documentId/download` — HR roles or the linked employee; streams the private object after authorization.
- `DELETE /api/v1/employees/:employeeId/documents/:documentId` — HR roles only.

Accepted file types: PDF, JPEG, PNG. Maximum upload: 10 MiB. Files are stored in the private Neon Object Storage bucket `hrhub-employee-documents`; metadata and audit events are stored in PostgreSQL. No public object URLs are generated.
