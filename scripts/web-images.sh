#!/usr/bin/env bash
# Rebuild the web-only derivatives from the lossless game art and captures.
set -eu
cd "$(dirname "$0")/.."
mkdir -p site/images
encode() {
  cwebp -quiet -mt -m 6 -q "$3" -resize "$2" 0 "$1" -o "site/images/$4.webp"
}
for name in sky flight hangar; do encode app/assets/$name.png 1817 88 "$name"; done
encode app/assets/sky.png 1100 80 sky-small
for name in mill cherry lake; do
  encode app/assets/$name.png 432 91 "$name"
  encode app/assets/$name.png 212 86 "$name-thumb"
  encode media/$name.png 960 85 "$name-poster"
done
for name in routes hangar collectibles night; do encode media/$name.png 1080 89 "$name-shot"; done
for name in guide-easy guide-box guide-editor night reminders routines; do encode media/$name.png 368 83 "$name-thumb"; done
for name in guide-easy guide-box guide-editor reminders routines; do encode media/$name.png 1080 89 "$name-shot"; done
node scripts/web-sprite.cjs
