#!/bin/sh
set -eu

compose=scripts/slskd-server/compose.sh
filename=slskd-server-sample.txt
file="$SLSKD_SERVER_DIR/shares/$filename"

if [ "$#" -ne 1 ]; then
  printf 'Usage: %s {share|unshare|list}\n' "$0" >&2
  exit 2
fi
case "$1" in
  list) ;;
  share|unshare)
    # Check the peer before changing its mounted share directory.
    "$compose" exec -T peer true
    if [ "$1" = share ]; then
      if [ ! -e "$file" ]; then
        (umask 022; printf 'Shared by the slskd test peer.\n' > "$file")
      fi
    elif [ -f "$file" ]; then
      unlink "$file"
    fi ;;
  *) printf 'Unknown share command: %s\n' "$1" >&2; exit 2 ;;
esac

"$compose" exec -T peer sh -s -- "$1" "$filename" <<'PEER'
set -eu
api=http://127.0.0.1:5030/api/v0/shares
request() {
  wget -qO- --timeout=3 --tries=1 --header="X-API-Key: ${SLSKD_API_KEY##*;}" "$@"
}

if [ "$1" = list ]; then
  contents=$(request "$api/contents")
  printf '%s\n' "$contents" | jq -r '.[] | .name as $dir | .files[] | "\($dir)/\(.filename)"'
  exit 0
fi

if ! request --method=PUT "$api"; then
  printf 'The peer rejected the share scan. Retry the same command.\n' >&2
  exit 1
fi

remaining=30
while [ "$remaining" -gt 0 ]; do
  if contents=$(request "$api/contents") &&
    printf '%s\n' "$contents" | jq -e --arg filename "$2" --arg action "$1" \
      'any(.[] | select(.name == "shares") | .files[]; .filename == $filename) == ($action == "share")' >/dev/null; then
    printf 'Peer index confirmed %s for %s.\n' "$1" "$2"
    exit 0
  fi
  remaining=$((remaining - 1))
  sleep 1
done
printf 'The peer index did not confirm %s for %s. Retry the same command.\n' "$1" "$2" >&2
exit 1
PEER
