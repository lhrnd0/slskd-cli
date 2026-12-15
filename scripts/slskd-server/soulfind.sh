#!/bin/sh
set -eu

compose() {
  docker compose -p "$SLSKD_SERVER_SOULFIND_PROJECT" -f scripts/slskd-server/docker-compose.soulfind.yaml "$@"
}

case "$1" in
  up)
    # Two worktrees may attempt the first start together. Reuse the winner.
    for attempt in 1 2 3; do
      if compose up -d --no-recreate --wait --wait-timeout 30; then
        exit 0
      fi
      sleep 1
    done
    exit 1 ;;
  stop|down|logs) compose "$1" ;;
esac
