-- Videos found through YouTube's most-popular lists carry the category they came from.
ALTER TABLE "youtube_songs" ADD COLUMN "category" VARCHAR(16);

CREATE INDEX "youtube_songs_category_views_idx" ON "youtube_songs"("category", "views");
