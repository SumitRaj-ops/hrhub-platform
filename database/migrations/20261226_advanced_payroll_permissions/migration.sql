-- Advanced payroll API permissions.
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'payroll.component.read','View salary components'),
(gen_random_uuid(),'payroll.component.manage','Manage salary components'),
(gen_random_uuid(),'payroll.loan.request','Request employee loan or advance'),
(gen_random_uuid(),'payroll.loan.read','View own or authorized employee loan requests'),
(gen_random_uuid(),'payroll.loan.review','Review employee loan requests'),
(gen_random_uuid(),'payroll.reimbursement.request','Submit reimbursement request'),
(gen_random_uuid(),'payroll.reimbursement.read','View own or authorized reimbursements'),
(gen_random_uuid(),'payroll.reimbursement.review','Review reimbursement requests'),
(gen_random_uuid(),'payroll.statutory.read','View statutory payroll configuration'),
(gen_random_uuid(),'payroll.statutory.manage','Manage statutory payroll configuration')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN
('payroll.component.read','payroll.loan.read','payroll.reimbursement.read','payroll.statutory.read')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN
('payroll.component.manage','payroll.loan.review','payroll.reimbursement.review','payroll.statutory.manage')
WHERE r."name" IN ('Super Admin','HR Admin','Accounts')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN
('payroll.loan.request','payroll.loan.read','payroll.reimbursement.request','payroll.reimbursement.read')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Accounts','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;