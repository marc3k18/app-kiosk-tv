#!/bin/bash
# Static checks of the code, run before every commit. No network access, nothing outside this folder.
# Exits non-zero at the first failure and ends with "Tests passed." when everything is fine.
# Usage: bash scripts/test.sh
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
ok() { printf '  ok    %s\n' "$*"; }
fail() { printf '  FAIL  %s\n' "$*" >&2; exit 1; }

command -v node >/dev/null 2>&1 || fail "node is required (syntax checks)"

n=0
while IFS= read -r -d '' f; do
    node --check "$f" 2>/dev/null || fail "JavaScript syntax: $f"
    n=$((n + 1))
done < <(find public scripts -name '*.js' -print0 2>/dev/null)
ok "node --check on $n .js files"

# ES modules (.mjs): node --check needs the module flag.
n=0
while IFS= read -r -d '' f; do
    node --input-type=module --check < "$f" 2>/dev/null || fail "JavaScript module syntax: $f"
    n=$((n + 1))
done < <(find public -name '*.mjs' -print0)
ok "node --check on $n .mjs files"

v=$(head -1 VERSION | tr -d '[:space:]')
[[ "$v" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] || fail "VERSION is not a semantic version: $v"
grep -q "KIOSK_VERSION = '$v'" public/version.js || fail "public/version.js does not match VERSION ($v)"
grep -q "^## \[$v\]" CHANGELOG.md || fail "CHANGELOG.md has no section for $v"
ok "version $v (VERSION, public/version.js, CHANGELOG.md)"

# Installation-specific files must never be committed.
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    t=$(git ls-files public/config.js public/token.js public/jeton.js .env)
    [ -z "$t" ] || fail "local file tracked by Git: $t"
    ok "no local configuration or token tracked by Git"
fi

# Every id the page looks up must exist in index.html.
for id in $(grep -oE "el\('[a-z0-9-]+'\)" public/dashboard.js | sed -E "s/el\('([^']+)'\)/\1/" | sort -u); do
    case "$id" in camera-*) continue ;; esac
    grep -q "id=\"$id\"" public/index.html || fail "public/index.html has no element with id \"$id\""
done
ok "element ids used by dashboard.js exist in index.html"

echo "Tests passed."
