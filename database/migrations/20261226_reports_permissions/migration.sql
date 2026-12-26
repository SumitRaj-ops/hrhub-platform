-- Reports overview permission (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'report.overview.read','View HR reports overview')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='report.overview.read'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
