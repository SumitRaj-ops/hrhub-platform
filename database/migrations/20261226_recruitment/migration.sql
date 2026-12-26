-- Recruitment module: job openings, candidates, and candidate activity history.
CREATE TABLE IF NOT EXISTS "JobOpening" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" TEXT NOT NULL,
  "jobCode" TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "employmentType" TEXT NOT NULL DEFAULT 'FULL_TIME',
  "location" TEXT,
  "salaryMin" DECIMAL(12,2),
  "salaryMax" DECIMAL(12,2),
  "status" TEXT NOT NULL DEFAULT 'DRAFT',
  "departmentId" UUID,
  "openingDate" DATE,
  "closingDate" DATE,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "JobOpening_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "JobOpening_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "JobOpening_salary_range_check" CHECK ("salaryMin" IS NULL OR "salaryMax" IS NULL OR "salaryMax" >= "salaryMin"),
  CONSTRAINT "JobOpening_status_check" CHECK ("status" IN ('DRAFT','OPEN','ON_HOLD','CLOSED','CANCELLED'))
);
CREATE INDEX IF NOT EXISTS "JobOpening_status_createdAt_idx" ON "JobOpening"("status","createdAt");
CREATE INDEX IF NOT EXISTS "JobOpening_departmentId_idx" ON "JobOpening"("departmentId");

CREATE TABLE IF NOT EXISTS "Candidate" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "jobOpeningId" UUID NOT NULL,
  "firstName" TEXT NOT NULL,
  "lastName" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "resumeObjectKey" TEXT,
  "source" TEXT,
  "stage" TEXT NOT NULL DEFAULT 'APPLIED',
  "rating" INTEGER,
  "notes" TEXT,
  "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Candidate_jobOpeningId_fkey" FOREIGN KEY ("jobOpeningId") REFERENCES "JobOpening"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Candidate_stage_check" CHECK ("stage" IN ('APPLIED','SHORTLISTED','INTERVIEW','SELECTED','REJECTED','WITHDRAWN')),
  CONSTRAINT "Candidate_rating_check" CHECK ("rating" IS NULL OR ("rating" >= 1 AND "rating" <= 5))
);
CREATE INDEX IF NOT EXISTS "Candidate_jobOpeningId_stage_idx" ON "Candidate"("jobOpeningId","stage");
CREATE INDEX IF NOT EXISTS "Candidate_email_idx" ON "Candidate"("email");

CREATE TABLE IF NOT EXISTS "CandidateActivity" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "candidateId" UUID NOT NULL,
  "actorUserId" UUID,
  "action" TEXT NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CandidateActivity_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CandidateActivity_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "CandidateActivity_candidateId_createdAt_idx" ON "CandidateActivity"("candidateId","createdAt");
