-- Audit log read permission (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'audit.log.read','View audit logs')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='audit.log.read'
WHERE r."name" IN ('Super Admin','HR Admin')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
