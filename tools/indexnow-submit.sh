#!/usr/bin/env bash
# IndexNow URL submission for Bing + Yandex.
#
# Reads every page sitemap, extracts URLs, and pushes them to api.indexnow.org
# (Bing) and yandex.com (Yandex). Set INDEXNOW_DRY_RUN=1 to print payload only.
#
# Usage:
#   bash tools/indexnow-submit.sh                     # full submit (explicit / legacy)
#   bash tools/indexnow-submit.sh --force-full        # full submit bypassing safety cap
#   bash tools/indexnow-submit.sh --only-new          # only URLs not yet submitted (safe)
#   bash tools/indexnow-submit.sh --git-diff [RANGE]  # only newly added URLs in git diff
#   INDEXNOW_DRY_RUN=1 bash tools/indexnow-submit.sh --only-new
#
# Safety:
#   - In --only-new mode, if .indexnow/last-submitted.txt does not exist (e.g. cold
#     ephemeral CI runner), NEVER fall back to broadcasting the entire sitemap.
#     Instead, fall back to --git-diff HEAD~1..HEAD when git history is present,
#     or exit cleanly with 0 URLs unless --force-full is explicitly passed.
#   - In --only-new / --git-diff modes, INDEXNOW_MAX_URLS (default 100) caps any
#     single submission so accidental rebuilds cannot trigger mass recrawl storms.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE_URL="${SITE_URL:-https://pronounce.renlab.ai}"
HOST="${SITE_URL#https://}"
HOST="${HOST#http://}"
HOST="${HOST%%/*}"

MODE="full"
DIFF_RANGE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --only-new)
      MODE="only-new"
      shift
      ;;
    --git-diff)
      MODE="git-diff"
      shift
      if [[ $# -gt 0 && "${1:-}" != --* ]]; then
        DIFF_RANGE="$1"
        shift
      fi
      ;;
    --force-full)
      MODE="force-full"
      shift
      ;;
    *)
      echo "ERROR: unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

KEY_FILE="$ROOT/docs/.indexnow-key"
if [[ ! -f "$KEY_FILE" ]]; then
  echo "ERROR: $KEY_FILE missing — run tools/build-site.sh first." >&2
  exit 2
fi
KEY="$(tr -d '[:space:]' < "$KEY_FILE")"
KEY_URL="$SITE_URL/$KEY.txt"

# Submit every required page sitemap. sitemap-seo.xml contains editorial pages,
# while sitemap-zh.xml contains Chinese per-word pages. sitemap-index.xml and
# sitemap-images.xml do not contain page URLs and must not be submitted.
SITEMAPS=(
  "$ROOT/docs/sitemap.xml"
  "$ROOT/docs/sitemap-seo.xml"
  "$ROOT/docs/sitemap-zh.xml"
)
SITEMAP_REL=(
  "docs/sitemap.xml"
  "docs/sitemap-seo.xml"
  "docs/sitemap-zh.xml"
)
for sm in "${SITEMAPS[@]}"; do
  if [[ ! -f "$sm" ]]; then
    echo "ERROR: required page sitemap missing: $sm — run tools/build-site.sh first." >&2
    exit 2
  fi
done

STATE_DIR="$ROOT/.indexnow"
mkdir -p "$STATE_DIR"
LAST_SUBMITTED="$STATE_DIR/last-submitted.txt"

# Extract all <loc>…</loc> URLs across every page sitemap, deduped.
ALL_URLS="$(grep -hoE '<loc>[^<]+</loc>' "${SITEMAPS[@]}" | sed -e 's|<loc>||g' -e 's|</loc>||g' | sort -u)"

git_diff_new_urls() {
  local range="${1:-}"
  if ! git -C "$ROOT" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    return 1
  fi
  if [[ -z "$range" || "$range" == 0000000000000000000000000000000000000000..* ]]; then
    if git -C "$ROOT" rev-parse --verify HEAD~1 >/dev/null 2>&1; then
      range="HEAD~1..HEAD"
    else
      return 1
    fi
  else
    local base="${range%%..*}"
    if ! git -C "$ROOT" cat-file -e "${base}^{commit}" 2>/dev/null; then
      if git -C "$ROOT" rev-parse --verify HEAD~1 >/dev/null 2>&1; then
        range="HEAD~1..HEAD"
      else
        return 1
      fi
    fi
  fi

  local diff_out added removed
  diff_out="$(git -C "$ROOT" diff -U0 "$range" -- "${SITEMAP_REL[@]}" 2>/dev/null || true)"
  if [[ -z "$diff_out" ]]; then
    return 0
  fi
  added="$(printf '%s\n' "$diff_out" | grep -E '^\+[^+]' | grep -oE '<loc>[^<]+</loc>' | sed -e 's|<loc>||g' -e 's|</loc>||g' | sort -u || true)"
  removed="$(printf '%s\n' "$diff_out" | grep -E '^-[^-]' | grep -oE '<loc>[^<]+</loc>' | sed -e 's|<loc>||g' -e 's|</loc>||g' | sort -u || true)"
  if [[ -z "$added" ]]; then
    return 0
  fi
  # Only URLs genuinely added (not mere <lastmod> rewrites on existing URLs),
  # intersected with the current page sitemaps.
  local newly_added
  newly_added="$(comm -23 <(printf '%s\n' "$added") <(printf '%s\n' "$removed"))"
  comm -12 <(printf '%s\n' "$newly_added" | sort -u) <(printf '%s\n' "$ALL_URLS")
}

