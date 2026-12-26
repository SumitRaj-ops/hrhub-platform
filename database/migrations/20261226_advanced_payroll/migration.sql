-- Advanced payroll foundations: additive only; no live payroll amounts are changed.
CREATE TABLE "SalaryComponent" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "componentType" TEXT NOT NULL,
  "calculationType" TEXT NOT NULL DEFAULT 'FIXED',
  "defaultAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "isTaxable" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SalaryComponent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SalaryComponent_code_key" ON "SalaryComponent"("code");
CREATE INDEX "SalaryComponent_componentType_isActive_sortOrder_idx" ON "SalaryComponent"("componentType","isActive","sortOrder");

CREATE TABLE "EmployeeLoan" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "employeeId" UUID NOT NULL,
  "loanType" TEXT NOT NULL DEFAULT 'ADVANCE',
  "principal" DECIMAL(12,2) NOT NULL,
  "outstanding" DECIMAL(12,2) NOT NULL,
  "monthlyInstallment" DECIMAL(12,2) NOT NULL,
  "startMonth" INTEGER NOT NULL,
  "startYear" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "notes" TEXT,
  "requestedById" UUID NOT NULL,
  "approvedById" UUID,
  "approvedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "EmployeeLoan_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EmployeeLoan_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "EmployeeLoan_employeeId_status_idx" ON "EmployeeLoan"("employeeId","status");
CREATE INDEX "EmployeeLoan_status_startYear_startMonth_idx" ON "EmployeeLoan"("status","startYear","startMonth");

CREATE TABLE "Reimbursement" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "employeeId" UUID NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "expenseDate" DATE NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "receiptObjectKey" TEXT,
  "requestedById" UUID NOT NULL,
  "reviewedById" UUID,
  "reviewedAt" TIMESTAMP(3),
  "reviewNote" TEXT,
  "payrollRunId" UUID,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Reimbursement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Reimbursement_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Reimbursement_payrollRunId_fkey" FOREIGN KEY ("payrollRunId") REFERENCES "PayrollRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Reimbursement_employeeId_status_expenseDate_idx" ON "Reimbursement"("employeeId","status","expenseDate");
CREATE INDEX "Reimbursement_status_createdAt_idx" ON "Reimbursement"("status","createdAt");

CREATE TABLE "StatutoryPayrollConfig" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT false,
  "employeeRate" DECIMAL(8,4),
  "employerRate" DECIMAL(8,4),
  "wageCeiling" DECIMAL(12,2),
  "effectiveFrom" DATE NOT NULL,
  "effectiveTo" DATE,
  "notes" TEXT,
  "reviewedById" UUID,
  "reviewedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "StatutoryPayrollConfig_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StatutoryPayrollConfig_code_key" ON "StatutoryPayrollConfig"("code");
CREATE INDEX "StatutoryPayrollConfig_code_effectiveFrom_effectiveTo_idx" ON "StatutoryPayrollConfig"("code","effectiveFrom","effectiveTo");
