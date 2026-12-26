-- Payroll permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'payroll.salary.manage','Create or update employee salary structures'),
(gen_random_uuid(),'payroll.salary.read','View employee salary structures'),
(gen_random_uuid(),'payroll.run.manage','Create payroll runs'),
(gen_random_uuid(),'payroll.run.read','View payroll runs'),
(gen_random_uuid(),'payroll.run.approve','Approve payroll runs'),
(gen_random_uuid(),'payroll.run.pay','Mark approved payroll runs as paid'),
(gen_random_uuid(),'payroll.payslip.read.own','View own payslips')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('payroll.salary.manage','payroll.salary.read','payroll.run.manage','payroll.run.read')
WHERE r."name" IN ('Super Admin','HR Admin','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('payroll.run.approve','payroll.run.pay')
WHERE r."name" IN ('Super Admin','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='payroll.payslip.read.own'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Accounts','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
