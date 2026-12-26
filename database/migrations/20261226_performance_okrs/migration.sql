CREATE TABLE "PerformanceObjective" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "ownerEmployeeId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "cycleName" TEXT NOT NULL,
  "periodStart" DATE NOT NULL,
  "periodEnd" DATE NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PerformanceObjective_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceObjective_status_check" CHECK ("status" IN ('DRAFT','ACTIVE','COMPLETED','CANCELLED')),
  CONSTRAINT "PerformanceObjective_period_check" CHECK ("periodEnd" >= "periodStart"),
  CONSTRAINT "PerformanceObjective_ownerEmployeeId_fkey" FOREIGN KEY ("ownerEmployeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "PerformanceObjective_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "PerformanceObjective_ownerEmployeeId_status_periodEnd_idx" ON "PerformanceObjective"("ownerEmployeeId","status","periodEnd");
CREATE INDEX "PerformanceObjective_createdById_createdAt_idx" ON "PerformanceObjective"("createdById","createdAt");
CREATE TABLE "PerformanceKeyResult" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "objectiveId" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "targetValue" DECIMAL(12,2) NOT NULL,
  "currentValue" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "unit" TEXT NOT NULL DEFAULT 'number',
  "dueDate" DATE,
  "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PerformanceKeyResult_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceKeyResult_targetValue_check" CHECK ("targetValue" > 0),
  CONSTRAINT "PerformanceKeyResult_currentValue_check" CHECK ("currentValue" >= 0),
  CONSTRAINT "PerformanceKeyResult_status_check" CHECK ("status" IN ('IN_PROGRESS','ACHIEVED','AT_RISK','CANCELLED')),
  CONSTRAINT "PerformanceKeyResult_objectiveId_fkey" FOREIGN KEY ("objectiveId") REFERENCES "PerformanceObjective"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "PerformanceKeyResult_objectiveId_status_idx" ON "PerformanceKeyResult"("objectiveId","status");
