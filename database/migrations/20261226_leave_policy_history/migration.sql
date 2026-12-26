CREATE TABLE "LeavePolicyHistory" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "leaveType" "LeaveType" NOT NULL,
  "version" INTEGER NOT NULL,
  "policySnapshot" JSONB NOT NULL,
  "changedById" UUID NOT NULL,
  "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LeavePolicyHistory_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LeavePolicyHistory_leaveType_version_key" ON "LeavePolicyHistory"("leaveType","version");
CREATE INDEX "LeavePolicyHistory_leaveType_changedAt_idx" ON "LeavePolicyHistory"("leaveType","changedAt");