URLS=""
if [[ "$MODE" == "git-diff" ]]; then
  if URLS="$(git_diff_new_urls "${DIFF_RANGE:-${INDEXNOW_DIFF_RANGE:-}}")"; then
    if [[ -f "$LAST_SUBMITTED" && -n "$URLS" ]]; then
      URLS="$(comm -23 <(printf '%s\n' "$URLS" | sort -u) <(sort -u "$LAST_SUBMITTED"))"
    fi
  else
    echo "No git diff base available for --git-diff; skipping submission (pass --force-full to submit all)." >&2
    exit 0
  fi
elif [[ "$MODE" == "only-new" ]]; then
  if [[ -f "$LAST_SUBMITTED" ]]; then
    URLS="$(comm -23 <(printf '%s\n' "$ALL_URLS" | sort -u) <(sort -u "$LAST_SUBMITTED"))"
  elif URLS="$(git_diff_new_urls "${INDEXNOW_DIFF_RANGE:-}")"; then
    echo "No cached state file ($LAST_SUBMITTED); using git diff to submit only newly added URLs."
  else
    echo "Refusing full-site broadcast in --only-new mode without state file or git history (pass --force-full to override)." >&2
    exit 0
  fi
else
  URLS="$ALL_URLS"
fi

COUNT="$(printf '%s\n' "$URLS" | grep -c . || true)"
if (( COUNT == 0 )); then
  echo "No URLs to submit."
  exit 0
fi

# Safety cap for incremental modes: prevent accidental full-site recrawl storms
MAX_URLS="${INDEXNOW_MAX_URLS:-100}"
if [[ "$MODE" == "only-new" || "$MODE" == "git-diff" ]]; then
  if (( MAX_URLS > 0 && COUNT > MAX_URLS )); then
    echo "Safety cap: $COUNT URLs exceeds INDEXNOW_MAX_URLS=$MAX_URLS in --$MODE mode; refusing bulk broadcast (pass --force-full or raise INDEXNOW_MAX_URLS if intentional)." >&2
    exit 0
  fi
fi

echo "Submitting $COUNT URLs to IndexNow (host=$HOST, key=${KEY:0:8}…)"

# Build JSON payload
PAYLOAD_FILE="$(mktemp)"
trap 'rm -f "$PAYLOAD_FILE"' EXIT
{
  printf '{'
  printf '"host":"%s","key":"%s","keyLocation":"%s","urlList":[' "$HOST" "$KEY" "$KEY_URL"
  first=1
  while read -r u; do
    [[ -z "$u" ]] && continue
    if (( first )); then first=0; else printf ','; fi
    printf '"%s"' "$u"
  done <<< "$URLS"
  printf ']}'
} > "$PAYLOAD_FILE"

if [[ "${INDEXNOW_DRY_RUN:-0}" == "1" ]]; then
  echo "Dry run — payload:"
  head -c 2048 "$PAYLOAD_FILE"
  echo "..."
  exit 0
fi

# Submit to Bing + Yandex IndexNow endpoints
for endpoint in "https://api.indexnow.org/indexnow" "https://yandex.com/indexnow"; do
  echo "→ POST $endpoint"
  http_code="$(curl -s -o /tmp/indexnow-resp.txt -w '%{http_code}' \
    -X POST "$endpoint" \
    -H "Content-Type: application/json; charset=utf-8" \
    --data-binary "@$PAYLOAD_FILE" || echo "000")"
  echo "  HTTP $http_code"
  if [[ "$http_code" != "200" && "$http_code" != "202" ]]; then
    echo "  body: $(head -c 200 /tmp/indexnow-resp.txt)"
  fi
done

printf '%s\n' "$URLS" >> "$LAST_SUBMITTED"
sort -u "$LAST_SUBMITTED" -o "$LAST_SUBMITTED"
echo "✓ Done. Submission cached in $LAST_SUBMITTED"
