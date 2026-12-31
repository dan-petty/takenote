#!/usr/bin/env bash
# Runs a command with a browser that draws on a graphics card. It starts the browser in the cluster, and stops it when the last job is done.
# usage: tools/far.sh node tools/cam.mjs OUTDIR name1 'query1' [name2 'query2' ...]
# env: SHOT_BROWSER=<namespace>/<deployment>, browser-gpu/browser if it is not set. The deployment runs `playwright launch-server` on port 3000 and logs its address.
# It needs kubectl, with the right to scale the deployment, and flock.
set -euo pipefail
[ $# -gt 0 ] || { sed -n '2,5s/^# //p' "$0"; exit 2; }
browser=${SHOT_BROWSER:-browser-gpu/browser} space=${browser%/*} deploy=deploy/${browser#*/}
locks=${TMPDIR:-/tmp}/takenote-cam mark=$locks/far-${browser/\//-} started=$mark-started log=$(mktemp) job='' door='' way=''; mkdir -p "$locks"
# In the background, because a signal ends only a wait at once. No program keeps the lock: the file server of cam.mjs stays when the job ends.
run() { local code=0; "$@" <&0 9>&- & job=$!; wait "$job" || code=$?; job=''; return "$code"; }
# Ends a program, after 10 seconds by force: nothing may keep the browser from its stop.
end() { [ -z "$1" ] || { kill "$1" 2>/dev/null; for _ in $(seq 100); do kill -0 "$1" 2>/dev/null || return 0; sleep .1; done; kill -9 "$1"; } || true; }
# Each job holds a shared lock of its browser while it uses it. The one that gets the lock alone at its end is the last one. A browser that a person started stays.
finish() {
  code=$?; trap '' INT TERM HUP; end "$job"; end "$door"; rm -f "$log"
  if ! flock -n -x 9; then echo 'Another job still uses the far browser, and stops it.' >&2
  elif [ ! -e "$started" ]; then [ -z "$way" ] || echo 'The far browser ran before, so it stays.' >&2
  elif kubectl -n "$space" scale "$deploy" --replicas=0 >/dev/null; then rm -f "$started"; echo 'The far browser is stopped.' >&2
  else echo "THE FAR BROWSER STILL RUNS. Stop it: kubectl -n $space scale $deploy --replicas=0" >&2; code=1; fi
  exit "$code"
}
exec 9>"$mark.lock"; flock -s 9; trap finish EXIT; trap 'exit 130' INT; trap 'exit 143' TERM HUP
count=$(kubectl -n "$space" get "$deploy" -o jsonpath='{.spec.replicas}')
if [ "$count" = 0 ]; then touch "$started"; kubectl -n "$space" scale "$deploy" --replicas=1 >/dev/null; fi
run kubectl -n "$space" rollout status "$deploy" --timeout=5m >&2
kubectl -n "$space" port-forward "$deploy" :3000 >"$log" 2>&1 9>&- & door=$!
for _ in $(seq 100); do port=$(sed -n 's/^Forwarding from 127.0.0.1:\([0-9]*\).*/\1/p' "$log"); [ -z "$port" ] || break; sleep .1; done
[ -n "$port" ] || { echo "No way to the far browser: $(cat "$log")" >&2; exit 1; }
# The path in the address is a password: it goes only to the command. The client must have the release of the server.
way=$(kubectl -n "$space" logs "$deploy" 2>/dev/null | sed -n 's|^.*ws://[^/]*/||p' | tail -1) release=$(kubectl -n "$space" get "$deploy" -o jsonpath='{.spec.template.spec.containers[0].image}' | sed -n 's/.*:v\([0-9.]*\).*/\1/p')
export GPU_BROWSER_WS="ws://127.0.0.1:$port/$way" GPU_BROWSER_RELEASE=$release
run "$@"
