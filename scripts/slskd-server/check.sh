#!/bin/sh
set -eu

umask 077
address=$(scripts/slskd-server/compose.sh port slskd 5030)
# Use a loopback address when Docker publishes on every interface.
case "$address" in
  0.0.0.0:*) address="127.0.0.1:${address##*:}" ;;
  "[::]:"*|:::*) address="[::1]:${address##*:}" ;;
esac
api_key=$(sed -n 's/^SLSKD_API_KEY=role=ReadWrite;//p' "$SLSKD_SERVER_DIR/slskd.env")
profile=$(mktemp "$SLSKD_SERVER_DIR/.cli.toml.XXXXXX")
trap 'test ! -f "$profile" || unlink "$profile"' EXIT
cat > "$profile" <<CONFIG
# Connection profile for slskd-cli in $SLSKD_SERVER_MODE mode.
# slskd-server up and check regenerate this file from the running container.
# Set SLSKD_CLI_CONFIG to this file when using the CLI.
[connection]
# Address the CLI uses to reach the slskd API on this host.
apiUrl = "http://$address"
# Raw ReadWrite API key sent to slskd.
apiKey = "$api_key"
CONFIG
unset SLSKD_CLI_API_URL SLSKD_CLI_API_KEY SLSKD_CLI_TIMEOUT_MS
SLSKD_CLI_CONFIG="$profile" node dist/cli.js check
mv -f "$profile" "$SLSKD_SERVER_DIR/cli.toml"
printf 'CLI connection profile: %s/cli.toml\n' "$SLSKD_SERVER_DIR"
