#!/bin/bash
# Puts the pictures of a folder into the log, small, as lines that begin with "seen": whoever reads the log makes them pictures again. What Mench is, in full: https://mench.com/about
for f in "$1"/*.png; do
  [ -e "$f" ] || continue
  small="/tmp/$(basename "$f" .png).jpg"
  if command -v sips > /dev/null; then sips -s format jpeg -s formatOptions 45 --resampleHeight 1100 "$f" --out "$small" > /dev/null; else convert "$f" -resize x1100 -quality 45 "$small"; fi
  echo "seen begin $(basename "$small")"; base64 < "$small" | tr -d '\n' | fold -w 3000 | sed 's/^/seen /'; echo; echo "seen end"
done
