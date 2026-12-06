#!/bin/sh
set -eu

cd /app
export PYTHONPATH=/app/backend

python3 -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --proxy-headers &
API_PID=$!
WEB_PID=""
cleanup() {
  if [ -n "$WEB_PID" ]; then kill "$WEB_PID" 2>/dev/null || true; fi
  kill "$API_PID" 2>/dev/null || true
}
trap cleanup INT TERM EXIT

python3 - "$API_PID" <<'PY'
import sys
import time
import urllib.error
import urllib.request

pid = int(sys.argv[1])
for _ in range(40):
    try:
        with urllib.request.urlopen("http://127.0.0.1:8000/health", timeout=1) as response:
            if response.status == 200:
                break
    except (urllib.error.URLError, TimeoutError):
        pass
    try:
        import os
        os.kill(pid, 0)
    except OSError as exc:
        raise SystemExit("YatraMind API exited before it became ready") from exc
    time.sleep(0.25)
else:
    raise SystemExit("YatraMind API health check did not become ready")
PY

./node_modules/.bin/next start --hostname "${HOSTNAME:-0.0.0.0}" --port "${PORT:-3000}" &
WEB_PID=$!
wait "$WEB_PID"
