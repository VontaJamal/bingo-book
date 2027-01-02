-- CreateTable
CREATE TABLE "friend_link" (
    "userId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "friend_link_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "friend" (
    "id" TEXT NOT NULL,
    "a" TEXT NOT NULL,
    "b" TEXT NOT NULL,
    "makerId" TEXT NOT NULL,
    "code" TEXT,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "stoppedBy" TEXT,

    CONSTRAINT "friend_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "friend_link_key_key" ON "friend_link"("key");

-- CreateIndex
CREATE INDEX "friend_b_idx" ON "friend"("b");

-- CreateIndex
CREATE UNIQUE INDEX "friend_a_b_key" ON "friend"("a", "b");

-- AddForeignKey
ALTER TABLE "friend_link" ADD CONSTRAINT "friend_link_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friend" ADD CONSTRAINT "friend_a_fkey" FOREIGN KEY ("a") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "friend" ADD CONSTRAINT "friend_b_fkey" FOREIGN KEY ("b") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
