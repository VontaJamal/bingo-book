-- CreateTable
CREATE TABLE "village_front" (
    "userId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "place" INTEGER NOT NULL,

    CONSTRAINT "village_front_pkey" PRIMARY KEY ("userId","memberId")
);

-- CreateIndex
CREATE INDEX "village_front_memberId_idx" ON "village_front"("memberId");

-- AddForeignKey
ALTER TABLE "village_front" ADD CONSTRAINT "village_front_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "village_front" ADD CONSTRAINT "village_front_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
