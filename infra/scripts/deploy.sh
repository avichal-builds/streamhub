#!/usr/bin/env bash
# Builds and starts StreamHub on the live server. Run it again after every "git pull".
set -euo pipefail
cd "$(dirname "$0")/../.."
[[ -f .env ]] || { echo "No .env yet: run infra/scripts/server-env.sh first." >&2; exit 1; }
COMPOSE=(docker compose --env-file .env -f infra/compose/docker-compose.yml -f infra/compose/docker-compose.prod.yml)

mkdir -p backups && chmod 700 backups
docker build -t streamhub-app -f infra/docker/Dockerfile .
"${COMPOSE[@]}" up -d --wait postgres valkey storage
bash infra/scripts/init-storage.sh
"${COMPOSE[@]}" up -d --wait api web caddy
"${COMPOSE[@]}" up -d backup
docker image prune -f >/dev/null
"${COMPOSE[@]}" ps
