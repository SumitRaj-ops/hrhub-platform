-- Recruitment permissions (idempotent).
INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'recruitment.job.read','View job openings'),
(gen_random_uuid(),'recruitment.job.create','Create job openings'),
(gen_random_uuid(),'recruitment.job.update','Update job opening status'),
(gen_random_uuid(),'recruitment.candidate.read','View candidates'),
(gen_random_uuid(),'recruitment.candidate.create','Add candidates'),
(gen_random_uuid(),'recruitment.candidate.update','Update candidate stages')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
AND p."key" IN ('recruitment.job.read','recruitment.job.create','recruitment.job.update','recruitment.candidate.read','recruitment.candidate.create','recruitment.candidate.update')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
