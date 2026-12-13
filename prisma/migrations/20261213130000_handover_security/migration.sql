-- Additive handover/security fields. Safe to apply on databases previously synced with db push.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "username" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "failedLoginCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lockedUntil" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "lastLoginAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "mustChangePassword" BOOLEAN NOT NULL DEFAULT true;

UPDATE "User"
SET "username" = COALESCE(NULLIF(split_part("email", '@', 1), ''), 'admin')
WHERE "username" IS NULL OR "username" = '';

UPDATE "User" AS u
SET "username" = u."username" || '-' || substr(u."id", 1, 6)
WHERE EXISTS (
  SELECT 1
  FROM "User" AS other
  WHERE other."username" = u."username"
    AND other."id" <> u."id"
);

ALTER TABLE "User" ALTER COLUMN "username" SET DEFAULT 'admin';
ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "User_username_key" ON "User"("username");

-- Preserve columns that already exist on some live databases.
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "templateText" TEXT;
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "companyType" "CompanyType" DEFAULT 'MR_SWIMMING_POOLS';
ALTER TABLE "Product" ADD COLUMN IF NOT EXISTS "module" TEXT NOT NULL DEFAULT 'QUOTATION';
ALTER TABLE "ProductDatabase" ADD COLUMN IF NOT EXISTS "companyType" "CompanyType" NOT NULL DEFAULT 'MR_SWIMMING_POOLS';
