#!/usr/bin/env bash
set -euo pipefail

apk='android/app/build/outputs/apk/release/app-release.apk'
package='uz.booleanteam.vaqti3'
adb install -r "$apk"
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

echo 'Release APK opened and remained running without Metro.'
