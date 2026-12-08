-- AlterTable
ALTER TABLE "youtube_songs" ADD COLUMN     "kind" VARCHAR(8) NOT NULL DEFAULT 'song';

-- CreateIndex
CREATE INDEX "youtube_songs_kind_views_idx" ON "youtube_songs"("kind", "views");
