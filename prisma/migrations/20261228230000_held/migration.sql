-- AlterTable
ALTER TABLE "blocked" ADD COLUMN     "isHeld" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "like" TEXT,
ADD COLUMN     "nearby" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "why" TEXT;
