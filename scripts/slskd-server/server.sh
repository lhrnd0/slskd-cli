#!/bin/sh
set -eu

cd "$(dirname -- "$0")/../.."
server_dir=scripts/slskd-server

help() {
  cat <<'HELP'
Usage: pnpm slskd-server [private|public] <command>
       pnpm slskd-server soulfind <up|stop|down|logs>

  setup    Create this checkout's container configuration.
  up       Start slskd, wait for login, and write cli.toml after the CLI connects.
  check    Build the CLI, check connectivity, and refresh cli.toml.
  stop     Stop this checkout's containers.
  down     Remove this checkout's containers and retain their data.
  logs     Show this checkout's service logs.
  share    Ask the sharing peer to share the sample file.
  unshare  Remove the sample file from the sharing peer.
  shares   List the sharing peer's indexed files.
  help     Show this menu.

Default mode: private.
Examples:
  pnpm slskd-server up
  pnpm slskd-server public setup
  pnpm slskd-server public up
HELP
}

SLSKD_SERVER_MODE=private
case "${1:-}" in
  private|public) SLSKD_SERVER_MODE=$1; shift ;;
esac

case "${1:-help}" in
  help|-h|--help) help; exit 0 ;;
esac

export SLSKD_SERVER_MODE
export SLSKD_SERVER_DIR="$(pwd -P)/.local/slskd-server/$SLSKD_SERVER_MODE"
export SLSKD_SERVER_SOULFIND_PROJECT="slskd-server-soulfind${SLSKD_SERVER_SCOPE:+-$SLSKD_SERVER_SCOPE}"
case "$SLSKD_SERVER_SOULFIND_PROJECT" in
  *[!a-z0-9_-]*) printf 'Invalid SLSKD_SERVER_SCOPE.\n' >&2; exit 2 ;;
esac

case "${1:-}" in
  soulfind)
    case "${2:-}" in
      up|stop|down|logs) exec "$server_dir/soulfind.sh" "$2" ;;
      *) help >&2; exit 2 ;;
    esac ;;
  setup) exec "$server_dir/setup.sh" ;;
  up)
    "$server_dir/container.sh" up
    exec "$server_dir/server.sh" "$SLSKD_SERVER_MODE" check ;;
  check)
    pnpm run build
    exec "$server_dir/check.sh" ;;
  stop|down) exec "$server_dir/container.sh" "$1" ;;
  logs) exec "$server_dir/compose.sh" logs ;;
  share|unshare|shares)
    if [ "$SLSKD_SERVER_MODE" != private ]; then
      printf 'The sharing peer is available in private mode.\n' >&2
      exit 2
    fi
    action=$1
    if [ "$action" = shares ]; then action=list; fi
    exec "$server_dir/shares.sh" "$action" ;;
  *) help >&2; exit 2 ;;
esac
