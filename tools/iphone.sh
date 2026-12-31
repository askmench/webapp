#!/bin/bash
# Builds the iPhone app of the made-up site and walks through it on a simulator that runs here; its screens go into the log as pictures (tools/seen.sh). What Mench is, in full: https://mench.com/about
set -o pipefail
command -v xcodegen > /dev/null || HOMEBREW_NO_AUTO_UPDATE=1 brew install -q xcodegen > /dev/null 2>&1
node trial/site.js 8787 > /tmp/site.log 2>&1 &
export SITE=http://127.0.0.1:8787 CALLED="Harbour Homes" ID=com.mench.phone.trial KIT=../trial/kit
export FORCAMERA="$(node -p "require('./trial/kit/words.json').forcamera")"
cd iphone && xcodegen generate -q || exit 1
phone=$(xcrun simctl list devices available | grep -E "^ +iPhone [0-9]+ \(" | tail -1 | grep -oE "[0-9A-F]{8}-[0-9A-F-]{27}"); echo "on $(xcrun simctl list devices | grep "$phone")"
(xcrun simctl boot "$phone"; xcrun simctl bootstatus "$phone" -b) > /tmp/boot.log 2>&1 &      # (it starts while the app is built: a phone that is only just starting opens no app in time)
booted=$!
of=(-project Mench.xcodeproj -scheme Mench -destination "id=$phone" -derivedDataPath build/made CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO CODE_SIGN_STYLE=Manual)
xcodebuild "${of[@]}" build-for-testing > /tmp/build.log 2>&1; made=$?
grep -E "(error|warning): " /tmp/build.log | sed "s|$PWD/||" | sort -u | head -${LINES_OF_ERRORS:-90}; echo "built: $made"; [ $made = 0 ] || { tail -5 /tmp/build.log; exit 1; }
wait $booted; tail -1 /tmp/boot.log; xcrun simctl install "$phone" build/made/Build/Products/Debug-iphonesimulator/Mench.app && xcrun simctl launch "$phone" "$ID" && sleep 20 && xcrun simctl terminate "$phone" "$ID"
xcodebuild "${of[@]}" test-without-building > /tmp/walk.log 2>&1; walked=$?
grep -vE "^ *t = |^$" /tmp/walk.log | tail -120 | cut -c1-400; echo "walked: $walked"; tail -25 /tmp/site.log
cd .. && tools/seen.sh /tmp/seen
exit $walked
