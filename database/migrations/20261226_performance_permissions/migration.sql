-- Performance permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'performance.read','View own or managed performance reviews'),
(gen_random_uuid(),'performance.review.create','Create performance reviews'),
(gen_random_uuid(),'performance.review.update','Update or acknowledge performance reviews'),
(gen_random_uuid(),'performance.goal.create','Add goals to draft performance reviews')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('performance.read','performance.review.update')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('performance.review.create','performance.goal.create')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
