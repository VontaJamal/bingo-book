-- AlterTable
ALTER TABLE "club" ADD COLUMN     "isManga" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "club_round" ADD COLUMN     "upTo" INTEGER;
