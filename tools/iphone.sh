#!/bin/bash
# Builds the iPhone app of the made-up site and walks through it on a simulator that runs here; its screens go into the log as pictures (tools/seen.sh). What Mench is, in full: https://mench.com/about
set -o pipefail
command -v xcodegen > /dev/null || HOMEBREW_NO_AUTO_UPDATE=1 brew install -q xcodegen > /dev/null 2>&1
node trial/site.js 8787 > /tmp/site.log 2>&1 &
kit=${1:-trial/kit}; its() { node -p "require('./$kit/$1.json').$2"; }
export KIT=../$kit SITE="$(its app site)" HOST="$(its app site | sed 's|.*//||; s|:.*||')" CALLED="$(its app called)" ID="$(its app id)" FORCAMERA="$(its words forcamera)"
# why the app died, as the machine wrote it down
crash() { sleep 5; f=$(ls -t ~/Library/Logs/DiagnosticReports/Mench*.ips 2> /dev/null | head -1); [ -n "$f" ] && node -e "const t = require('fs').readFileSync(process.argv[1], 'utf8'), j = JSON.parse(t.slice(t.indexOf('\n'))), at = j.threads[j.faultingThread]; console.log('crash:', JSON.stringify([j.exception, j.termination, j.asi])); for (const f of at.frames.slice(0, 40)) console.log('crash:  ' + (j.usedImages[f.imageIndex] || {}).name + ' ' + (f.symbol || '?') + ' ' + (f.sourceFile || '') + ':' + (f.sourceLine || ''));" "$f"; return 0; }
only=$(git log -1 --format=%B | sed -n 's/^Only the walk: //p' | tr ',' ' ')      # (a commit whose message names one of the walks, or several with a comma between them, is tried on those alone: WalkTest.swift)
# (for the stores it is a quarter past nine or so, as the bar over the pictures says: a phone that runs here goes by the clock of this machine)
[ "$only" = forTheStores ] && { o=$((9 - 10#$(date -u +%H) - ($(date -u +%-M) > 40))); [ $o -ge -12 ] && sudo ln -sf "/usr/share/zoneinfo/Etc/GMT$([ $o -gt 0 ] && echo "-$o" || echo "+$((-o))")" /etc/localtime; date; }
cd iphone && xcodegen generate -q || exit 1
phone=$(xcrun simctl list devices available | grep -E "^ +iPhone [0-9]+ \(" | tail -1 | grep -oE "[0-9A-F]{8}-[0-9A-F-]{27}"); echo "on $(xcrun simctl list devices | grep "$phone")"
(xcrun simctl boot "$phone"; xcrun simctl bootstatus "$phone" -b) > /tmp/boot.log 2>&1 &      # (it starts while the app is built: a phone that is only just starting opens no app in time)
booted=$!
of=(-project Mench.xcodeproj -scheme Mench -destination "id=$phone" -derivedDataPath build/made CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO CODE_SIGN_STYLE=Manual)
xcodebuild "${of[@]}" build-for-testing > /tmp/build.log 2>&1; made=$?
grep -E "(error|warning): " /tmp/build.log | sed "s|$PWD/||" | sort -u | head -${LINES_OF_ERRORS:-90}; echo "built: $made"; [ $made = 0 ] || { tail -5 /tmp/build.log; exit 1; }
wait $booted; tail -1 /tmp/boot.log; xcrun simctl status_bar "$phone" override --time 9:41 --dataNetwork wifi --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 --batteryState discharging --batteryLevel 100; xcrun simctl install "$phone" build/made/Build/Products/Debug-iphonesimulator/Mench.app && xcrun simctl launch "$phone" "$ID" && sleep 15 && { xcrun simctl terminate "$phone" "$ID" 2> /dev/null || crash; }
# while the walk goes: whether the app is stuck, and where
(while sleep 12; do p=$(pgrep -x Mench | head -1); [ -n "$p" ] || continue; c=$(ps -o %cpu= -p "$p" | cut -d. -f1 | tr -d ' '); if [ "${c:-0}" -gt 75 ]; then echo "$(date +%T) $c%" >> /tmp/busy.log; sample "$p" 2 -mayDie -file /tmp/sample.txt > /dev/null 2>&1; fi; done) & looks=$!
# the phone turns dark and light again as the walk asks for it
(had=light; while sleep 1; do a=$(cat /tmp/appearance 2> /dev/null); [ -n "$a" ] && [ "$a" != "$had" ] && xcrun simctl ui "$phone" appearance "$a" && had=$a; done) & night=$!
xcodebuild "${of[@]}" $([ -n "$only" ] || echo -skip-testing:Walk/WalkTest/testForTheStores) $(for w in $only; do echo "-only-testing:Walk/WalkTest/test$(echo "${w:0:1}" | tr a-z A-Z)${w:1}"; done) test-without-building > /tmp/walk.log 2>&1; walked=$?; kill $looks $night
[ $walked = 0 ] || { echo "busy: $(tr '\n' ' ' < /tmp/busy.log 2> /dev/null)"; grep -m1 -A110 "main-thread" /tmp/sample.txt 2> /dev/null | cut -c1-230; }
grep -E " error: " /tmp/walk.log | head -4 | cut -c1-600; grep -E "^walk: " /tmp/walk.log | cut -c1-1500; grep -vE "^ *t = |^$" /tmp/walk.log | tail -70 | cut -c1-300; [ $walked = 0 ] || crash; echo "walked: $walked"; tail -25 /tmp/site.log
cd .. && tools/seen.sh /tmp/seen
exit $walked
