-- Attendance permissions (idempotent).
INSERT INTO "Permission" ("id","key","description")
VALUES
(gen_random_uuid(),'attendance.read','View organization attendance records and shifts'),
(gen_random_uuid(),'shift.create','Create attendance shifts')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='attendance.read'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive','Department Manager','Field Supervisor')
ON CONFLICT ("roleId","permissionId") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r JOIN "Permission" p ON p."key"='shift.create'
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
