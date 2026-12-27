#!/bin/bash
# Прогон всех проверок: bash tests/run.sh   (нужны node, playwright и python3)
# Тест считается проваленным, если напечатал FAIL или завершился с ошибкой.
cd "$(dirname "$0")/.." || exit 1
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
PORT="${PORT:-8910}"; export BASE="http://localhost:$PORT"
TMP=$(mktemp -d); mkdir "$TMP/site"
cp -r . "$TMP/site/"; rm -rf "$TMP/site/.git"; cp tests/host.html "$TMP/site/"
python3 -m http.server "$PORT" --directory "$TMP/site" >/dev/null 2>&1 & SRV=$!
trap 'kill $SRV 2>/dev/null; rm -rf "$TMP"' EXIT
sleep 1
bad=0; total=0
for t in ${@:-tests/*.test.js}; do
  total=$((total+1)); out=$(timeout 240 node "$t" 2>&1); rc=$?
  n=$(echo "$out" | grep -c '^PASS'); f=$(echo "$out" | grep -E 'FAIL|Error' | head -5)
  if [ $rc -ne 0 ] || [ -n "$f" ]; then bad=$((bad+1)); echo "✗ $(basename $t): $n PASS"; echo "$f"; else echo "✓ $(basename $t): $n PASS"; fi
done
echo "---- $((total-bad))/$total тестов без ошибок"
[ $bad -eq 0 ]
