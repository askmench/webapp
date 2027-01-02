#!/bin/bash
# The walk through the Android app, on the emulator that runs here, and its screens as pictures in the log (tools/seen.sh). What Mench is, in full: https://mench.com/about
adb shell settings put global hide_error_dialogs 1      # (the emulator is slow, and its own Home Screen is said not to respond: that window would lie over every picture. One that is there already is closed right before the walk)
node trial/site.js 8787 > /tmp/site.log 2>&1 &
adb reverse tcp:8787 tcp:8787      # (the machine it runs on answers for the site)
cd android/app/build/outputs/apk && adb install -r -g debug/app-debug.apk && adb install -r androidTest/debug/app-debug-androidTest.apk
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null
# the bar over every picture is that of a phone that is charged and has a signal
adb shell settings put global sysui_demo_allowed 1; for c in 'enter' 'clock -e hhmm 0941' 'battery -e level 100 -e plugged false' 'notifications -e visible false'; do adb shell am broadcast -a com.android.systemui.demo -e command $c > /dev/null; done
only=$(git log -1 --format=%B | sed -n 's/^Only the walk: //p' | tr -d ' ' | tr ',' '\n' | sed 's/^/com.mench.phone.WalkTest#/' | paste -sd, -)      # (a commit whose message names one of the walks, or several with a comma between them, is tried on those alone: WalkTest.kt)
# (for the stores it is a quarter past nine or so, as the bar over the pictures says: what an app says of the hour fits it)
[ "$only" = com.mench.phone.WalkTest#forTheStores ] && { o=$((9 - 10#$(date -u +%H) - ($(date -u +%-M) > 40))); [ $o -ge -12 ] && adb shell cmd alarm set-timezone "Etc/GMT$([ $o -gt 0 ] && echo "-$o" || echo "+$((-o))")"; }
adb shell am instrument -w $([ -n "$only" ] && echo "-e class $only" || echo "-e notClass com.mench.phone.WalkTest#forTheStores") com.mench.phone.trial.test/androidx.test.runner.AndroidJUnitRunner | tee /tmp/walk.log | head -60
cd - > /dev/null; mkdir -p /tmp/seen && adb pull /sdcard/Android/data/com.mench.phone.trial/files/seen /tmp > /dev/null
adb logcat -d -s mench AndroidRuntime | tail -40; tail -25 /tmp/site.log
# the app of each site opens too, made as small as a store gets it (made/, by .github/workflows/apps.yml). Nobody signs in there, and the phone has no signal: a site is asked for nothing
adb shell svc wifi disable; adb shell svc data disable; sleep 3
for f in made/*.apk; do [ -f "$f" ] || continue; n=$(basename "$f" .apk); id=$(node -p "require('./apps/$n/app.json').id"); adb install -r -g "$f" > /dev/null && adb logcat -c && adb shell am start -W -n "$id/com.mench.phone.Main" | grep -E "Status|TotalTime"; sleep 6; adb exec-out screencap -p > "/tmp/seen/90-$n.png"; adb logcat -d -s AndroidRuntime:E | head -20; done
command -v convert > /dev/null || sudo apt-get install -y -qq imagemagick > /dev/null 2>&1; for f in /tmp/seen/*.png; do [ -f "$f" ] && convert "$f" -resize x1100 -quality 60 "${f%.png}.jpg" && rm "$f"; done
tools/seen.sh /tmp/seen
grep -q "^OK (" /tmp/walk.log
