#!/usr/bin/env bash
set -euo pipefail

DOMAIN="${1:?usage: sudo ./setup.sh <domain> <email>}"
EMAIL="${2:?usage: sudo ./setup.sh <domain> <email>}"
HERE="$(cd "$(dirname "$0")" && pwd)"

apt-get update
apt-get install -y ca-certificates curl nginx certbot ufw
if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sh
fi

ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable

[ -f "$HERE/.env" ] || { echo "Create $HERE/.env from .env.example first"; exit 1; }

docker compose -f "$HERE/docker-compose.yml" up -d --build

mkdir -p /var/www/certbot
sed "s/snappo.example.kz/$DOMAIN/g" "$HERE/nginx/snappo.conf" > /etc/nginx/sites-available/snappo.conf
ln -sf /etc/nginx/sites-available/snappo.conf /etc/nginx/sites-enabled/snappo.conf
rm -f /etc/nginx/sites-enabled/default

if [ ! -d "/etc/letsencrypt/live/$DOMAIN" ]; then
  cat > /etc/nginx/sites-available/snappo-bootstrap.conf <<CONF
server {
    listen 80;
    server_name $DOMAIN;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
}
CONF
  rm -f /etc/nginx/sites-enabled/snappo.conf
  ln -sf /etc/nginx/sites-available/snappo-bootstrap.conf /etc/nginx/sites-enabled/snappo-bootstrap.conf
  systemctl reload nginx
  certbot certonly --webroot -w /var/www/certbot -d "$DOMAIN" --email "$EMAIL" --agree-tos --non-interactive
  rm -f /etc/nginx/sites-enabled/snappo-bootstrap.conf
  ln -sf /etc/nginx/sites-available/snappo.conf /etc/nginx/sites-enabled/snappo.conf
fi

nginx -t
systemctl reload nginx

printf '#!/bin/sh\nsystemctl reload nginx\n' > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

echo "Snappo: https://$DOMAIN"
