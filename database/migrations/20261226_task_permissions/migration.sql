-- Task permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'task.read','View assigned and accessible tasks'),
(gen_random_uuid(),'task.create','Create tasks'),
(gen_random_uuid(),'task.status.update','Update task status')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='task.read'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('task.create','task.status.update')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
