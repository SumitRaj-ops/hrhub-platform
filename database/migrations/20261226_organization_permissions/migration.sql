-- Organization module permissions (idempotent).
INSERT INTO "Permission" ("id", "key", "description")
VALUES
  (gen_random_uuid(), 'branch.read', 'View company branches'),
  (gen_random_uuid(), 'branch.create', 'Create company branches'),
  (gen_random_uuid(), 'branch.update', 'Update company branches'),
  (gen_random_uuid(), 'department.read', 'View departments'),
  (gen_random_uuid(), 'department.create', 'Create departments'),
  (gen_random_uuid(), 'department.update', 'Update departments'),
  (gen_random_uuid(), 'designation.read', 'View designations'),
  (gen_random_uuid(), 'designation.create', 'Create designations'),
  (gen_random_uuid(), 'designation.update', 'Update designations')
ON CONFLICT ("key") DO NOTHING;

-- Read access follows existing HR read roles.
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('branch.read', 'department.read', 'designation.read')
WHERE r."name" IN ('Super Admin', 'HR Admin', 'HR Executive', 'Department Manager', 'Field Supervisor')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;

-- Write access follows existing HR write roles.
INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" IN (
  'branch.create', 'branch.update',
  'department.create', 'department.update',
  'designation.create', 'designation.update'
)
WHERE r."name" IN ('Super Admin', 'HR Admin', 'HR Executive')
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
