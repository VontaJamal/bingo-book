-- AlterTable
-- The default is worked out for each row, so the accounts that are already there get their own too.
ALTER TABLE "user" ADD COLUMN "code" TEXT NOT NULL DEFAULT (floor(random() * 900000000) + 100000000)::bigint::text;

-- CreateIndex
CREATE UNIQUE INDEX "user_code_key" ON "user"("code");
