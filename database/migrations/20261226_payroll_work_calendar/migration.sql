-- Snapshot configured work calendar and actual completed work minutes on payslips.
ALTER TABLE "Payslip" ADD COLUMN "scheduledWorkDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "weeklyOffDays" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Payslip" ADD COLUMN "standardWorkMinutes" INTEGER NOT NULL DEFAULT 480;
ALTER TABLE "Payslip" ADD COLUMN "workedMinutes" INTEGER NOT NULL DEFAULT 0;
