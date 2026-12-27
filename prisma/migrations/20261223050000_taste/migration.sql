-- CreateTable
CREATE TABLE "taste" (
    "userId" TEXT NOT NULL,
    "anime" INTEGER NOT NULL,
    "show" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "cover" TEXT,
    "isMain" BOOLEAN NOT NULL,
    "place" INTEGER NOT NULL,

    CONSTRAINT "taste_pkey" PRIMARY KEY ("userId","anime")
);

-- CreateIndex
CREATE INDEX "taste_anime_place_idx" ON "taste"("anime", "place");

-- AddForeignKey
ALTER TABLE "taste" ADD CONSTRAINT "taste_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
