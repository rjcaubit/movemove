#!/usr/bin/env bash
# Publica o MoveMove no Cloudflare Pages (projeto `movemove`, domínio move.mundocapi.com).
#
#   npm run build && scripts/deploy.sh
#
# Envia o `dist/` já gerado (com o `_headers` de `public/`). Precisa do wrangler logado na conta
# (`npx wrangler whoami`). Cada publicação fica guardada no Pages; para voltar atrás, promova uma
# publicação anterior no painel (Workers & Pages → movemove → Deployments → Rollback).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"

[ -f dist/index.html ] || { echo "Falta o dist/: rode 'npm run build' antes."; exit 1; }
[ -f dist/_headers ] || { echo "Falta o dist/_headers (vem de public/_headers)."; exit 1; }

echo "→ publicando dist/ no Cloudflare Pages"
npx --yes wrangler@4 pages deploy dist --project-name movemove --branch main \
  --commit-hash "$(git rev-parse HEAD)" --commit-message "$(git log -1 --format=%s)" --commit-dirty=true

echo "→ conferindo o site"
sleep 5
curl -sI https://move.mundocapi.com/app/ | head -1
