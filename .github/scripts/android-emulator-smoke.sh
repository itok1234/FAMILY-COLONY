#!/usr/bin/env bash
set -euo pipefail

APK="${FC_EMULATOR_APK:-${RUNNER_TEMP}/family-colony-debug.apk}"
PACKAGE="${FC_EMULATOR_PACKAGE:-com.cdl.familycolonyv5d.onlinetest2}"
ARTIFACTS="${GITHUB_WORKSPACE}/artifacts"
SCREENSHOT="${ARTIFACTS}/family-colony-android11-home.png"
WORLD_SCREENSHOT="${ARTIFACTS}/family-colony-android11-world.png"

echo "EMULATOR_APK_PATH=$APK"
test -s "$APK"
ls -lh "$APK"

adb install -r "$APK"
# Launch the known exported entry activity directly; monkey package discovery can fail on suffixed debug variants.
adb shell am start -W -n "$PACKAGE/com.cdl.familycolonyv5d.MainActivity"
# Allow the heavier Babylon-backed home bundle to finish its first WebView load on cold emulator boots.
sleep 30
# Process/activity inspection is diagnostic only: Android may report a valid
# foreground launch before pidof/dumpsys output settles on cold emulator boots.
mkdir -p "$ARTIFACTS"
adb shell pidof "$PACKAGE" > "$ARTIFACTS/app-pid.txt" 2>&1 || true
adb shell dumpsys activity activities > "$ARTIFACTS/activity.txt" 2>&1 || true

# Capture the actual device framebuffer directly; avoid adb pull and pip/Pillow
# dependencies so evidence survives even when WebView diagnostics are unavailable.
adb exec-out screencap -p > "$SCREENSHOT"
# Also exercise the dedicated Babylon scene entry after confirming the real launcher opens the home.
adb shell am force-stop "$PACKAGE"
adb shell am start -W -n "$PACKAGE/com.cdl.familycolonyv5d.MainActivity" --ez fc_test_scene true
sleep 30
adb exec-out screencap -p > "$WORLD_SCREENSHOT"
adb logcat -d -s FCWebView:V '*:S' > "$ARTIFACTS/fc-webview.log" || true
adb logcat -d > "$ARTIFACTS/android-full.log" || true
adb shell dumpsys webviewupdate > "$ARTIFACTS/webview-provider.txt" 2>&1 || true
cat "$ARTIFACTS/fc-webview.log"
if ! grep -Eq "PAGE_FINISHED .*appassets\.androidplatform\.net/assets/index\.html([?[:space:]]|$)" "$ARTIFACTS/fc-webview.log"; then
  echo "ERROR: launcher did not finish loading the FAMILY COLONY home page"
  exit 1
fi
if ! grep -Eq "PAGE_FINISHED .*appassets\.androidplatform\.net/assets/bee-kingdom-3d\.html([?[:space:]]|$)" "$ARTIFACTS/fc-webview.log"; then
  echo "ERROR: dedicated Babylon 3D scene did not finish loading on Android"
  exit 1
fi
if [ "$(wc -c < "$WORLD_SCREENSHOT")" -lt 50000 ]; then
  echo "ERROR: dedicated 3D scene screenshot is suspiciously small/blank"
  exit 1
fi
if ! grep -q "Babylon.js v" "$ARTIFACTS/fc-webview.log"; then
  echo "ERROR: Babylon.js WebGL runtime was not observed in Android WebView logs"
  exit 1
fi
for asset in humanoid bee palace; do
  if ! grep -q "\"${asset}\":\"loaded\"" "$ARTIFACTS/fc-webview.log"; then
    echo "ERROR: Android WebView did not confirm $asset GLB loaded; inspect FC3D_ASSET_STATUS logs"
    exit 1
  fi
done
if ! grep -q "PAGE_FINISHED" "$ARTIFACTS/fc-webview.log"; then
  echo "WARNING: WebView PAGE_FINISHED callback missing; screenshot and full logs retained"
fi
if ! grep -q "DIAG_RESULT" "$ARTIFACTS/fc-webview.log"; then
  echo "WARNING: optional DOM diagnostic callback missing; not treated as APK build failure"
fi
python3 - "$SCREENSHOT" <<'PY'
import pathlib, struct, sys
p = pathlib.Path(sys.argv[1])
data = p.read_bytes()
if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n":
    raise SystemExit("SCREENSHOT_INVALID: emulator did not return a PNG framebuffer")
width, height = struct.unpack(">II", data[16:24])
if width < 320 or height < 320:
    raise SystemExit(f"SCREENSHOT_INVALID_DIMENSIONS: {width}x{height}")
# Decode the PNG with the standard library and reject the known blank-navy failure.
import zlib
pos=8; raw=b""; idat=b""; color_type=None; bit_depth=None
while pos < len(data):
    n=struct.unpack(">I",data[pos:pos+4])[0]; typ=data[pos+4:pos+8]; chunk=data[pos+8:pos+8+n]; pos+=12+n
    if typ==b"IHDR":
        bit_depth=chunk[8]; color_type=chunk[9]
    elif typ==b"IDAT": idat+=chunk
    elif typ==b"IEND": break
if bit_depth!=8 or color_type not in (2,6):
    raise SystemExit(f"SCREENSHOT_UNSUPPORTED_PNG: bit_depth={bit_depth} color_type={color_type}")
channels=4 if color_type==6 else 3
stride=width*channels
decoded=zlib.decompress(idat)
prev=bytearray(stride); off=0; colorful=0; bright=0
for y in range(height):
    filt=decoded[off]; off+=1
    scan=bytearray(decoded[off:off+stride]); off+=stride
    for x in range(stride):
        a=scan[x-channels] if x>=channels else 0
        b=prev[x]
        c=prev[x-channels] if x>=channels else 0
        if filt==1: scan[x]=(scan[x]+a)&255
        elif filt==2: scan[x]=(scan[x]+b)&255
        elif filt==3: scan[x]=(scan[x]+((a+b)//2))&255
        elif filt==4:
            q=a+b-c; pa=abs(q-a); pb=abs(q-b); pc=abs(q-c)
            pr=a if pa<=pb and pa<=pc else (b if pb<=pc else c)
            scan[x]=(scan[x]+pr)&255
        elif filt!=0: raise SystemExit(f"PNG_FILTER_UNSUPPORTED: {filt}")
    for x in range(0,stride,channels):
        rr,gg,bb=scan[x:x+3]
        if max(rr,gg,bb)-min(rr,gg,bb)>28 and max(rr,gg,bb)>75: colorful+=1
        if max(rr,gg,bb)>135: bright+=1
    prev=scan
print(f"SCREENSHOT_CAPTURED path={p} size={len(data)} dimensions={width}x{height} colorful_pixels={colorful} bright_pixels={bright}")
if colorful < 5000 or bright < 3000:
    raise SystemExit(f"SCREENSHOT_VISUAL_FAIL: likely blank/incomplete render (colorful={colorful}, bright={bright})")

PY
echo "ANDROID_EMULATOR_LAUNCH_PASS"
