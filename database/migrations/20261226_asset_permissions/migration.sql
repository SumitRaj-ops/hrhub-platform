-- Asset permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'asset.read','View assets'),
(gen_random_uuid(),'asset.create','Create assets'),
(gen_random_uuid(),'asset.assign','Assign assets to employees'),
(gen_random_uuid(),'asset.update','Update asset status')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('asset.read','asset.create','asset.assign','asset.update')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
