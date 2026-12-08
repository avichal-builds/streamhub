#!/usr/bin/env bash
# Run on the laptop: saves the live accounts, likes, playlists and history to ~/streamhub-backups
# and keeps the newest 30 copies. Needs LIVE_DATABASE_URL in .env.
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a; source .env; set +a
: "${LIVE_DATABASE_URL:?set in .env}"
umask 077
mkdir -p ~/streamhub-backups
file=~/streamhub-backups/live-$(date +%Y%m%d-%H%M%S).dump
docker exec -e LIVE_DATABASE_URL streamhub-postgres-1 sh -c 'pg_dump "$LIVE_DATABASE_URL" -Fc --no-owner \
  --exclude-table-data=youtube_songs --exclude-table-data=youtube_channel_syncs \
  --exclude-table-data=show_episodes --exclude-table-data=show_syncs \
  --exclude-table-data=refresh_tokens' > "$file.part"
mv "$file.part" "$file"
ls -1t ~/streamhub-backups/live-*.dump | tail -n +31 | xargs -r rm --
echo "Backup written: $file"
