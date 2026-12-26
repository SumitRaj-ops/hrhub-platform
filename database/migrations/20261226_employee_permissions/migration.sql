-- Employee module permissions (idempotent).
INSERT INTO "Permission" ("id", "key", "description")
VALUES
  (gen_random_uuid(), 'employee.read', 'View employee directory and profiles'),
  (gen_random_uuid(), 'employee.create', 'Create employee records'),
  (gen_random_uuid(), 'employee.update', 'Update employee records')
ON CONFLICT ("key") DO NOTHING;

-- Preserve the existing HR role boundaries.
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" = 'employee.read'
WHERE r."name" IN ('Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('employee.create', 'employee.update')
WHERE r."name" IN ('Super Admin', 'HR Admin', 'HR Executive')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
