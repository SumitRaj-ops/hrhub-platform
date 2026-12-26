-- Shift update permission (idempotent).
INSERT INTO "Permission" ("id","key","description")
VALUES (gen_random_uuid(),'shift.update','Update or deactivate attendance shifts')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id"
FROM "Role" r JOIN "Permission" p ON p."key"='shift.update'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
