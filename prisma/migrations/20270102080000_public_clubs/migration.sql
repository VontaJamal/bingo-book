-- AlterTable
ALTER TABLE "club" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "most" INTEGER;

-- AlterTable
ALTER TABLE "club_round" ADD COLUMN     "names" TEXT NOT NULL DEFAULT '';
