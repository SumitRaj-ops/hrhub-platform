ALTER TABLE "Employee" ADD COLUMN IF NOT EXISTS "shiftId" UUID;
CREATE INDEX IF NOT EXISTS "Employee_shiftId_idx" ON "Employee"("shiftId");
DO $$ BEGIN
  ALTER TABLE "Employee" ADD CONSTRAINT "Employee_shiftId_fkey"
    FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;