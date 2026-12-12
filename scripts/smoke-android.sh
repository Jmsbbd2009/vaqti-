#!/usr/bin/env bash
set -euo pipefail

apk='android/app/build/outputs/apk/release/app-release.apk'
package='uz.booleanteam.vaqti3'
adb install -r "$apk"
adb shell pm grant "$package" android.permission.ACCESS_COARSE_LOCATION
adb logcat -c
adb shell am start -W -n "$package/.MainActivity"
sleep 20

if ! adb shell pidof "$package"; then
  adb logcat -d -s AndroidRuntime:E ReactNativeJS:V ReactNative:V | tail -120
  echo 'Vaqti did not remain running on the emulator.' >&2
  exit 1
fi

if adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | grep -E 'Unable to load script|FATAL EXCEPTION|ReactNativeJS:.*Error:'; then
  echo 'Vaqti reported a runtime error.' >&2
  exit 1
fi

ui_file="${RUNNER_TEMP:-.}/vaqti-ui.xml"
dump_ui() {
  adb shell uiautomator dump /sdcard/window.xml >/dev/null
  adb exec-out cat /sdcard/window.xml > "$ui_file"
}
find_bounds() {
  python3 - "$ui_file" "$1" <<'PY'
import re, sys, xml.etree.ElementTree as ET
root = ET.parse(sys.argv[1]).getroot()
for node in root.iter('node'):
    label = node.attrib.get('text', '') + ' ' + node.attrib.get('content-desc', '')
    if sys.argv[2] in label:
        numbers = list(map(int, re.findall(r'\d+', node.attrib['bounds'])))
        print((numbers[0] + numbers[2]) // 2, (numbers[1] + numbers[3]) // 2)
        sys.exit(0)
sys.exit(1)
PY
}
dump_ui
read -r x y < <(find_bounds 'Qur’on')
adb shell input tap "$x" "$y"
sleep 4
dump_ui
if ! grep -q 'Oyat ustida mulohaza' "$ui_file"; then
  echo 'Qur’on page did not open.' >&2
  exit 1
fi
if ! adb shell pidof "$package"; then
  echo 'Vaqti stopped after opening the Qur’on page.' >&2
  exit 1
fi
echo 'Release APK and Qur’on page opened without Metro.'
