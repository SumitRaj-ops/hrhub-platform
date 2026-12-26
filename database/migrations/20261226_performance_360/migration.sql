CREATE TABLE "PerformanceReviewParticipant" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "reviewId" UUID NOT NULL,
  "reviewerEmployeeId" UUID NOT NULL,
  "reviewerType" TEXT NOT NULL DEFAULT 'PEER',
  "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
  "rating" DECIMAL(3,2),
  "strengths" TEXT,
  "improvements" TEXT,
  "feedback" TEXT,
  "submittedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PerformanceReviewParticipant_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PerformanceReviewParticipant_reviewerType_check" CHECK ("reviewerType" IN ('SELF','MANAGER','PEER','DIRECT_REPORT')),
  CONSTRAINT "PerformanceReviewParticipant_rating_check" CHECK ("rating" IS NULL OR ("rating" >= 0 AND "rating" <= 5)),
  CONSTRAINT "PerformanceReviewParticipant_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "PerformanceReview"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "PerformanceReviewParticipant_reviewerEmployeeId_fkey" FOREIGN KEY ("reviewerEmployeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "PerformanceReviewParticipant_reviewId_reviewerEmployeeId_key" ON "PerformanceReviewParticipant"("reviewId","reviewerEmployeeId");
CREATE INDEX "PerformanceReviewParticipant_reviewerEmployeeId_submittedAt_idx" ON "PerformanceReviewParticipant"("reviewerEmployeeId","submittedAt");
