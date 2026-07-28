#!/usr/bin/env bash
# Run on the VPS: /var/www/icandonate/scripts/vps-deploy.sh
set -euo pipefail

APP_DIR="/var/www/icandonate"
cd "$APP_DIR"

echo "==> Pulling latest code"
if [ -d .git ]; then
  git fetch origin
  git reset --hard origin/main
else
  echo "ERROR: $APP_DIR is not a git repo. Re-clone after adding the GitHub deploy key."
  exit 1
fi

echo "==> Installing dependencies"
npm install

echo "==> Prisma generate + migrate"
npx prisma generate
npx prisma migrate deploy

echo "==> Building"
npm run build

echo "==> Restarting PM2"
pm2 restart icandonate --update-env || pm2 start npm --name icandonate -- start
pm2 save

echo "==> Done"
pm2 status icandonate
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://127.0.0.1:3000/ || true
