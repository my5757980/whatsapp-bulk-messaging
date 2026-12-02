#!/usr/bin/env bash
# One-server deploy (docs/go-live.md, C2-C4). Run as root from a checkout of the repository:
#
#   bash ops/deploy/deploy.sh <domain> ["App name"]     build, migrate and (re)start everything
#   bash ops/deploy/deploy.sh admin <email>             create the first admin, print its password once
#
# The first run writes ops/deploy/.env with fresh random secrets (mode 600, ignored by git). Later runs
# keep it, rebuild the images from the current checkout, apply new migrations and restart the app. The
# database starts empty: there is no sample data in production.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DEPLOY="$ROOT/ops/deploy"
ENV_FILE="$DEPLOY/.env"
compose() { docker compose --project-directory "$DEPLOY" -f "$DEPLOY/compose.yml" "$@"; }
rand_hex() { openssl rand -hex "$1"; }

if [ "${1:-}" = "admin" ]; then
  EMAIL="${2:?usage: deploy.sh admin <email>}"
  PASSWORD="$(openssl rand -base64 18 | tr -d '/+=' | cut -c1-16)Aa1"
  compose run --rm migrate npx tsx prisma/seed.ts --admin-email "$EMAIL" --admin-password "$PASSWORD"
  echo
  echo "Admin: $EMAIL"
  echo "Password (shown once; change it after the first sign-in): $PASSWORD"
  exit 0
fi

DOMAIN="${1:?usage: deploy.sh <domain> [\"App name\"]}"
APP_NAME="${2:-WhatsApp Platform}"

if [ ! -f "$ENV_FILE" ]; then
  umask 077
  cat > "$ENV_FILE" <<EOF
NODE_ENV=production
APP_URL=https://$DOMAIN
PUBLIC_LINK_BASE_URL=https://$DOMAIN/l
APP_NAME=$APP_NAME
COOKIE_SECURE=true
LOG_LEVEL=info
POSTGRES_PASSWORD=$(rand_hex 24)
DATABASE_POOL_MAX=20
S3_REGION=us-east-1
S3_BUCKET=wbm
S3_ACCESS_KEY=wbm$(rand_hex 6)
S3_SECRET_KEY=$(rand_hex 24)
TOKEN_ENCRYPTION_KEY=$(openssl rand -base64 32)
OPS_TOKEN=$(rand_hex 24)
# Placeholder until the Meta app exists (docs/go-live.md B1): replace with the app secret, then redeploy.
META_APP_SECRET=$(rand_hex 16)
META_WEBHOOK_VERIFY_TOKEN=$(rand_hex 24)
EOF
  echo "Wrote $ENV_FILE with new secrets."
fi

cd "$ROOT"
docker build -f apps/api/Dockerfile -t wbm-api .
docker build -f apps/api/Dockerfile --target migrate -t wbm-migrate .
docker build -f apps/web/Dockerfile --build-arg API_INTERNAL_URL=http://api:4000 -t wbm-web .

# Phone and browser alerts (002, 011): VAPID keys, made once.
if ! grep -q '^WEB_PUSH_PUBLIC_KEY=' "$ENV_FILE"; then
  KEYS="$(docker run --rm wbm-migrate npx --no-install web-push generate-vapid-keys --json)"
  PUBLIC="$(printf '%s' "$KEYS" | sed -E 's/.*"publicKey":"([^"]+)".*/\1/')"
  PRIVATE="$(printf '%s' "$KEYS" | sed -E 's/.*"privateKey":"([^"]+)".*/\1/')"
  printf 'WEB_PUSH_PUBLIC_KEY=%s\nWEB_PUSH_PRIVATE_KEY=%s\nWEB_PUSH_SUBJECT=https://%s\n' "$PUBLIC" "$PRIVATE" "$DOMAIN" >> "$ENV_FILE"
fi

compose up -d postgres redis minio
compose run --rm migrate
compose up -d api worker web

echo "Waiting for the app..."
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null http://127.0.0.1:3101/login; then break; fi
  sleep 5
done
compose ps
echo "Web: $(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3101/login)  API: $(curl -s -o /dev/null -w '%{http_code}' -H "X-Ops-Token: $(grep '^OPS_TOKEN=' "$ENV_FILE" | cut -d= -f2)" http://127.0.0.1:4101/api/health)"
