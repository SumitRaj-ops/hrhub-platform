CREATE TYPE "AttendanceStatus" AS ENUM ('PRESENT', 'LATE', 'HALF_DAY', 'ABSENT');
CREATE TYPE "AttendanceSource" AS ENUM ('OFFICE', 'FIELD');

CREATE TABLE "Shift" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT NOT NULL,
  "graceMinutes" INTEGER NOT NULL DEFAULT 10,
  "breakMinutes" INTEGER NOT NULL DEFAULT 60,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Shift_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Shift_code_key" ON "Shift"("code");

CREATE TABLE "Attendance" (
  "id" UUID NOT NULL,
  "employeeId" UUID NOT NULL,
  "shiftId" UUID,
  "workDate" DATE NOT NULL,
  "source" "AttendanceSource" NOT NULL,
  "status" "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
  "checkInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "checkOutAt" TIMESTAMP(3),
  "checkInLatitude" DOUBLE PRECISION,
  "checkInLongitude" DOUBLE PRECISION,
  "checkOutLatitude" DOUBLE PRECISION,
  "checkOutLongitude" DOUBLE PRECISION,
  "locationConsent" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Attendance_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Attendance_employeeId_workDate_key" ON "Attendance"("employeeId", "workDate");
CREATE INDEX "Attendance_workDate_status_idx" ON "Attendance"("workDate", "status");
CREATE INDEX "Attendance_shiftId_idx" ON "Attendance"("shiftId");
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_shiftId_fkey" FOREIGN KEY ("shiftId") REFERENCES "Shift"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "AttendanceBreak" (
  "id" UUID NOT NULL,
  "attendanceId" UUID NOT NULL,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMP(3),
  CONSTRAINT "AttendanceBreak_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AttendanceBreak_attendanceId_startedAt_idx" ON "AttendanceBreak"("attendanceId", "startedAt");
ALTER TABLE "AttendanceBreak" ADD CONSTRAINT "AttendanceBreak_attendanceId_fkey" FOREIGN KEY ("attendanceId") REFERENCES "Attendance"("id") ON DELETE CASCADE ON UPDATE CASCADE;