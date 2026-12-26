-- Employee document permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'employee.document.read','View employee documents'),
(gen_random_uuid(),'employee.document.upload','Upload employee documents'),
(gen_random_uuid(),'employee.document.delete','Delete employee documents')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE p."key"='employee.document.read'
AND r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Accounts','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE p."key" IN ('employee.document.upload','employee.document.delete')
AND r."name" IN ('Super Admin','HR Admin','HR Executive')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
