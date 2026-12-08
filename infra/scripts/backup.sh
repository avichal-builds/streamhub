#!/usr/bin/env bash
# Runs in the "backup" container. Writes one dump and keeps the newest 14.
set -euo pipefail
file="/backups/streamhub-$(date -u +%Y%m%d-%H%M%S).dump"
pg_dump -Fc --no-owner \
  --exclude-table-data=youtube_songs --exclude-table-data=youtube_channel_syncs \
  --exclude-table-data=show_episodes --exclude-table-data=show_syncs \
  --exclude-table-data=refresh_tokens \
  -f "$file.part"
# Readable for the server's login user, who owns the folder, and nobody else
chown --reference=/backups "$file.part"
chmod 600 "$file.part"
mv "$file.part" "$file"
ls -1t /backups/streamhub-*.dump | tail -n +15 | xargs -r rm --
echo "Backup written: $file"
