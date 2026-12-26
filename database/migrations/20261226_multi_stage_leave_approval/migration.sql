ALTER TABLE "LeaveRequest" ADD COLUMN "currentApprovalStage" TEXT NOT NULL DEFAULT 'MANAGER';
CREATE TABLE "LeaveApprovalStep" (
 "id" UUID NOT NULL DEFAULT gen_random_uuid(),
 "requestId" UUID NOT NULL,
 "stage" TEXT NOT NULL,
 "sequence" INTEGER NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'PENDING',
 "approverId" UUID,
 "decisionNote" TEXT,
 "decidedAt" TIMESTAMP(3),
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "LeaveApprovalStep_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "LeaveApprovalStep_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "LeaveRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "LeaveApprovalStep_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LeaveApprovalStep_requestId_sequence_key" ON "LeaveApprovalStep"("requestId","sequence");
CREATE INDEX "LeaveApprovalStep_stage_status_idx" ON "LeaveApprovalStep"("stage","status");
CREATE INDEX "LeaveApprovalStep_requestId_status_idx" ON "LeaveApprovalStep"("requestId","status");

-- Backfill pending requests created before staged approvals were introduced.
UPDATE "LeaveRequest" lr
SET "currentApprovalStage" = CASE WHEN e."managerId" IS NULL THEN 'HR' ELSE 'MANAGER' END
FROM "Employee" e
WHERE e."id" = lr."employeeId" AND lr."status" = 'PENDING';

INSERT INTO "LeaveApprovalStep" ("requestId","stage","sequence","status")
SELECT lr."id", lr."currentApprovalStage", 1, 'PENDING'
FROM "LeaveRequest" lr
WHERE lr."status" = 'PENDING'
  AND NOT EXISTS (
    SELECT 1 FROM "LeaveApprovalStep" st WHERE st."requestId" = lr."id"
  );
