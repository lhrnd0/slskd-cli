#!/bin/sh
set -eu
umask 077

mkdir -p "$SLSKD_SERVER_DIR"
cd "$SLSKD_SERVER_DIR"

write_config() (
  destination=$1
  temporary=$(mktemp .config.XXXXXX)
  trap 'unlink "$temporary"' EXIT
  cat > "$temporary"
  ln "$temporary" "$destination" 2>/dev/null || test -f "$destination"
)

if [ ! -f slskd.env ]; then
  api_key=$(openssl rand -hex 32)
  web_password=$(openssl rand -hex 24)
  write_config slskd.env <<CONFIG
# Docker Compose passes these credentials to the $SLSKD_SERVER_MODE slskd containers.
# SLSKD_API_KEY is the server key with its role. The CLI profile stores the raw key.
SLSKD_API_KEY=role=ReadWrite;$api_key
# Password for the slskd web UI.
SLSKD_PASSWORD=$web_password
# Host address and port Docker publishes for the CLI-facing slskd API.
SLSKD_SERVER_BIND_ADDRESS=127.0.0.1
# Use 0 to let Docker choose a free host port.
SLSKD_SERVER_HOST_PORT=0
CONFIG
fi

if [ "$SLSKD_SERVER_MODE" = public ]; then
  if [ ! -f slskd.yml ]; then
    write_config slskd.yml <<'CONFIG'
# Configures the slskd container that the CLI uses in public mode.
soulseek:
  # Public Soulseek server and port.
  address: vps.slsknet.org
  port: 2271
  # Your Soulseek account credentials.
  username: ""
  password: ""
CONFIG
  fi
  printf 'Edit your Soulseek credentials in %s/slskd.yml.\n' "$SLSKD_SERVER_DIR"
  exit 0
fi

mkdir -p shares
chmod 755 shares
for service in slskd peer; do
  if [ ! -f "$service.yml" ]; then
    username="$service-$(openssl rand -hex 8)"
    password=$(openssl rand -hex 24)
    {
      if [ "$service" = peer ]; then
        printf '%s\n' '# Configures the sharing peer. This account serves files to other private Soulseek accounts.'
      else
        printf '%s\n' '# Configures the slskd container that the CLI uses in private mode.'
      fi
      printf '%s\n' '# Docker Compose sets the upstream to the shared Soulfind service.'
      printf 'soulseek:\n  username: "%s"\n  password: "%s"\n' "$username" "$password"
      if [ "$service" = peer ]; then
        printf 'shares:\n  directories:\n    # Mount point for the private share directory in this checkout.\n    - /shares\n'
      fi
    } | write_config "$service.yml"
  fi
done
printf 'slskd configuration: %s\n' "$SLSKD_SERVER_DIR"
