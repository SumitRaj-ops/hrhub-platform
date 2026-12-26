-- Add attendance summary snapshots to payslips without changing salary calculations.
ALTER TABLE "Payslip" ADD COLUMN "attendanceDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "presentDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "lateDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "halfDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "absentDays" INTEGER NOT NULL DEFAULT 0;
