DROP INDEX IF EXISTS "SalaryStructure_employeeId_key";
CREATE INDEX IF NOT EXISTS "SalaryStructure_employeeId_effectiveFrom_idx" ON "SalaryStructure"("employeeId","effectiveFrom");
CREATE UNIQUE INDEX IF NOT EXISTS "SalaryStructure_one_active_per_employee_key" ON "SalaryStructure"("employeeId") WHERE "isActive" = TRUE;
