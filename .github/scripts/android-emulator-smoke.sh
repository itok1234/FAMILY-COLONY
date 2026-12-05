#!/usr/bin/env bash
set -euo pipefail

APK="${RUNNER_TEMP}/family-colony-debug.apk"
PACKAGE="com.cdl.familycolonyv5d.onlinetest2"
ARTIFACTS="${GITHUB_WORKSPACE}/artifacts"
SCREENSHOT="${ARTIFACTS}/family-colony-android11-emulator.png"

echo "EMULATOR_APK_PATH=$APK"
test -s "$APK"
ls -lh "$APK"

adb install -r "$APK"
adb shell monkey -p "$PACKAGE" 1
sleep 12
adb shell pidof "$PACKAGE"
adb shell dumpsys activity activities | grep -F "$PACKAGE"

mkdir -p "$ARTIFACTS"
adb logcat -d -s FCWebView:V '*:S' > "$ARTIFACTS/fc-webview.log"
cat "$ARTIFACTS/fc-webview.log"
# Preserve full diagnostics and a screenshot before asserting WebView callbacks.
adb logcat -d > "$ARTIFACTS/android-full.log"
adb shell dumpsys webviewupdate > "$ARTIFACTS/webview-provider.txt" 2>&1 || true
adb shell screencap -p /sdcard/fc-screen.png
adb pull /sdcard/fc-screen.png "$ARTIFACTS/family-colony-android11-emulator.png"

python3 -m pip install --quiet pillow
rendered=0
for attempt in 1 2 3 4 5; do
  adb exec-out screencap -p > "$SCREENSHOT"
  if python3 - "$SCREENSHOT" <<'PY'
from PIL import Image
import sys
im=Image.open(sys.argv[1]).convert("RGB")
pixels=im.resize((270,480)).getdata()
colorful=sum(1 for r,g,b in pixels if max(r,g,b)-min(r,g,b)>35 and max(r,g,b)>70)
print(f"SCREENSHOT_CHECK size={im.size} colorful_pixels={colorful}")
raise SystemExit(0 if colorful>5000 else 1)
PY
  then
    rendered=1
    echo "ANDROID_VISUAL_RENDER_PASS"
    break
  fi
  echo "Android screenshot still blank; retry $attempt"
  adb shell input tap 540 900
  sleep 2
done

if [ "$rendered" -ne 1 ]; then
  echo "ANDROID_VISUAL_RENDER_FAIL: screenshot is blank/dark; refusing green build"
  exit 1
fi

grep -q "DIAG_RESULT" "$ARTIFACTS/fc-webview.log" || {
  echo "WEBVIEW_DIAGNOSTIC_MISSING: callback did not report; full logs and screenshot retained"
  exit 1
}
grep -q "world=true" "$ARTIFACTS/fc-webview.log"
grep -Eq "height=[5-9][0-9][0-9]" "$ARTIFACTS/fc-webview.log"
grep -q "frameVisibility=visible" "$ARTIFACTS/fc-webview.log"
grep -q "landingVisibility=visible" "$ARTIFACTS/fc-webview.log"
