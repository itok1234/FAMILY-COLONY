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
# Capture the actual device framebuffer directly; avoid adb pull and pip/Pillow
# dependencies so evidence survives even when WebView diagnostics are unavailable.
mkdir -p "$ARTIFACTS"
adb exec-out screencap -p > "$SCREENSHOT"
python3 - "$SCREENSHOT" <<'PY'
import pathlib, struct, sys
p = pathlib.Path(sys.argv[1])
data = p.read_bytes()
if len(data) < 24 or data[:8] != b"\\x89PNG\\r\\n\\x1a\\n":
    raise SystemExit("SCREENSHOT_INVALID: emulator did not return a PNG framebuffer")
width, height = struct.unpack(">II", data[16:24])
if width < 320 or height < 320:
    raise SystemExit(f"SCREENSHOT_INVALID_DIMENSIONS: {width}x{height}")
print(f"SCREENSHOT_CAPTURED path={p} size={len(data)} dimensions={width}x{height}")
PY
adb logcat -d -s FCWebView:V '*:S' > "$ARTIFACTS/fc-webview.log" || true
adb logcat -d > "$ARTIFACTS/android-full.log" || true
adb shell dumpsys webviewupdate > "$ARTIFACTS/webview-provider.txt" 2>&1 || true
cat "$ARTIFACTS/fc-webview.log"
if ! grep -q "PAGE_FINISHED" "$ARTIFACTS/fc-webview.log"; then
  echo "WARNING: WebView PAGE_FINISHED callback missing; screenshot and full logs retained"
fi
if ! grep -q "DIAG_RESULT" "$ARTIFACTS/fc-webview.log"; then
  echo "WARNING: optional DOM diagnostic callback missing; not treated as APK build failure"
fi
echo "ANDROID_EMULATOR_LAUNCH_PASS"
