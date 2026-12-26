-- Notification and announcement permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'notification.read.own','Read and manage own notifications'),
(gen_random_uuid(),'announcement.read','Read published announcements'),
(gen_random_uuid(),'announcement.manage','Create and publish announcements')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key" IN ('notification.read.own','announcement.read')
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor','Accounts','Employee')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='announcement.manage'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
