#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export RELEASE=$(git rev-parse HEAD)
test -z "$(git status --porcelain)" || { echo "Use a clean release checkout."; exit 1; }
test "$RELEASE" = "$(git ls-remote origin refs/heads/main | cut -f1)" || { echo "Push tested main first."; exit 1; }
target=${LAB_HOST:-lab-boi}
remote=/opt/applications/lung-work
repo=https://github.com/therohitdas/lung.work.git
apk=dist/lung-work-beta.apk
checksum=$(shasum -a 256 "$apk" | cut -d' ' -f1)
ssh "$target" bash -s -- "$remote" "$repo" "$RELEASE" <<'REMOTE'
set -euo pipefail
if [ ! -d "$1" ]; then git clone "$2" "$1"; fi
cd "$1"
test "$(git remote get-url origin)" = "$2"
test -z "$(git status --porcelain)"
git fetch origin main
git switch main
git merge --ff-only origin/main
test "$(git rev-parse HEAD)" = "$3"
mkdir -p dist
REMOTE
scp "$apk" "$target:$remote/dist/$RELEASE.apk"
ssh "$target" bash -s -- "$remote" "$RELEASE" "$checksum" <<'REMOTE'
set -euo pipefail
cd "$1"
export RELEASE="$2" APK="dist/$2.apk"
echo "$3  $APK" | sha256sum --check -
bash scripts/site.sh
docker compose config --quiet
docker compose build --pull
docker compose up -d --wait
docker compose ps
docker compose logs --tail=20 game
REMOTE
