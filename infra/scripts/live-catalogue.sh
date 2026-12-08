#!/usr/bin/env bash
# Run on the laptop: replaces the live site's catalogue with the local one. Accounts are not touched.
# Needs LIVE_DATABASE_URL in .env.
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a; source .env; set +a
: "${LIVE_DATABASE_URL:?set in .env}"
docker exec -i -e LIVE_DATABASE_URL streamhub-postgres-1 bash -euo pipefail <<'SH'
tables=(youtube_songs youtube_channel_syncs show_episodes show_syncs)
{
  echo 'truncate youtube_songs, youtube_channel_syncs, show_episodes, show_syncs;'
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --data-only --no-owner "${tables[@]/#/--table=}"
  echo 'refresh materialized view public.search_terms;'
} | psql "$LIVE_DATABASE_URL" -q --single-transaction -v ON_ERROR_STOP=1 >/dev/null
psql "$LIVE_DATABASE_URL" -Atc "select 'Live catalogue: ' || count(*) || ' videos, ' || pg_size_pretty(pg_database_size(current_database())) from youtube_songs"
SH
