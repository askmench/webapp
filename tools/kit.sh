#!/bin/bash
# Draws what an app wears from the one drawing of its kit: logo.svg, a square, whose ground is `ground` in app.json. What Mench is, in full: https://mench.com/about
#   tools/kit.sh apps/superhost      (it needs rsvg-convert and ImageMagick; what it draws is kept in the repository, so that whoever builds an app needs neither)
set -e
cd "$1"; ground=$(node -p "require('./app.json').ground || '#ffffff'"); mark=$(node -p "require('./app.json').mark || 'logo.svg'"); wide=$(node -p "Math.round((require('./app.json').wide || 0.645) * 1024)")      # `wide`: how much of the icon the drawing takes
front=$((wide * 336 / 1024)); [ $front -gt 226 ] && front=226
at() { rsvg-convert -w "$2" -h "$2" --keep-aspect-ratio "$1" -o /tmp/kit.png; }      # a drawing at a size
on() { convert -size "$1x$1" xc:none /tmp/kit.png -gravity center -composite -strip "$2"; }      # ...in the middle of a square nothing else is on
rm -rf Icon.xcassets res; mkdir -p Icon.xcassets/AppIcon.appiconset Icon.xcassets/Logo.imageset res/drawable-nodpi res/mipmap-anydpi-v26 res/values
echo '{ "info": { "author": "xcode", "version": 1 } }' > Icon.xcassets/Contents.json
at logo.svg $wide; convert -size 1024x1024 "xc:$ground" /tmp/kit.png -gravity center -composite -alpha off -strip Icon.xcassets/AppIcon.appiconset/icon.png      # (Apple takes no icon that anything shows through)
echo '{ "images": [{ "filename": "icon.png", "idiom": "universal", "platform": "ios", "size": "1024x1024" }], "info": { "author": "xcode", "version": 1 } }' > Icon.xcassets/AppIcon.appiconset/Contents.json
convert Icon.xcassets/AppIcon.appiconset/icon.png -resize 360x360 -strip Icon.xcassets/Logo.imageset/logo.png; echo '{ "images": [{ "filename": "logo.png", "idiom": "universal" }], "info": { "author": "xcode", "version": 1 } }' > Icon.xcassets/Logo.imageset/Contents.json
cp Icon.xcassets/Logo.imageset/logo.png res/drawable-nodpi/logo.png
# Android cuts the icon to the shape of each phone: what is drawn stays inside the middle two thirds
at logo.svg $front; on 432 res/drawable-nodpi/icon_front.png
# ...and shows it in one color where its owner wants all icons alike, and beside the hour when it rings
at "$mark" $front; on 432 /tmp/one.png; convert /tmp/one.png -alpha extract -background white -alpha shape -strip res/drawable-nodpi/icon_mark.png
at "$mark" 88; on 96 /tmp/one.png; convert /tmp/one.png -alpha extract -background white -alpha shape -strip res/drawable-nodpi/mark.png
echo "<resources><color name=\"ground\">$ground</color></resources>" > res/values/kit.xml
echo '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/ground" /><foreground android:drawable="@drawable/icon_front" /><monochrome android:drawable="@drawable/icon_mark" /></adaptive-icon>' > res/mipmap-anydpi-v26/icon.xml
rm -f /tmp/kit.png /tmp/one.png
