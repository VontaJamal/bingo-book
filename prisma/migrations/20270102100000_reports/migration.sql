-- CreateTable
CREATE TABLE "report" (
    "id" TEXT NOT NULL,
    "byId" TEXT,
    "aboutId" TEXT NOT NULL,
    "clubId" TEXT,
    "clubName" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "roundId" TEXT NOT NULL DEFAULT '',
    "why" TEXT NOT NULL,
    "text" TEXT NOT NULL DEFAULT '',
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "report_aboutId_idx" ON "report"("aboutId");

-- CreateIndex
CREATE INDEX "report_clubId_idx" ON "report"("clubId");

-- CreateIndex
CREATE UNIQUE INDEX "report_byId_aboutId_clubId_kind_roundId_key" ON "report"("byId", "aboutId", "clubId", "kind", "roundId");

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_byId_fkey" FOREIGN KEY ("byId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_aboutId_fkey" FOREIGN KEY ("aboutId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

