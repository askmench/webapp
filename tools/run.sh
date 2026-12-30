#!/bin/bash
# starts the site on the local database; the process id stands in /tmp/look.pid
cd /home/claude/webapp; [ -f /tmp/look.pid ] && kill $(cat /tmp/look.pid) 2>/dev/null; sleep 1
MENCH_DEV=1 PORT=3999 MENCH_SITE_KEY=$(cat /tmp/look.key) DATABASE_URL=postgres://postgres@127.0.0.1:5433/look timeout 5400 node server.js > /tmp/look.log 2>&1 &
echo $! > /tmp/look.pid
for i in $(seq 1 60); do grep -q "is listening" /tmp/look.log && break; sleep 1; done; grep -E "listening|admins\]|Error|error" /tmp/look.log | cut -c1-240 | head
