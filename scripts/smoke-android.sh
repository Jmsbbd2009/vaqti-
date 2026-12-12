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
adb shell input tap "$((width * 7 / 12))" "$((height - 50))"
sleep 5
adb exec-out screencap -p > quran-screen.png
if adb shell uiautomator dump /sdcard/window.xml; then
  adb exec-out cat /sdcard/window.xml > quran-ui.xml
  if ! grep -q 'Oyat ustida mulohaza' quran-ui.xml; then
    echo 'Qur’on title was not visible in the accessibility hierarchy; inspect screenshot.' >&2
  fi
fi
if ! adb shell pidof "$package"; then
  echo 'Vaqti stopped after opening the Qur’on page.' >&2
  exit 1
fi
if adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | grep -E 'FATAL EXCEPTION|ReactNativeJS:.*Error:'; then
  echo 'Vaqti reported a runtime error after navigation.' >&2
  exit 1
fi
echo 'Release APK remained running after Qur’on tab tap without Metro.'
