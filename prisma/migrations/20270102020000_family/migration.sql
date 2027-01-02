-- CreateTable
CREATE TABLE "family" (
    "id" TEXT NOT NULL,
    "kidId" TEXT NOT NULL,
    "parentId" TEXT,
    "role" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "code" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),

    CONSTRAINT "family_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "family_key_key" ON "family"("key");

-- CreateIndex
CREATE INDEX "family_parentId_idx" ON "family"("parentId");

-- CreateIndex
CREATE UNIQUE INDEX "family_kidId_parentId_key" ON "family"("kidId", "parentId");

-- AddForeignKey
ALTER TABLE "family" ADD CONSTRAINT "family_kidId_fkey" FOREIGN KEY ("kidId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family" ADD CONSTRAINT "family_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
