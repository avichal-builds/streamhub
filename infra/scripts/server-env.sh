#!/usr/bin/env bash
# Creates .env for the live server with fresh random passwords.
# Usage: bash infra/scripts/server-env.sh your-name.duckdns.org
set -euo pipefail
cd "$(dirname "$0")/../.."
domain=${1:?Usage: bash infra/scripts/server-env.sh your-name.duckdns.org}
[[ -e .env ]] && { echo ".env already exists, nothing changed." >&2; exit 1; }
# Typed or pasted in, and not shown on the screen
read -rsp "YouTube API key: " key; echo
secret() { openssl rand -hex 24; }
umask 077
cat > .env <<ENV
SITE_DOMAIN=$domain
WEB_ORIGINS=https://$domain
POSTGRES_USER=streamhub
POSTGRES_PASSWORD=$(secret)
POSTGRES_DB=streamhub
POSTGRES_PORT=55432
VALKEY_PASSWORD=$(secret)
VALKEY_PORT=56379
S3_REGION=us-east-1
S3_ACCESS_KEY=$(secret)
S3_SECRET_KEY=$(secret)
S3_BUCKET_RAW=streamhub-raw
S3_BUCKET_MEDIA=streamhub-media
S3_PORT=59000
S3_FILER_UI_PORT=59001
JWT_SECRET=$(secret)
YOUTUBE_API_KEY=$key
ENV
echo ".env created for https://$domain"
