#!/bin/sh
set -eu
live=/etc/letsencrypt/live/lung.work
mkdir -p /run/tls /var/www/validation
use_certificate() {
  ln -sf "$live/fullchain.pem" /run/tls/fullchain.pem
  ln -sf "$live/privkey.pem" /run/tls/privkey.pem
}
echo > /run/tls/status.conf
if [ -s "$live/fullchain.pem" ]; then
  use_certificate
else
  # The edge redirects HTTP-01 to HTTPS before the first certificate exists.
  # Serve only the validation directory until the public certificate is ready.
  openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=lung.work" \
    -keyout /run/tls/privkey.pem -out /run/tls/fullchain.pem 2>/dev/null
  echo 'if ($uri !~ ^/[.]well-known/acme-challenge/) { return 503; }' > /run/tls/status.conf
fi
sed -i 's/^worker_processes .*;/worker_processes 2;/' /etc/nginx/nginx.conf
nginx -t
(
  sleep 8
  while ! [ -s "$live/fullchain.pem" ]; do
    if certbot certonly --non-interactive --agree-tos --register-unsafely-without-email \
      --webroot -w /var/www/validation --cert-name lung.work -d lung.work -d www.lung.work; then
      use_certificate
      echo > /run/tls/status.conf
      nginx -t && nginx -s reload
      break
    fi
    sleep 3600
  done
  while sleep 43200; do
    certbot renew --quiet --deploy-hook 'nginx -s reload' || echo 'Certificate renewal failed' >&2
  done
) &
exec nginx -g 'daemon off;'
