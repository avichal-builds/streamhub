-- Search suggestions: names taken from the tags and titles of our own catalogue.
-- "arijit singh songs" and "arijit singh new song 2016" both count as "arijit singh".
-- YoutubeSyncService refreshes this view. Prisma does not know about it: drop and recreate it
-- in the migration when a column it uses changes.
CREATE MATERIALIZED VIEW "search_terms" AS
WITH raw AS (
  SELECT id, views, tag AS term, false AS is_title
  FROM youtube_songs, unnest(tags) AS tag
  WHERE official
  UNION ALL
  SELECT id, views, split_part(split_part(title, '|', 1), ' - ', 1), true
  FROM youtube_songs
  WHERE official
),
clean AS (
  SELECT id, views, is_title,
    btrim(regexp_replace(
      btrim(regexp_replace(regexp_replace(lower(term), '\(.*?\)|\[.*?\]', ' ', 'g'), '[\s"''#,:;!?.*_]+', ' ', 'g')),
      '(\s+(full|video|audio|lyrical|lyrics?|songs?|movies?|films?|hits?|hit|new|latest|hd|4k|8k|status|reels|all|best|superhit|hindi|official|music|title|track|19\d\d|20\d\d))+$',
      ''
    ), ' -–') AS term
  FROM raw
),
per_video AS (
  SELECT term, id, max(views) AS views, bool_or(is_title) AS is_title
  FROM clean
  WHERE length(term) BETWEEN 3 AND 40
    AND term !~ '(google|youtube|subscribe|whatsapp|ringtone|download|t-? ?series|\.com|^(full|video|audio|lyrical|lyrics?|songs?|movies?|films?|new|latest|official|music)$)'
  GROUP BY term, id
)
SELECT term, sum(views)::bigint AS score
FROM per_video
GROUP BY term
HAVING count(*) >= 3 OR (bool_or(is_title) AND max(views) >= 1000000);

-- Needed for REFRESH ... CONCURRENTLY
CREATE UNIQUE INDEX "search_terms_term_key" ON "search_terms" (term);
CREATE INDEX "search_terms_prefix_idx" ON "search_terms" (term text_pattern_ops);
CREATE INDEX "search_terms_trgm_idx" ON "search_terms" USING GIN (term gin_trgm_ops);
