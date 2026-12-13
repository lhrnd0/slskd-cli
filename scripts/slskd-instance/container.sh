#!/bin/sh
set -eu

setup_dir=$(CDPATH='' cd -P -- "$(dirname -- "$0")" && pwd)
repo_dir=$(CDPATH='' cd -P -- "$setup_dir/../.." && pwd)
instance_dir=$repo_dir/.local/slskd-instance
config_dir=${SLSKD_INSTANCE_CONFIG_DIR:-$instance_dir}
case $config_dir in
  /*) ;;
  *) config_dir=$PWD/$config_dir ;;
esac

case ${1:-} in
  up|stop) ;;
  *)
    printf 'Usage: %s {up|stop}\n' "$0" >&2
    exit 2
    ;;
esac

export SLSKD_INSTANCE_CONFIG_DIR="$config_dir"
export SLSKD_INSTANCE_APP_DIR="$instance_dir/app"
SLSKD_INSTANCE_UID=$(id -u)
SLSKD_INSTANCE_GID=$(id -g)
export SLSKD_INSTANCE_UID SLSKD_INSTANCE_GID

# Each checkout has its own Compose project and application data.
project_checksum=$(printf '%s' "$repo_dir" | cksum)
project_name=slskd-cli-test-${project_checksum%% *}

write_config() (
  config_file=$1
  shift
  config_tmp=$(mktemp "$config_dir/.${config_file}.XXXXXX")
  trap 'unlink "$config_tmp"' 0
  sed "$@" "$setup_dir/$config_file" > "$config_tmp"
  ln "$config_tmp" "$config_dir/$config_file" 2>/dev/null || test -f "$config_dir/$config_file"
)

validate_api_key() {
  case $1 in
    ''|*[!a-zA-Z0-9_-]*)
      printf 'Copy the ReadWrite API key from %s to %s.\n' "$2" "$3" >&2
      exit 1
      ;;
  esac
}

if [ "$1" = up ]; then
  (
    umask 077
    mkdir -p "$SLSKD_INSTANCE_APP_DIR"
    printf '*\n' > "$instance_dir/.gitignore"
    if [ "$config_dir" = "$instance_dir" ]; then
      if [ ! -e "$config_dir/slskd.yml" ]; then
        if [ -e "$config_dir/cli.toml" ]; then
          api_key=$(sed -n 's/^apiKey = "\([a-zA-Z0-9_-]*\)"$/\1/p' "$config_dir/cli.toml")
          validate_api_key "$api_key" "$config_dir/cli.toml" "$config_dir/slskd.yml"
        else
          api_key=$(openssl rand -hex 32)
        fi
        web_password=$(openssl rand -hex 24)
        soulseek_username=slskd$(openssl rand -hex 6)
        soulseek_password=$(openssl rand -hex 24)
        write_config slskd.yml \
          -e "s/@API_KEY@/$api_key/g" \
          -e "s/@WEB_PASSWORD@/$web_password/" \
          -e "s/@SOULSEEK_USERNAME@/$soulseek_username/" \
          -e "s/@SOULSEEK_PASSWORD@/$soulseek_password/"
      fi
      if [ ! -e "$config_dir/cli.toml" ]; then
        api_key=$(sed -En 's/^        key: "?([a-zA-Z0-9_-]+)"?$/\1/p' "$config_dir/slskd.yml")
        validate_api_key "$api_key" "$config_dir/slskd.yml" "$config_dir/cli.toml"
        write_config cli.toml -e "s/@API_KEY@/$api_key/g"
      fi
    fi
  )
  if [ ! -r "$config_dir/slskd.yml" ]; then
    printf 'Missing slskd configuration at %s/slskd.yml\n' "$config_dir" >&2
    exit 1
  fi
  shift
  set -- up --wait --wait-timeout 60 "$@"
fi

exec docker compose -p "$project_name" -f "$setup_dir/docker-compose.yaml" "$@"
