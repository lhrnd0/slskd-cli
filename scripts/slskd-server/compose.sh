#!/bin/sh
set -eu

if [ ! -r "$SLSKD_SERVER_DIR/slskd.env" ]; then
  printf 'Prepare this mode with pnpm slskd-server %s setup first.\n' "$SLSKD_SERVER_MODE" >&2
  exit 1
fi

repo_dir=$(pwd -P)
checksum=$(printf '%s' "$repo_dir" | cksum)
project="slskd-server-${checksum%% *}-$SLSKD_SERVER_MODE"
if [ "$SLSKD_SERVER_MODE" = private ]; then
  set -- -f scripts/slskd-server/docker-compose.private.yaml "$@"
fi
exec docker compose --env-file "$SLSKD_SERVER_DIR/slskd.env" \
  -p "$project" -f scripts/slskd-server/docker-compose.yaml "$@"
