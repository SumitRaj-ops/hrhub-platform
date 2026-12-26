CREATE TABLE IF NOT EXISTS "LoginAttempt" ("keyHash" TEXT NOT NULL,"failures" INTEGER NOT NULL DEFAULT 0,"windowStartedAt" TIMESTAMP(3) NOT NULL,"blockedUntil" TIMESTAMP(3),"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("keyHash"));
CREATE INDEX IF NOT EXISTS "LoginAttempt_blockedUntil_idx" ON "LoginAttempt"("blockedUntil");
