-- Add private receipt metadata to expense claims.
ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "receiptObjectKey" TEXT;
ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "receiptMimeType" TEXT;
ALTER TABLE "Expense" ADD COLUMN IF NOT EXISTS "receiptSizeBytes" INTEGER;
