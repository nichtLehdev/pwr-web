-- Choral-Challenges gibt es nicht mehr.
DELETE FROM "game_choir_challenge" WHERE "goalXp" IS NULL;

-- Beigetreten wurde mit der Zusage, keine Namen zu zeigen: Für die Tabelle neu mitmachen.
DELETE FROM "game_choir_member";

-- AlterTable
ALTER TABLE "game_choir_challenge" DROP COLUMN "chorales",
DROP COLUMN "goalXp";

-- AlterTable
ALTER TABLE "game_choir_member" DROP COLUMN "practised";
