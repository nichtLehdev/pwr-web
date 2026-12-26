-- CreateTable
CREATE TABLE "game_choir_challenge" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "goalXp" INTEGER,
    "chorales" TEXT[],
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "game_choir_challenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_choir_member" (
    "id" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "practised" TEXT[],
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "game_choir_member_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "game_choir_challenge_code_key" ON "game_choir_challenge"("code");

-- CreateIndex
CREATE INDEX "game_choir_challenge_ownerId_idx" ON "game_choir_challenge"("ownerId");

-- CreateIndex
CREATE INDEX "game_choir_challenge_endsAt_idx" ON "game_choir_challenge"("endsAt");

-- CreateIndex
CREATE INDEX "game_choir_member_profileId_idx" ON "game_choir_member"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "game_choir_member_challengeId_profileId_key" ON "game_choir_member"("challengeId", "profileId");

-- AddForeignKey
ALTER TABLE "game_choir_challenge" ADD CONSTRAINT "game_choir_challenge_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_choir_member" ADD CONSTRAINT "game_choir_member_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "game_choir_challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_choir_member" ADD CONSTRAINT "game_choir_member_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "game_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

