-- AlterTable
ALTER TABLE "user" ADD COLUMN     "handle" TEXT,
ADD COLUMN     "isPrivate" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "user_handle_key" ON "user"("handle");
