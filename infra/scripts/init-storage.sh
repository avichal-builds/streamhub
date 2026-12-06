#!/usr/bin/env bash
# Creates the S3 buckets StreamHub needs. Safe to run many times.
set -euo pipefail
cd "$(dirname "$0")/../.."
set -a; source .env; set +a

COMPOSE=(docker compose --env-file .env -f infra/compose/docker-compose.yml)
BUCKETS=("${S3_BUCKET_RAW:-streamhub-raw}" "${S3_BUCKET_MEDIA:-streamhub-media}")

existing=$(echo "s3.bucket.list" | "${COMPOSE[@]}" exec -T storage weed shell -master=storage:9333 2>/dev/null || true)

for b in "${BUCKETS[@]}"; do
  if grep -qw "$b" <<<"$existing"; then
    echo "bucket ok:      $b"
  else
    echo "s3.bucket.create -name $b" | "${COMPOSE[@]}" exec -T storage weed shell -master=storage:9333 >/dev/null
    echo "bucket created: $b"
  fi
done
