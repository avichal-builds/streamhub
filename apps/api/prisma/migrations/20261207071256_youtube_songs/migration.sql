-- Needed for fuzzy title search
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateTable
CREATE TABLE "youtube_songs" (
    "id" VARCHAR(16) NOT NULL,
    "channel_id" VARCHAR(32) NOT NULL,
    "channel" TEXT NOT NULL,
    "official" BOOLEAN NOT NULL,
    "title" TEXT NOT NULL,
    "tags" TEXT[],
    "search_text" TEXT NOT NULL,
    "seconds" INTEGER NOT NULL,
    "views" BIGINT NOT NULL,
    "thumbnail" TEXT NOT NULL,
    "thumbnail_large" TEXT,
    "published_at" TIMESTAMPTZ(3) NOT NULL,
    "refreshed_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "youtube_songs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "youtube_channel_syncs" (
    "channel_id" VARCHAR(32) NOT NULL,
    "next_page_token" TEXT,
    "pages_done" INTEGER NOT NULL DEFAULT 0,
    "full_synced_at" TIMESTAMPTZ(3),
    "newest_at" TIMESTAMPTZ(3),

    CONSTRAINT "youtube_channel_syncs_pkey" PRIMARY KEY ("channel_id")
);

-- CreateIndex
CREATE INDEX "youtube_songs_title_idx" ON "youtube_songs" USING GIN ("title" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "youtube_songs_published_at_idx" ON "youtube_songs"("published_at");

-- CreateIndex
CREATE INDEX "youtube_songs_channel_id_idx" ON "youtube_songs"("channel_id");

-- CreateIndex
CREATE INDEX "youtube_songs_refreshed_at_idx" ON "youtube_songs"("refreshed_at");

-- Full-text index. Prisma cannot express it, so it only exists here.
CREATE INDEX "youtube_songs_search_idx" ON "youtube_songs" USING GIN (to_tsvector('simple'::regconfig, "search_text"));
