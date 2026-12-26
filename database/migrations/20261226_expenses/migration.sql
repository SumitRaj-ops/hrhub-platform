CREATE TABLE "Expense" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "employeeId" UUID NOT NULL,
  "submittedById" UUID NOT NULL,
  "reviewedById" UUID,
  "category" VARCHAR(80) NOT NULL,
  "description" VARCHAR(2000) NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "expenseDate" DATE NOT NULL,
  "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  "decisionNote" VARCHAR(1000),
  "reviewedAt" TIMESTAMP(3),
  "paidAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Expense_amount_check" CHECK ("amount" > 0),
  CONSTRAINT "Expense_status_check" CHECK ("status" IN ('PENDING','APPROVED','REJECTED','PAID')),
  CONSTRAINT "Expense_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Expense_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Expense_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "Expense_employeeId_expenseDate_idx" ON "Expense"("employeeId","expenseDate");
CREATE INDEX "Expense_status_expenseDate_idx" ON "Expense"("status","expenseDate");
CREATE INDEX "Expense_submittedById_createdAt_idx" ON "Expense"("submittedById","createdAt");