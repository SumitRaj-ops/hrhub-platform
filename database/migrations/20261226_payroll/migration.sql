CREATE TYPE "PayrollStatus" AS ENUM ('DRAFT', 'PROCESSED', 'APPROVED', 'PAID');

CREATE TABLE "SalaryStructure" (
  "id" UUID NOT NULL,
  "employeeId" UUID NOT NULL,
  "basicSalary" DECIMAL(12,2) NOT NULL,
  "hra" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "otherEarnings" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "pfDeduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "esiDeduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "otherDeductions" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "effectiveFrom" DATE NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SalaryStructure_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SalaryStructure_employeeId_key" ON "SalaryStructure"("employeeId");
ALTER TABLE "SalaryStructure" ADD CONSTRAINT "SalaryStructure_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "PayrollRun" (
  "id" UUID NOT NULL,
  "month" INTEGER NOT NULL,
  "year" INTEGER NOT NULL,
  "status" "PayrollStatus" NOT NULL DEFAULT 'DRAFT',
  "employeeCount" INTEGER NOT NULL DEFAULT 0,
  "totalGross" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "totalDeductions" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "totalNet" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "processedAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PayrollRun_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PayrollRun_month_year_key" ON "PayrollRun"("month", "year");
CREATE INDEX "PayrollRun_status_year_month_idx" ON "PayrollRun"("status", "year", "month");

CREATE TABLE "Payslip" (
  "id" UUID NOT NULL,
  "payrollRunId" UUID NOT NULL,
  "employeeId" UUID NOT NULL,
  "basicSalary" DECIMAL(12,2) NOT NULL,
  "hra" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "otherEarnings" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "grossSalary" DECIMAL(12,2) NOT NULL,
  "pfDeduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "esiDeduction" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "otherDeductions" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "totalDeductions" DECIMAL(12,2) NOT NULL,
  "netSalary" DECIMAL(12,2) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Payslip_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Payslip_payrollRunId_employeeId_key" ON "Payslip"("payrollRunId", "employeeId");
CREATE INDEX "Payslip_employeeId_createdAt_idx" ON "Payslip"("employeeId", "createdAt");
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_payrollRunId_fkey" FOREIGN KEY ("payrollRunId") REFERENCES "PayrollRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payslip" ADD CONSTRAINT "Payslip_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;