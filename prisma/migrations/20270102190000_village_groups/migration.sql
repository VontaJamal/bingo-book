-- CreateTable
CREATE TABLE "village_group" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "village_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "village_group_member" (
    "groupId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "village_group_member_pkey" PRIMARY KEY ("groupId","userId")
);

-- CreateIndex
CREATE INDEX "village_group_userId_idx" ON "village_group"("userId");

-- CreateIndex
CREATE INDEX "village_group_member_userId_idx" ON "village_group_member"("userId");

-- AddForeignKey
ALTER TABLE "village_group" ADD CONSTRAINT "village_group_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "village_group_member" ADD CONSTRAINT "village_group_member_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "village_group"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "village_group_member" ADD CONSTRAINT "village_group_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
