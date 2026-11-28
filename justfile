# Start the dev server in the background; `just logs` follows it, `just stop` ends it.
dev:
    #!/usr/bin/env bash
    set -euo pipefail
    if [ -f .dev.pid ] && kill -0 "$(cat .dev.pid)" 2>/dev/null; then
        echo "already running (pid $(cat .dev.pid))"; exit 0
    fi
    set -m  # own process group, so stop also ends the server's children
    # Server-side fetches go to https://api.prayer.c3.test, whose cert comes from
    # dev-proxy's c3 CA; Node only trusts it when told at startup.
    ca="$HOME/src/dev-proxy/certs/ca-c3/rootCA.pem"
    [ -f "$ca" ] && export NODE_EXTRA_CA_CERTS="$ca"
    # Loopback only: other devices reach it as https://prayer.c3.test via dev-proxy.
    nohup npm run dev -- --host 127.0.0.1 > .dev.log 2>&1 &
    echo $! > .dev.pid
    sleep 2
    kill -0 "$(cat .dev.pid)" 2>/dev/null || { cat .dev.log; rm -f .dev.pid; exit 1; }
    echo "prayer-remix on https://prayer.c3.test (http://localhost:5173, pid $(cat .dev.pid)); just logs to follow"

stop:
    #!/usr/bin/env bash
    [ -f .dev.pid ] || { echo "not running"; exit 0; }
    kill -- -"$(cat .dev.pid)" 2>/dev/null || true
    rm -f .dev.pid

logs:
    tail -f .dev.log

# No database to fill; here so the repo meets the project contract.
seed:
    @echo "no database to seed; data comes from prayer-room-api"
