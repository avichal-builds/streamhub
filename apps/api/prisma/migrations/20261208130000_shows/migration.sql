CREATE TABLE "show_episodes" (
    "show_key" VARCHAR(48) NOT NULL,
    "season" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,
    "song_id" VARCHAR(16) NOT NULL,

    CONSTRAINT "show_episodes_pkey" PRIMARY KEY ("show_key", "season", "position")
);

CREATE INDEX "show_episodes_song_id_idx" ON "show_episodes"("song_id");

CREATE TABLE "show_syncs" (
    "show_key" VARCHAR(48) NOT NULL,
    "synced_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "show_syncs_pkey" PRIMARY KEY ("show_key")
);
