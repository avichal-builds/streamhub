#!/usr/bin/env bash
# Run on the laptop: copies the server's backups here, in case the server is ever lost.
# Usage: bash infra/scripts/pull-backups.sh ubuntu@SERVER_IP [extra ssh options]
set -euo pipefail
server=${1:?Usage: bash infra/scripts/pull-backups.sh ubuntu@SERVER_IP}
shift
umask 077
mkdir -p ~/streamhub-backups
scp -p "$@" "$server:streamhub/backups/streamhub-*.dump" ~/streamhub-backups/
ls -lht ~/streamhub-backups | head -4
