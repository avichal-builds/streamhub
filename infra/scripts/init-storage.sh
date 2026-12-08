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
    # Right after a restart the list can still be empty, so "already exists" is fine here.
    out=$(echo "s3.bucket.create -name $b" | "${COMPOSE[@]}" exec -T storage weed shell -master=storage:9333 2>&1) ||
      grep -q "already exists" <<<"$out" || { echo "$out" >&2; exit 1; }
    echo "bucket ready:   $b"
  fi
done
