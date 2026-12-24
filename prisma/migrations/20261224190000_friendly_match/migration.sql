-- Dostluk maçı (24.12): YALNIZ yeni tablo ekler; mevcut hiçbir tabloya/satıra dokunmaz. Tekrar çalıştırmak zararsızdır.
CREATE TABLE IF NOT EXISTS "FriendlyMatch" (
    "id" SERIAL NOT NULL,
    "challengerId" INTEGER NOT NULL,
    "opponentId" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "weapon" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "worldDay" INTEGER,
    "playedAt" TIMESTAMP(3),
    "scoreA" INTEGER,
    "scoreB" INTEGER,
    "winnerId" INTEGER,
    "seed" TEXT,
    "log" TEXT,
    "challengerSeen" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FriendlyMatch_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "FriendlyMatch_challengerId_fkey" FOREIGN KEY ("challengerId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FriendlyMatch_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Player"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "FriendlyMatch_challengerId_status_idx" ON "FriendlyMatch"("challengerId", "status");
CREATE INDEX IF NOT EXISTS "FriendlyMatch_opponentId_status_idx" ON "FriendlyMatch"("opponentId", "status");
