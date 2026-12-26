-- Leave and holiday permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'leave.apply','Apply for own leave'),
(gen_random_uuid(),'leave.read.own','View own leave requests'),
(gen_random_uuid(),'leave.cancel.own','Cancel own pending leave requests'),
(gen_random_uuid(),'leave.review','Review and decide leave requests'),
(gen_random_uuid(),'holiday.read','View holiday calendar'),
(gen_random_uuid(),'holiday.create','Create holidays')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('leave.apply','leave.read.own','leave.cancel.own','holiday.read')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Accounts','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='leave.review'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='holiday.create'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
