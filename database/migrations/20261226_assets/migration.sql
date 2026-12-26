CREATE TABLE "Asset" (
"id" UUID NOT NULL DEFAULT gen_random_uuid(),
"assetCode" VARCHAR(80) NOT NULL,
"name" VARCHAR(160) NOT NULL,
"category" VARCHAR(80) NOT NULL,
"serialNumber" VARCHAR(160),
"purchaseDate" DATE,
"purchaseCost" DECIMAL(12,2),
"status" VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
"assignedToId" UUID,
"createdById" UUID NOT NULL,
"notes" VARCHAR(2000),
"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
"updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
CONSTRAINT "Asset_pkey" PRIMARY KEY ("id"),
CONSTRAINT "Asset_assetCode_key" UNIQUE ("assetCode"),
CONSTRAINT "Asset_serialNumber_key" UNIQUE ("serialNumber"),
CONSTRAINT "Asset_purchaseCost_check" CHECK ("purchaseCost" IS NULL OR "purchaseCost" >= 0),
CONSTRAINT "Asset_status_check" CHECK ("status" IN ('AVAILABLE','ASSIGNED','MAINTENANCE','RETIRED')),
CONSTRAINT "Asset_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE,
CONSTRAINT "Asset_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE);
CREATE INDEX "Asset_status_category_idx" ON "Asset"("status","category");
CREATE INDEX "Asset_assignedToId_idx" ON "Asset"("assignedToId");