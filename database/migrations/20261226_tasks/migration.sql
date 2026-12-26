-- HR Hub Services: Tasks & Project Management
CREATE TABLE "Task" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "title" TEXT NOT NULL,
  "description" TEXT,
  "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
  "status" TEXT NOT NULL DEFAULT 'TODO',
  "dueDate" DATE,
  "assignedToId" UUID NOT NULL,
  "createdById" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Task_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Task_priority_check" CHECK ("priority" IN ('LOW','MEDIUM','HIGH','URGENT')),
  CONSTRAINT "Task_status_check" CHECK ("status" IN ('TODO','IN_PROGRESS','IN_REVIEW','COMPLETED','CANCELLED')),
  CONSTRAINT "Task_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "Employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "Task_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "Task_assignedToId_status_dueDate_idx" ON "Task"("assignedToId","status","dueDate");
CREATE INDEX "Task_createdById_createdAt_idx" ON "Task"("createdById","createdAt");
CREATE INDEX "Task_status_priority_dueDate_idx" ON "Task"("status","priority","dueDate");
CREATE TABLE "TaskActivity" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "taskId" UUID NOT NULL,
  "actorId" UUID NOT NULL,
  "action" TEXT NOT NULL,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TaskActivity_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TaskActivity_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TaskActivity_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "TaskActivity_taskId_createdAt_idx" ON "TaskActivity"("taskId","createdAt");
CREATE INDEX "TaskActivity_actorId_createdAt_idx" ON "TaskActivity"("actorId","createdAt");
