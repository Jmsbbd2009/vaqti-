#!/usr/bin/env bash
set -euo pipefail

apk='android/app/build/outputs/apk/release/app-release.apk'
package='uz.booleanteam.vaqti3'
adb install -r "$apk"
adb shell pm grant "$package" android.permission.ACCESS_COARSE_LOCATION
adb shell pm grant "$package" android.permission.ACCESS_FINE_LOCATION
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

size=$(adb shell wm size | tr -d '\r' | tail -n 1 | awk '{print $3}')
width=${size%x*}
height=${size#*x}
# Six equal tabs: Qur’on is the fourth, whose centre is 7/12 of the width.
adb shell input tap "$((width * 7 / 12))" "$((height - 85))"
sleep 5
adb exec-out screencap -p > quran-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > quran-ui.xml
grep -q 'Oyat ustida mulohaza' quran-ui.xml

# Open the first sura after scrolling past the reflection card. Its controls
# must be reachable; otherwise a long sura list can appear to be unresponsive.
adb shell input swipe "$((width / 2))" "$((height - 150))" "$((width / 2))" "$((height - 420))" 350
sleep 2
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > quran-ui.xml
coords=$(python3 - <<'PY'
import re, xml.etree.ElementTree as ET
root = ET.parse('quran-ui.xml').getroot()
for node in root.iter('node'):
    if node.attrib.get('text', '').startswith('1. '):
        nums = list(map(int, re.findall(r'\d+', node.attrib['bounds'])))
        print((nums[0] + nums[2]) // 2, (nums[1] + nums[3]) // 2)
        break
PY
)
if [[ -z "$coords" ]]; then echo 'First sura is not reachable.' >&2; exit 1; fi
adb shell input tap $coords
sleep 15
adb exec-out screencap -p > sura-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > sura-ui.xml
grep -q 'Butun surani tinglash' sura-ui.xml
adb shell input swipe "$((width / 2))" "$((height - 145))" "$((width / 2))" "$((height - 420))" 350
sleep 2
adb exec-out screencap -p > verse-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > verse-ui.xml
grep -q 'Shu oyatni tinglash' verse-ui.xml
if ! adb shell pidof "$package"; then
  echo 'Vaqti stopped after opening the Qur’on page.' >&2
  exit 1
fi
if adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | grep -E 'FATAL EXCEPTION|ReactNativeJS:.*Error:'; then
  echo 'Vaqti reported a runtime error after navigation.' >&2
  exit 1
fi
echo 'Release APK opened the Qur’on tab and first sura with audio controls without Metro.'
