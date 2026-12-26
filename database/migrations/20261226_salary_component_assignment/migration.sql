CREATE TABLE "SalaryStructureComponent" (
 "id" UUID NOT NULL DEFAULT gen_random_uuid(),
 "salaryStructureId" UUID NOT NULL,
 "componentId" UUID NOT NULL,
 "amount" DECIMAL(12,2) NOT NULL,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "SalaryStructureComponent_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "SalaryStructureComponent_salaryStructureId_fkey" FOREIGN KEY ("salaryStructureId") REFERENCES "SalaryStructure"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "SalaryStructureComponent_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "SalaryComponent"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "SalaryStructureComponent_salaryStructureId_componentId_key" ON "SalaryStructureComponent"("salaryStructureId","componentId");
CREATE INDEX "SalaryStructureComponent_componentId_idx" ON "SalaryStructureComponent"("componentId");