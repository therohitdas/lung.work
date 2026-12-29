#!/bin/bash
set -eu
cd "$(dirname "$0")"/..
: "${JAVA_HOME:?Set JAVA_HOME to JDK 17}" "${ANDROID_HOME:?Set ANDROID_HOME}"
export PATH="$JAVA_HOME/bin:$PATH"
bt=${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}
plat=${ANDROID_JAR:-$ANDROID_HOME/platforms/android-35/android.jar}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{gen,classes,dex} dist
"$bt/aapt2" compile --dir android/res -o "$tmp/resources.zip"
"$bt/aapt2" link -I "$plat" --manifest android/AndroidManifest.xml --java "$tmp/gen" -A app -o "$tmp/base.apk" "$tmp/resources.zip"
javac --release 11 -classpath "$plat" -d "$tmp/classes" $(find android/src "$tmp/gen" -name '*.java')
jar cf "$tmp/classes.jar" -C "$tmp/classes" .
"$bt/d8" --min-api 31 --lib "$plat" --output "$tmp/dex" "$tmp/classes.jar"
(cd "$tmp/dex" && zip -q ../base.apk classes.dex)
"$bt/zipalign" -f 4 "$tmp/base.apk" "$tmp/ready.apk"
dir="$HOME/.android/lung-work-beta"
mkdir -m 700 -p "$dir"
# Local development signing identity only. Never bundled with the APK.
if [ ! -f "$dir/debug.jks" ];then
 keytool -genkeypair -storepass android -keypass android -alias lungwork -keystore "$dir/debug.jks" -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Lung Work Local Beta"
 chmod 600 "$dir/debug.jks"
fi
"$bt/apksigner" sign --ks "$dir/debug.jks" --ks-pass pass:android --out dist/lung-work-beta.apk "$tmp/ready.apk"
"$bt/apksigner" verify --verbose dist/lung-work-beta.apk
