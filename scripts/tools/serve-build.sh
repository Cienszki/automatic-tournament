#!/usr/bin/env bash
# CI: serves the production build with the local database in the background, and waits until it answers.
#   bash scripts/tools/serve-build.sh [port]
set -euo pipefail
port="${1:-3108}"
mkdir -p .local
nohup npm run dev:local -- --start --port "$port" > .local/serve.log 2>&1 &
for _ in $(seq 60); do
  if curl -sf -o /dev/null "http://localhost:$port/seed-liga/teams"; then exit 0; fi
  sleep 1
done
echo "::error::The build did not answer on port $port within a minute"
tail -n 200 .local/serve.log
exit 1
