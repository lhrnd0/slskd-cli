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
SLSKD_API_KEY=role=ReadWrite;$api_key
SLSKD_PASSWORD=$web_password
CONFIG
fi

if [ "$SLSKD_SERVER_MODE" = public ]; then
  if [ ! -f slskd.yml ]; then
    write_config slskd.yml <<'CONFIG'
soulseek:
  address: vps.slsknet.org
  port: 2271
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
      printf 'soulseek:\n  username: "%s"\n  password: "%s"\n' "$username" "$password"
      if [ "$service" = peer ]; then
        printf 'shares:\n  directories:\n    - /shares\n'
      fi
    } | write_config "$service.yml"
  fi
done
printf 'slskd configuration: %s\n' "$SLSKD_SERVER_DIR"
