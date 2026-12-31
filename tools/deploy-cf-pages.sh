#!/usr/bin/env bash
# Deploy Pronounce static site (docs/) + Cloudflare Pages Function (/mcp) to
# Cloudflare Pages. Does NOT modify live DNS — safe for staging previews and
# production deploys after DNS cutover.
#
# Usage:
#   bash tools/deploy-cf-pages.sh                  # deploy to pronounce-renlab
#   CF_PAGES_PROJECT=my-proj bash tools/deploy-cf-pages.sh
#   bash tools/deploy-cf-pages.sh --verify-only https://pronounce-renlab.pages.dev

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROJECT="${CF_PAGES_PROJECT:-pronounce-renlab}"
ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-61d2bf7b8321b0c252b7c8fff19d2d44}"

verify_live() {
  local base="${1%/}"
  echo "=== Verifying Cloudflare Pages deployment at $base ==="
  for path in "/" "/word/kettu" "/say/kettu" "/zh/word/kettu" "/embed/kettu" "/duel/" "/audio/kettu.mp3" "/badge/kettu.svg" "/robots.txt" "/sitemap-index.xml"; do
    local code
    code="$(curl -sL -o /dev/null -w '%{http_code}' --max-time 15 "$base$path")"
    printf "  %-22s HTTP %s\n" "$path" "$code"
    if [[ "$code" != "200" ]]; then
      echo "ERROR: $base$path returned HTTP $code" >&2
      return 1
    fi
  done

  # Verify /mcp POST initialize + pronounce Kettu
  local mcp_init mcp_call
  mcp_init="$(curl -s --max-time 15 -X POST "$base/mcp" \
    -H 'Content-Type: application/json' \
    -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18"}}')"
  echo "  POST /mcp initialize -> $(printf '%s' "$mcp_init" | head -c 140)"
  grep -q '"pronounce"' <<< "$mcp_init"

  mcp_call="$(curl -s --max-time 15 -X POST "$base/mcp" \
    -H 'Content-Type: application/json' \
    -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"pronounce","arguments":{"word":"Kettu"}}}')"
  echo "  POST /mcp pronounce  -> $(printf '%s' "$mcp_call" | head -c 160)"
  grep -q 'KET too' <<< "$mcp_call"
  echo "✓ All Cloudflare Pages static + /mcp checks passed!"
}

if [[ "${1:-}" == "--verify-only" ]]; then
  verify_live "${2:-https://$PROJECT.pages.dev}"
  exit 0
fi

if [[ -z "${CLOUDFLARE_API_TOKEN:-}" ]]; then
  echo "ERROR: CLOUDFLARE_API_TOKEN is not set." >&2
  exit 2
fi

# Ensure Pages project exists (idempotent via REST API)
EXISTS="$(curl -s "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/pages/projects/$PROJECT" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" | python3 -c 'import sys,json; print("1" if json.load(sys.stdin).get("success") else "0")')"
if [[ "$EXISTS" != "1" ]]; then
  echo "Creating Cloudflare Pages project: $PROJECT ..."
  curl -sf -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/pages/projects" \
    -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"$PROJECT\",\"production_branch\":\"main\"}" >/dev/null
fi

# Ensure docs/_redirects and docs/_headers exist
test -f "$ROOT/docs/_redirects"
test -f "$ROOT/docs/_headers"
test -f "$ROOT/functions/mcp.js"

cd "$ROOT"
CLOUDFLARE_ACCOUNT_ID="$ACCOUNT_ID" wrangler pages deploy docs \
  --project-name "$PROJECT" \
  --branch main \
  --commit-dirty=true

verify_live "https://$PROJECT.pages.dev"
