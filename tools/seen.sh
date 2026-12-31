#!/bin/bash
# Puts the pictures of a folder into the log, small, as lines that begin with "seen": whoever reads the log makes them pictures again. What Mench is, in full: https://mench.com/about
for f in "$1"/*.png; do [ -e "$f" ] && sips -s format jpeg -s formatOptions 45 --resampleHeight 1100 "$f" --out "${f%.png}.jpg" > /dev/null; done
for f in "$1"/*.jpg; do [ -e "$f" ] || continue; echo "seen begin $(basename "$f")"; base64 < "$f" | tr -d '\n' | fold -w 3000 | sed 's/^/seen /'; echo; echo "seen end"; done
