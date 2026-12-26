-- Phase B: introduce tenant registry and memberships without changing existing access paths.
CREATE TABLE IF NOT EXISTS "Company" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Company_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Company_slug_key" ON "Company"("slug");
CREATE INDEX IF NOT EXISTS "Company_status_name_idx" ON "Company"("status", "name");

CREATE TABLE IF NOT EXISTS "CompanyMembership" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "companyId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CompanyMembership_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CompanyMembership_companyId_userId_key" ON "CompanyMembership"("companyId", "userId");
CREATE INDEX IF NOT EXISTS "CompanyMembership_userId_isActive_idx" ON "CompanyMembership"("userId", "isActive");
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CompanyMembership_companyId_fkey') THEN
    ALTER TABLE "CompanyMembership" ADD CONSTRAINT "CompanyMembership_companyId_fkey"
      FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CompanyMembership_userId_fkey') THEN
    ALTER TABLE "CompanyMembership" ADD CONSTRAINT "CompanyMembership_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "Company" ("name", "slug", "status")
VALUES ('HR Hub Services', 'hr-hub-services', 'ACTIVE')
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "CompanyMembership" ("companyId", "userId", "isActive")
SELECT c."id", u."id", TRUE
FROM "Company" c
CROSS JOIN "User" u
WHERE c."slug" = 'hr-hub-services'
ON CONFLICT ("companyId", "userId") DO NOTHING;
