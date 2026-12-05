#!/usr/bin/env bash
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
git -C "$HERE/../.." pull --ff-only
docker compose -f "$HERE/docker-compose.yml" up -d --build
docker image prune -f
curl -fsS http://127.0.0.1:8000/api/health && echo
