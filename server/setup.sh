#!/bin/sh
# Run once on the home server, with sudo. Starts the race server and leads the site's /play to it.
# Safe to run again. MAX_ROOMS=30 before the command changes the limit.
set -eu
SITE=${SITE:-/etc/nginx/sites-available/portfolio}
APP=${APP:-/home/knightmare/sadak-raja}
[ -f "$APP/main.mjs" ] || { echo "No $APP/main.mjs yet: run 'npm run deploy' on the laptop first."; exit 1; }

docker rm -f sadak-raja >/dev/null 2>&1 || true
# Reached only from this machine, writes nothing, sees only its own folder.
docker run -d --name sadak-raja --restart unless-stopped \
  --read-only --cap-drop ALL --security-opt no-new-privileges --user 1000:1000 \
  --memory 512m --cpus 2 --log-opt max-size=5m --log-opt max-file=2 \
  -p 127.0.0.1:8090:8090 -e HOST=0.0.0.0 -e MAX_ROOMS="${MAX_ROOMS:-20}" \
  -v "$APP":/app:ro node:22-alpine node /app/main.mjs >/dev/null

if ! grep -q 'location = /play' "$SITE"; then
  cp "$SITE" "$SITE.before-sadak-raja"
  awk '/location \/assets\/ \{/ && !done { done = 1
    print "    location = /play {"
    print "        proxy_pass http://127.0.0.1:8090;"
    print "        proxy_http_version 1.1;"
    print "        proxy_set_header Upgrade $http_upgrade;"
    print "        proxy_set_header Connection \"upgrade\";"
    print "        proxy_set_header X-Real-IP $remote_addr;"
    print "        proxy_read_timeout 60s;"
    print "        proxy_buffering off;"
    print "    }" } { print }' "$SITE.before-sadak-raja" > "$SITE"
  if ! grep -q 'location = /play' "$SITE" || ! nginx -t; then
    cp "$SITE.before-sadak-raja" "$SITE"; echo "nginx did not accept the change; its file is as it was."; exit 1
  fi
  systemctl reload nginx
fi
sleep 2
wget -qO- http://127.0.0.1:8090/health && echo && echo "Ready."
