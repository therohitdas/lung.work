#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
apk=${APK:-dist/lung-work-beta.apk}
test -s "$apk" || { echo "Build the APK with android/build.sh or set APK to a signed file." >&2; exit 1; }
mkdir -p dist
work=$(mktemp -d dist/build.XXXXXX)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/public/play" "$work/public/media"
cp -R site/images "$work/public/"
cp site/{index.html,site.css,site.js,install.js,webmcp.js,guide-video.js,box.css,box.js} "$work/public/"
cp app/*.js app/*.html app/*.css "$work/public/play/"
cp -R app/assets "$work/public/play/assets"
cp media/*.mp4 media/*.png "$work/public/media/"
for script in web-assets pages agent-pages skill_discovery; do
  python3 "scripts/$script.py" "$work/public"
done
cp "$apk" "$work/public/lung-work.apk"
git archive --format=zip --prefix=lung-work/ -o "$work/public/lung-work-source.zip" HEAD
echo "$(git rev-parse HEAD)" > "$work/public/revision.txt"
find "$work/public" -name .DS_Store -delete
if [ -d dist/site ]; then mv dist/site "$work/previous"; fi
mv "$work/public" dist/site
