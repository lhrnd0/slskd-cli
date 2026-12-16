#!/bin/sh
set -eu

umask 077
address=$(scripts/slskd-server/compose.sh port slskd 5030)
api_key=$(sed -n 's/^SLSKD_API_KEY=role=ReadWrite;//p' "$SLSKD_SERVER_DIR/slskd.env")
profile=$(mktemp "$SLSKD_SERVER_DIR/.cli.toml.XXXXXX")
trap 'test ! -f "$profile" || unlink "$profile"' EXIT
printf '[connection]\napiUrl = "http://%s"\napiKey = "%s"\n' "$address" "$api_key" > "$profile"
unset SLSKD_CLI_API_URL SLSKD_CLI_API_KEY SLSKD_CLI_TIMEOUT_MS
SLSKD_CLI_CONFIG="$profile" node dist/cli.js check
mv -f "$profile" "$SLSKD_SERVER_DIR/cli.toml"
printf 'Test connection profile: %s/cli.toml\n' "$SLSKD_SERVER_DIR"
