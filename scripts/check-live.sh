#!/bin/bash
# Checks the published dashboard over HTTP, after a deployment. Ends with "All good." when everything is fine.
# The address comes from KIOSK_URL, or from a .env file at the root of the deployed folder (ignored by Git), for example:
#   KIOSK_URL=http://192.168.1.10:8091/
# Usage: bash scripts/check-live.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
ok() { printf '  ok    %s\n' "$*"; }
fail() { printf '  FAIL  %s\n' "$*" >&2; exit 1; }

# shellcheck disable=SC1091
[ -z "${KIOSK_URL:-}" ] && [ -f .env ] && . ./.env
[ -n "${KIOSK_URL:-}" ] || fail "KIOSK_URL is not set (environment or .env)"
url="${KIOSK_URL%/}"

for path in / /version.js /dashboard.js /dashboard.css; do
    c=$(curl -s -m 15 -o /dev/null -w '%{http_code}' "$url$path")
    [ "$c" = 200 ] || fail "$path answers $c"
    ok "$path answers 200"
done
v=$(head -1 VERSION | tr -d '[:space:]')
curl -s -m 15 "$url/version.js" | grep -q "KIOSK_VERSION = '$v'" || fail "/version.js does not serve version $v"
ok "version $v is online"
echo "All good."
