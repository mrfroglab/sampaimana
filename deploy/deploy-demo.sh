#!/usr/bin/env bash
# Deploy Sampai Mana DEMO ke server ini: /opt/stacks/apps/sampaimana-demo
# Terpisah dari produksi (/opt/stacks/apps/sampaimana).
#
# Opsi lewat environment:
#   SITE_URL        URL publik demo (default https://demo-sampaimana.hallojanu.me)
#   PRODUCTION_URL  URL publik produksi (default https://sampaimana.hallojanu.me)
#   API_SRC         folder repo API (default: dicari otomatis di sebelah repo web)
set -euo pipefail

WEB_SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
STACK=/opt/stacks/apps/sampaimana-demo
CADDYFILE=/opt/stacks/reverse-proxy/Caddyfile
SITE_URL="${SITE_URL:-https://demo-sampaimana.hallojanu.me}"
PRODUCTION_URL="${PRODUCTION_URL:-https://sampaimana.hallojanu.me}"
HOST="${SITE_URL#*://}"

if [ -z "${API_SRC:-}" ]; then
  for c in "$WEB_SRC/../sampaimana-api" "$WEB_SRC/../../sampaimana-api/upgrade" "$WEB_SRC/../../sampaimana-api/main"; do
    if [ -f "$c/prisma/schema.prisma" ]; then API_SRC="$(cd "$c" && pwd)"; break; fi
  done
fi
[ -f "${API_SRC:-}/prisma/schema.prisma" ] || { echo "Repo API tidak ditemukan. Set API_SRC=/path/ke/sampaimana-api" >&2; exit 1; }

mkdir -p "$STACK/data/uploads" "$STACK/data/postgres"
chown 1000:1000 "$STACK/data/uploads" 2>/dev/null || true

touch "$STACK/.env"; chmod 600 "$STACK/.env"
rand() { head -c 96 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c "$1"; }
ensure_secret() { grep -q "^$1=." "$STACK/.env" || printf '%s=%s\n' "$1" "$(rand "$2")" >> "$STACK/.env"; }
ensure_secret DB_PASSWORD 32
ensure_secret JWT_SECRET 64
( umask 077; grep -vE '^(SITE_URL|PRODUCTION_URL)=' "$STACK/.env" > "$STACK/.env.tmp" || true
  printf 'SITE_URL=%s\nPRODUCTION_URL=%s\n' "$SITE_URL" "$PRODUCTION_URL" >> "$STACK/.env.tmp" )
mv "$STACK/.env.tmp" "$STACK/.env"; chmod 600 "$STACK/.env"

cp "$WEB_SRC/deploy/docker-compose.demo.yml" "$STACK/docker-compose.yml"

echo "› Build image API demo ($API_SRC)"
docker build -q -t ghcr.io/mrfroglab/api-sampaimana:demo "$API_SRC" >/dev/null
echo "› Build image web demo ($WEB_SRC)"
docker build -q --build-arg "VITE_SITE_URL=$SITE_URL" -t ghcr.io/mrfroglab/sampaimana:demo "$WEB_SRC" >/dev/null

cd "$STACK"
docker compose up -d --remove-orphans

# --- Rute Caddy terpisah untuk subdomain demo ---
cp "$CADDYFILE" "$CADDYFILE.bak"
SITE_HOST="$HOST" python3 - "$CADDYFILE" <<'PY'
import os, re, sys
path, host = sys.argv[1], os.environ["SITE_HOST"]
block = f"""# BEGIN sampaimana-demo (dikelola deploy/deploy-demo.sh)
http://{host} {{
	encode zstd gzip
	@api path /api/*
	handle @api {{
		reverse_proxy sampaimana-demo-api:5000 {{
			header_up X-Forwarded-For {{http.request.header.CF-Connecting-IP}}
		}}
	}}
	handle {{
		reverse_proxy sampaimana-demo-web:3000 {{
			header_up X-Forwarded-For {{http.request.header.CF-Connecting-IP}}
		}}
	}}
}}
# END sampaimana-demo"""
src = open(path).read()
pattern = re.compile(r"# BEGIN sampaimana-demo.*?# END sampaimana-demo", re.S)
src = pattern.sub(block, src) if pattern.search(src) else src.rstrip() + "\n\n" + block + "\n"
with open(path, "r+") as f:
    f.seek(0); f.write(src); f.truncate()
PY
if ! docker exec caddy-proxy caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1; then
  echo "Caddyfile tidak valid, mengembalikan cadangan." >&2
  cat "$CADDYFILE.bak" > "$CADDYFILE"; exit 1
fi
docker exec caddy-proxy caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1

echo "› Menunggu layanan demo sehat..."
for _ in $(seq 1 60); do
  s="$(docker inspect -f '{{.State.Health.Status}}' sampaimana-demo-web 2>/dev/null || true)"
  [ "$s" = healthy ] && break; sleep 2
done
docker compose ps --format 'table {{.Name}}\t{{.Status}}'
echo "Selesai (DEMO): $SITE_URL"
