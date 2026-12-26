-- Payroll run settlement ledger for approved employee loans.
CREATE TABLE "LoanRepayment" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "loanId" UUID NOT NULL,
  "payrollRunId" UUID NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "LoanRepayment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LoanRepayment_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "EmployeeLoan"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "LoanRepayment_payrollRunId_fkey" FOREIGN KEY ("payrollRunId") REFERENCES "PayrollRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "LoanRepayment_loanId_payrollRunId_key" ON "LoanRepayment"("loanId","payrollRunId");
CREATE INDEX "LoanRepayment_payrollRunId_status_idx" ON "LoanRepayment"("payrollRunId","status");
