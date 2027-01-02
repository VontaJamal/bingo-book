-- CreateTable
CREATE TABLE "club" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "invite" TEXT,
    "inviteEndsAt" TIMESTAMP(3),
    "days" INTEGER NOT NULL,
    "isPicking" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "club_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "club_member" (
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "club_member_pkey" PRIMARY KEY ("clubId","userId")
);

-- CreateTable
CREATE TABLE "club_ask" (
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "invite" TEXT NOT NULL,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isRefused" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "club_ask_pkey" PRIMARY KEY ("clubId","userId")
);

-- CreateTable
CREATE TABLE "club_round" (
    "id" TEXT NOT NULL,
    "clubId" TEXT NOT NULL,
    "anime" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "cover" TEXT NOT NULL,
    "color" TEXT,
    "episodes" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "club_round_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "club_take" (
    "roundId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "isTakenDown" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "club_take_pkey" PRIMARY KEY ("roundId","userId")
);

-- CreateTable
CREATE TABLE "club_wish" (
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "anime" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "cover" TEXT NOT NULL,
    "color" TEXT,
    "episodes" INTEGER,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "club_wish_pkey" PRIMARY KEY ("clubId","anime","userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "club_invite_key" ON "club"("invite");

-- CreateIndex
CREATE INDEX "club_member_userId_idx" ON "club_member"("userId");

-- CreateIndex
CREATE INDEX "club_ask_userId_idx" ON "club_ask"("userId");

-- CreateIndex
CREATE INDEX "club_round_clubId_startedAt_idx" ON "club_round"("clubId", "startedAt" DESC);

-- CreateIndex
CREATE INDEX "club_take_userId_idx" ON "club_take"("userId");

-- CreateIndex
CREATE INDEX "club_wish_clubId_userId_idx" ON "club_wish"("clubId", "userId");

-- AddForeignKey
ALTER TABLE "club_member" ADD CONSTRAINT "club_member_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_member" ADD CONSTRAINT "club_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_ask" ADD CONSTRAINT "club_ask_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_ask" ADD CONSTRAINT "club_ask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_round" ADD CONSTRAINT "club_round_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_take" ADD CONSTRAINT "club_take_roundId_fkey" FOREIGN KEY ("roundId") REFERENCES "club_round"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_take" ADD CONSTRAINT "club_take_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_wish" ADD CONSTRAINT "club_wish_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "club"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "club_wish" ADD CONSTRAINT "club_wish_clubId_userId_fkey" FOREIGN KEY ("clubId", "userId") REFERENCES "club_member"("clubId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

