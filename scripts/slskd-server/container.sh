#!/bin/sh
set -eu

server_dir=scripts/slskd-server

case "$1" in
  up)
    if [ "$SLSKD_SERVER_MODE" = private ]; then
      "$server_dir/soulfind.sh" up
      SLSKD_SERVER_EXPECTED_ADDRESS=soulfind
      SLSKD_SERVER_EXPECTED_PORT=2242
    else
      endpoint=$(node "$server_dir/public-config.mjs")
      SLSKD_SERVER_EXPECTED_ADDRESS=${endpoint% *}
      SLSKD_SERVER_EXPECTED_PORT=${endpoint##* }
    fi
    export SLSKD_SERVER_EXPECTED_ADDRESS SLSKD_SERVER_EXPECTED_PORT
    printf 'Waiting for slskd to log in to %s:%s.\n' "$SLSKD_SERVER_EXPECTED_ADDRESS" "$SLSKD_SERVER_EXPECTED_PORT"
    exec "$server_dir/compose.sh" up -d --wait --wait-timeout 90 ;;
  stop|down) exec "$server_dir/compose.sh" "$1" ;;
esac
