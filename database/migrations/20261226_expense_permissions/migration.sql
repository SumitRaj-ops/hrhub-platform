-- Expense permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'expense.read','View accessible expense claims'),
(gen_random_uuid(),'expense.create','Submit expense claims'),
(gen_random_uuid(),'expense.review','Approve or reject expense claims'),
(gen_random_uuid(),'expense.pay','Mark approved expense claims as paid')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Accounts','Department Manager','Field Supervisor','Employee')
AND p."key" IN ('expense.read','expense.create')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='expense.review'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='expense.pay'
WHERE r."name" IN ('Super Admin','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
