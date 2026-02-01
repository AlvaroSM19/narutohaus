-- Add Card and UserCard tables

CREATE TABLE IF NOT EXISTS "Card" (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  subtitle TEXT,
  description TEXT NOT NULL,
  "imageUrl" TEXT NOT NULL,
  rarity TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS "UserCard" (
  id TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "cardId" TEXT NOT NULL,
  "awardedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  source TEXT NOT NULL,
  meta JSONB,
  CONSTRAINT "UserCard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "UserCard_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"(id) ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Unique composite to avoid duplicates per user/card
DO $$ BEGIN
  CREATE UNIQUE INDEX "UserCard_userId_cardId_key" ON "UserCard" ("userId", "cardId");
EXCEPTION WHEN OTHERS THEN
  -- ignore if exists
  NULL;
END $$;
