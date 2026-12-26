CREATE TYPE "LifecycleType" AS ENUM ('ONBOARDING','EXIT');
CREATE TYPE "LifecycleStatus" AS ENUM ('OPEN','COMPLETED','CANCELLED');

CREATE TABLE "EmployeeLifecycleCase" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "employeeId" UUID NOT NULL,
  "type" "LifecycleType" NOT NULL,
  "status" "LifecycleStatus" NOT NULL DEFAULT 'OPEN',
  "effectiveDate" DATE,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployeeLifecycleCase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EmployeeLifecycleCase_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "EmployeeLifecycleTask" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "caseId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "isRequired" BOOLEAN NOT NULL DEFAULT TRUE,
  "completedAt" TIMESTAMP(3),
  "completedById" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployeeLifecycleTask_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EmployeeLifecycleTask_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "EmployeeLifecycleCase"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "EmployeeLifecycleCase_employeeId_type_status_idx" ON "EmployeeLifecycleCase"("employeeId","type","status");
CREATE INDEX "EmployeeLifecycleCase_status_effectiveDate_idx" ON "EmployeeLifecycleCase"("status","effectiveDate");
CREATE INDEX "EmployeeLifecycleTask_caseId_completedAt_idx" ON "EmployeeLifecycleTask"("caseId","completedAt");

INSERT INTO "Permission" ("id","key","description") VALUES
(gen_random_uuid(),'lifecycle.read','View employee onboarding and exit cases'),
(gen_random_uuid(),'lifecycle.create','Create employee onboarding and exit cases'),
(gen_random_uuid(),'lifecycle.update','Update lifecycle tasks and complete cases')
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id",p."id" FROM "Role" r CROSS JOIN "Permission" p
WHERE r."name" IN ('Super Admin','HR Admin','HR Executive')
AND p."key" IN ('lifecycle.read','lifecycle.create','lifecycle.update')
ON CONFLICT ("roleId","permissionId") DO NOTHING;
