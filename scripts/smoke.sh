#!/usr/bin/env bash
# End-to-end check of a running portal, local or public, as a visitor sees it.
#
#   bash scripts/smoke.sh <base address>
#
# Prints one PASS or FAIL line per check and exits 1 if any check failed.
# Needs curl, Node 22 and CHROME_BIN (for the rendered page, see render.mjs), and for the check for
# secret keys a build in dist/gametutor ("npm run build", see check-secrets.sh).
# Nothing is stored: the only write it tries has a slug the database never accepts.

set -u

if [ $# -ne 1 ] || ! [[ $1 =~ ^https?://[^[:space:]]+$ ]]; then
  echo 'usage: bash scripts/smoke.sh <base address>, for example http://localhost:8080' >&2
  exit 2
fi
base=${1%/}
failed=0
work=$(mktemp -d) || exit 2
trap 'rm -rf "$work"' EXIT
body=$work/body
headers=$work/headers

pass() { echo "PASS $1"; }
fail() { echo "FAIL $1"; failed=1; }

# request <address> [curl options]: the body goes to $body, the status code to $status (000: no answer).
request() {
  local address=$1
  shift
  : > "$body"
  : > "$headers"
  status=$(curl --silent --globoff --max-time 20 \
    --retry 10 --retry-delay 1 --retry-max-time 10 --retry-connrefused \
    --dump-header "$headers" --output "$body" --write-out '%{http_code}' "$@" "$address") || status=000
}

# json <file> <JavaScript expression over "d">: succeeds if the file is JSON and the expression is true.
json() {
  node -e '
    const d = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"));
    process.exit(eval(process.argv[2]) ? 0 : 1);
  ' "$1" "$2" 2>/dev/null
}


# header <name>: the values of this header in the last answer, in lower case.
header() {
  tr -d '\r' < "$headers" 2>/dev/null | tr '[:upper:]' '[:lower:]' | sed -n "s/^$1: *//p"
}

# Each variant sets these itself: nginx in its template, Apache in .htaccess.
for path in /games /config.json; do
  request "$base$path"
  if [ "$(header x-content-type-options)" = nosniff ] &&
     [ "$(header referrer-policy)" = strict-origin-when-cross-origin ] &&
     [ "$(header content-security-policy)" = "frame-ancestors 'none'" ]; then
    pass "$path sends the three protective headers"
  else
    fail "$path lacks a protective header (status $status)"
  fi
done

# The last answer is /config.json. New backend values must arrive at once.
if [[ $(header cache-control) =~ ^no-(store|cache)$ ]]; then
  pass "/config.json is not served from a cache"
else
  fail "/config.json may be cached (Cache-Control: $(header cache-control))"
fi

for path in /games /games/elden-ring; do
  request "$base$path"
  if [ "$status" = 200 ] && grep -q '<app-root' "$body"; then
    pass "$path answers with the app"
  else
    fail "$path does not answer with the app (status $status)"
  fi
done

url=''
key=''
request "$base/config.json"
if [ "$status" = 200 ] && json "$body" '[d.supabaseUrl, d.supabasePublishableKey].every((v) => typeof v === "string" && /^\S+$/.test(v))
    && /^https?:\/\//.test(d.supabaseUrl) && d.supabasePublishableKey.startsWith("sb_publishable_")
    && typeof d.privacyContact === "string"'; then
  url=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).supabaseUrl' "$body")
  url=${url%/}
  key=$(node -p 'JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).supabasePublishableKey' "$body")
  pass "/config.json names the backend, a publishable key and the privacy contact"
else
  fail "/config.json lacks a backend address, a publishable key or privacyContact (status $status)"
fi

# A visitor on another machine cannot reach a loopback address of this one.
if [ -n "$url" ] && node -e '
    const loopback = (address) => /^(localhost|.*\.localhost|127\.[\d.]+|0\.0\.0\.0|\[::1?\])$/.test(new URL(address).hostname);
    process.exit(loopback(process.argv[1]) || !loopback(process.argv[2]) ? 0 : 1);
  ' "$base" "$url" 2>/dev/null; then
  pass "the backend address fits the base address"
else
  fail "the backend address is missing or a loopback address although the portal is not on one"
fi

for kind in js:script json:'JSON file'; do
  request "$base/smoke-missing-file.${kind%%:*}"
  if [ "$status" = 404 ]; then
    pass "a missing ${kind#*:} answers 404"
  else
    fail "a missing ${kind#*:} answers $status instead of 404"
  fi
done

# 404 from nginx, 403 from Apache.
request "$base/.htaccess"
if [ "$status" = 404 ] || [ "$status" = 403 ]; then
  pass "/.htaccess is not served"
else
  fail "/.htaccess answers $status"
fi

if [ -n "$url" ]; then
  request "$url/rest/v1/games?select=slug&slug=eq.elden-ring" -H "apikey: $key"
  if [ "$status" = 200 ] && json "$body" 'd.length === 1 && d[0].slug === "elden-ring"'; then
    pass "a visitor can read the games"
  else
    fail "a visitor cannot read the games (status $status)"
  fi

  # The slug is invalid on purpose: nothing is stored even if the protection were missing.
  request "$url/rest/v1/games" -H "apikey: $key" -H 'Content-Type: application/json' \
    --data '{"slug":"BAD SLUG","name":"smoke test","provider":"wikidata","provider_id":"Q900000009"}'
  if [[ $status =~ ^4 ]] && json "$body" 'd.code === "42501"'; then
    pass "a visitor cannot add a game (42501)"
  else
    fail "adding a game is not refused with 42501 (status $status)"
  fi

  request "$url/auth/v1/settings" -H "apikey: $key"
  if [ "$status" = 200 ] && json "$body" 'd.disable_signup === true'; then
    pass "sign-up is closed"
  else
    fail "sign-up is not reported as closed (status $status)"
  fi
else
  fail "a visitor can read the games: not checked, no usable config.json"
  fail "a visitor cannot add a game: not checked, no usable config.json"
  fail "sign-up is closed: not checked, no usable config.json"
fi

# Every page of the app, rendered in a real browser: also proves that nothing comes from a foreign host.
render() { node "$(dirname "$0")/render.mjs" "$base$1" "$2" || failed=1; }
render /games 'Elden Ring'
# Text of the page itself: the footer repeats both titles on every page.
render /guidelines 'What Gametutor is for'
render /privacy 'Who is responsible'
render /games/elden-ring 'Elden Ring'
render /games/no-such-game 'Game not found'
render /no-such-page 'Page not found'
# The account pages, as a visitor without an account or a link sees them.
render /sign-in 'Accounts are by invitation only.'
render /join 'This link is incomplete'
render /admin/members 'You need to be signed in to see this page.'
render /my-links 'You need to be signed in to see this page.'

bash "$(dirname "$0")/check-secrets.sh" || failed=1

exit "$failed"
