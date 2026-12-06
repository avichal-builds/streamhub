#!/usr/bin/env bash
# Checks that every StreamHub infrastructure service works. Exit code 0 = all good.
set -uo pipefail
cd "$(dirname "$0")/../.."
set -a; source .env; set +a

COMPOSE=(docker compose --env-file .env -f infra/compose/docker-compose.yml)
fail=0
pass() { echo "  ✅ $1"; }
bad()  { echo "  ❌ $1"; fail=1; }

echo "PostgreSQL (127.0.0.1:${POSTGRES_PORT})"
for db in "$POSTGRES_DB" streamhub_test; do
  exts=$("${COMPOSE[@]}" exec -T postgres psql -U "$POSTGRES_USER" -d "$db" -tAc \
    "select string_agg(extname, ',' order by extname) from pg_extension where extname in ('vector','pg_trgm','citext')" 2>/dev/null)
  [[ "$exts" == "citext,pg_trgm,vector" ]] && pass "$db: extensions $exts" || bad "$db: extensions missing (got '$exts')"
done
ver=$("${COMPOSE[@]}" exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc "show server_version" 2>/dev/null)
[[ -n "$ver" ]] && pass "server version $ver" || bad "cannot query server"

echo "Valkey (127.0.0.1:${VALKEY_PORT})"
pong=$("${COMPOSE[@]}" exec -T valkey valkey-cli -a "$VALKEY_PASSWORD" --no-auth-warning ping 2>/dev/null)
[[ "$pong" == "PONG" ]] && pass "auth + ping" || bad "ping failed"
noauth=$("${COMPOSE[@]}" exec -T valkey valkey-cli ping 2>&1)
[[ "$noauth" == *NOAUTH* ]] && pass "rejects clients without password" || bad "accepts clients without password!"
policy=$("${COMPOSE[@]}" exec -T valkey valkey-cli -a "$VALKEY_PASSWORD" --no-auth-warning config get maxmemory-policy 2>/dev/null | tail -1)
[[ "$policy" == "noeviction" ]] && pass "maxmemory-policy noeviction (BullMQ-safe)" || bad "eviction policy is '$policy'"

echo "Object storage / S3 (127.0.0.1:${S3_PORT})"
buckets=$(echo "s3.bucket.list" | "${COMPOSE[@]}" exec -T storage weed shell -master=storage:9333 2>/dev/null)
for b in "$S3_BUCKET_RAW" "$S3_BUCKET_MEDIA"; do
  grep -qw "$b" <<<"$buckets" && pass "bucket $b exists" || bad "bucket $b missing"
done
anon=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${S3_PORT}/${S3_BUCKET_RAW}/")
[[ "$anon" == "403" ]] && pass "anonymous access denied (HTTP 403)" || bad "anonymous request returned HTTP $anon"

echo "Resource usage"
docker stats --no-stream --format '  {{.Name}}: {{.MemUsage}}' $("${COMPOSE[@]}" ps -q)

echo
[[ $fail -eq 0 ]] && echo "All infrastructure checks passed." || echo "Some checks FAILED."
exit $fail
