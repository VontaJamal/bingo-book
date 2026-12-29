-- CreateTable
CREATE TABLE "connection" (
    "a" TEXT NOT NULL,
    "b" TEXT NOT NULL,
    "askedBy" TEXT NOT NULL,
    "askedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),
    "refusedBy" TEXT,

    CONSTRAINT "connection_pkey" PRIMARY KEY ("a","b")
);

-- CreateIndex
CREATE INDEX "connection_b_idx" ON "connection"("b");

-- AddForeignKey
ALTER TABLE "connection" ADD CONSTRAINT "connection_a_fkey" FOREIGN KEY ("a") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection" ADD CONSTRAINT "connection_b_fkey" FOREIGN KEY ("b") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
