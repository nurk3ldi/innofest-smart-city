#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$HERE/backups"
docker compose -f "$HERE/docker-compose.yml" exec -T db pg_dump -U snappo -d snappo | gzip > "$HERE/backups/snappo-$(date +%F-%H%M).sql.gz"
find "$HERE/backups" -name '*.sql.gz' -mtime +14 -delete
