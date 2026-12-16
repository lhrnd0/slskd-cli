#!/bin/sh
set -eu

server_dir=scripts/slskd-server

case "$1" in
  up)
    if [ "$SLSKD_SERVER_MODE" = private ]; then
      "$server_dir/soulfind.sh" up
      SLSKD_SERVER_EXPECTED_LOGIN='{"address":"soulfind","port":2242}'
    else
      SLSKD_SERVER_EXPECTED_LOGIN=$(node "$server_dir/public-config.mjs")
    fi
    export SLSKD_SERVER_EXPECTED_LOGIN
    printf 'Waiting for slskd to log in using %s mode.\n' "$SLSKD_SERVER_MODE"
    exec "$server_dir/compose.sh" up -d --wait --wait-timeout 90 ;;
  stop|down) exec "$server_dir/compose.sh" "$1" ;;
esac
