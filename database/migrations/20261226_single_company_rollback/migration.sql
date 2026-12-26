-- Revert the unused multi-company foundation. Existing HRMS business data is untouched.
DROP TABLE IF EXISTS "CompanyMembership";
DROP TABLE IF EXISTS "Company";
