#!/usr/bin/env bash
set -euo pipefail
report_failure(){
  echo "Android check failed at $1"
  adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | tail -45
  adb shell uiautomator dump /sdcard/fail.xml
  adb exec-out cat /sdcard/fail.xml | python3 -c 'import sys,xml.etree.ElementTree as e;print([(n.get("text"),n.get("content-desc")) for n in e.fromstring(sys.stdin.read()).iter("node") if n.get("text") or n.get("content-desc")][:28])'
}
trap 'report_failure $LINENO' ERR

apk='android/app/build/outputs/apk/release/app-release.apk'
package='vaqti.app'
adb install -r "$apk"
adb shell pm grant "$package" android.permission.ACCESS_COARSE_LOCATION
adb shell pm grant "$package" android.permission.ACCESS_FINE_LOCATION
adb shell pm grant "$package" android.permission.POST_NOTIFICATIONS
adb shell appops set "$package" SCHEDULE_EXACT_ALARM allow
adb logcat -c
adb shell am start -W -n "$package/.MainActivity"
sleep 20

adb exec-out screencap -p > start-screen.png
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
tab=$(python3 - <<'PY'
import re,xml.etree.ElementTree as ET
for node in ET.parse('quran-ui.xml').iter('node'):
    if 'Duolar' in [node.get('text'),node.get('content-desc')]:
        a,b,c,d=map(int,re.findall(r'\d+',node.get('bounds')))
        print((a+c)//2,(b+d)//2)
        break
PY
)
test -n "$tab"
adb shell input tap $tab
sleep 2
adb exec-out screencap -p > duas-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > duas-ui.xml
grep -q 'Saqlanganlar' duas-ui.xml
if ! grep -q 'Nusxalash' duas-ui.xml; then
  adb shell input swipe 50 "$((height-165))" 50 "$((height-540))" 450
  sleep 1
  adb shell uiautomator dump /sdcard/window.xml
  adb exec-out cat /sdcard/window.xml > duas-ui.xml
  grep -q 'Nusxalash' duas-ui.xml
fi
adb shell input tap "$((width * 9 / 12))" "$((height - 85))"
sleep 6
adb exec-out screencap -p > feed-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > feed-ui.xml
grep -q 'Hammasi' feed-ui.xml
grep -q 'Davomini shu yerda' feed-ui.xml
adb shell input tap "$((width * 7 / 12))" "$((height - 85))"
sleep 2

# Open the first sura after scrolling past the reflection card. Its controls
# must be reachable; otherwise a long sura list can appear to be unresponsive.
for distance in 270 125 125 125 125 125 125 125; do
adb shell input swipe 12 "$((height - 150))" 12 "$((height - 150 - distance))" 500
adb exec-out screencap -p > scroll-$distance.png
sleep 1
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > quran-ui.xml
coords=$(python3 - "$height" <<'SURA'
import sys,re,xml.etree.ElementTree as ET
for node in ET.parse('quran-ui.xml').iter('node'):
    if node.attrib.get('text','').startswith('1. '):
        l,t,r,b=map(int,re.findall(r'\d+',node.attrib['bounds']))
        if 100<t<b<int(sys.argv[1])-125:
            print((l+r)//2,(t+b)//2)
            break
SURA
)
if [[ -n "$coords" ]]; then break; fi
done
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
grep -q 'O‘zbekcha o‘qilishi' verse-ui.xml || grep -q 'O‘zbekcha o‘qilishi' sura-ui.xml
if ! grep -q 'Shu oyatni tinglash' verse-ui.xml; then
  adb shell input swipe 155 460 155 245 400
  adb shell uiautomator dump /sdcard/window.xml
  adb exec-out cat /sdcard/window.xml > verse-ui.xml
  grep -q 'Shu oyatni tinglash' verse-ui.xml
fi

# Exercise the immediate tasbeh tap, its lock-screen notification and the
# compass page on the same release build.
adb shell input tap "$((width * 5 / 12))" "$((height - 85))"
sleep 2
adb exec-out screencap -p > tasbeh-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > tasbeh-ui.xml
coords=$(python3 - <<'PY'
import re, xml.etree.ElementTree as ET
for node in ET.parse('tasbeh-ui.xml').getroot().iter('node'):
    if 'Tasbeh sanash' in (node.attrib.get('text', '') + node.attrib.get('content-desc', '')):
        nums = list(map(int, re.findall(r'\d+', node.attrib['bounds'])))
        print((nums[0] + nums[2]) // 2, (nums[1] + nums[3]) // 2)
        break
PY
)
if [[ -z "$coords" ]]; then echo 'Tasbeh counter was not tappable.' >&2; exit 1; fi
adb shell input tap $coords
sleep 1
full=$(python3 - <<'PY'
import re,xml.etree.ElementTree as ET
for node in ET.parse('tasbeh-ui.xml').iter('node'):
    if 'To‘liq ekran' in (node.get('text','') + node.get('content-desc','')):
        l,t,r,b=map(int,re.findall(r'\d+',node.get('bounds')))
        print((l+r)//2,(t+b)//2)
        break
PY
)
[[ -n "$full" ]]
adb shell input tap $full
sleep 2
adb exec-out screencap -p > focus-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > focus-ui.xml
grep -q 'Qaytish' focus-ui.xml
adb shell input keyevent KEYCODE_BACK
sleep 1

coords=''
for attempt in {1..18}; do
  adb shell input swipe "$((width / 2))" "$((height - 150))" "$((width / 2))" "$((height - 430))" 300
  adb shell uiautomator dump /sdcard/window.xml
  adb exec-out cat /sdcard/window.xml > tasbeh-ui.xml
  coords=$(python3 - "$height" <<'PY'
import re, xml.etree.ElementTree as ET
import sys
height = int(sys.argv[1])
for node in ET.parse('tasbeh-ui.xml').getroot().iter('node'):
    if 'Switch' in node.attrib.get('class', ''):
        nums = list(map(int, re.findall(r'\d+', node.attrib['bounds'])))
        x, y = (nums[0] + nums[2]) // 2, (nums[1] + nums[3]) // 2
        if 80 < y < height - 135:
            print(x, y)
            break
PY
  )
  if [[ -n "$coords" ]] && grep -q 'Qulf ekranida tasbeh' tasbeh-ui.xml; then break; fi
done
adb exec-out screencap -p > tasbeh-switch-screen.png
if [[ -z "$coords" ]]; then echo 'Lock-screen tasbeh switch was not reachable.' >&2; exit 1; fi
adb shell input tap $coords
sleep 5
adb exec-out screencap -p > tasbeh-lock-screen.png
adb shell dumpsys notification --noredact > notification-state.txt
if ! grep -E 'tag=vaqti-tasbeh-lock.*channel=tasbeh4.*vis=PUBLIC' notification-state.txt; then
  adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | tail -80
  echo 'Lock-screen notification was not posted.' >&2
  exit 1
fi

grep -q 'android.title=.*Subhanalloh.* 1 / 33' notification-state.txt
adb shell input keyevent KEYCODE_HOME
adb shell cmd statusbar expand-notifications
sleep 2
for step in 1 2; do
  adb shell uiautomator dump /sdcard/window.xml
  adb exec-out cat /sdcard/window.xml > shade.xml
  read -r kind x y < <(python3 - <<'ACTION'
import re,xml.etree.ElementTree as ET
nodes=list(ET.parse('shade.xml').iter('node'))
for kind in ['+1 tasbeh','expand']:
 for node in nodes:
  a=node.attrib
  if kind in (a.get('text','')+' '+a.get('content-desc','')).lower():
   x,y,r,b=map(int,re.findall(r'\d+',a['bounds']))
   print('tap' if kind.startswith('+') else 'expand',(x+r)//2,(y+b)//2)
   quit()
print('missing',0,0)
ACTION
)
  if [[ $kind == missing ]]; then break; fi
  adb shell input tap "$x" "$y"
  sleep 2
  if [[ $kind == tap ]]; then
    adb shell dumpsys notification --noredact > after.txt
    grep -m1 'android.title=.*Subhanalloh' notification-state.txt
    grep -m1 'android.title=.*Subhanalloh.* 2 / 33' after.txt
    break
  fi
done
adb exec-out screencap -p > shade-screen.png
[[ $kind == tap ]]
adb shell cmd statusbar expand-notifications
sleep 1
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > shade.xml
coords=$(python3 - <<'BODY'
import re, xml.etree.ElementTree as ET
for node in ET.parse('shade.xml').iter('node'):
    if 'Subhanalloh' in node.attrib.get('text','') and '2 / 33' in node.attrib.get('text',''):
        l,t,r,b=map(int,re.findall(r'\d+',node.attrib['bounds']))
        print((l+r)//2,(t+b)//2)
        break
BODY
)
if [[ -z "$coords" ]]; then echo 'Tasbeh notification body was not reachable.' >&2; exit 1; fi
adb shell input tap $coords
sleep 2
adb shell dumpsys notification --noredact > after-body.txt
grep -q 'android.title=.*Subhanalloh.* 3 / 33' after-body.txt
if adb shell dumpsys activity activities | grep -E 'mResumed.*vaqti.app|topResumedActivity.*vaqti.app'; then
  echo 'Tapping notification body opened the app.' >&2
  exit 1
fi
adb shell cmd statusbar collapse
adb shell am start -W -n "$package/.MainActivity"
sleep 2
adb shell input tap "$((width * 3 / 12))" "$((height - 85))"
sleep 3
adb exec-out screencap -p > qibla-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > qibla-ui.xml
grep -q 'Qibla kompassi' qibla-ui.xml
if ! adb shell pidof "$package"; then
  echo 'Vaqti stopped after opening the Qur’on page.' >&2
  exit 1
fi
if adb logcat -d -s ReactNativeJS:E AndroidRuntime:E | grep -E 'FATAL EXCEPTION|ReactNativeJS:.*Error:'; then
  echo 'Vaqti reported a runtime error after navigation.' >&2
  exit 1
fi
echo 'Release APK opened Qur’on, counted tasbeh, posted its lock action and opened Qibla without Metro.'

# Exercise the opt-in sequence using actual taps after the notification test.
adb shell input tap "$((width * 5 / 12))" "$((height - 85))"
sleep 2
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > seq-ui.xml
read -r mx my tx ty < <(python3 - <<'SEQ'
import re,xml.etree.ElementTree as ET
nodes=list(ET.parse('seq-ui.xml').iter('node'))
def center(label):
 for a in nodes:
  if any(a.get(k,'').startswith(label) for k in ['text','content-desc']):
   l,t,r,b=map(int,re.findall(r'\d+',a.get('bounds')))
   return (l+r)//2,(t+b)//2
 raise ValueError(label)
print(*center('3 zikr'),*center('Tasbeh sanash'))
SEQ
)
adb shell input tap "$mx" "$my"
sleep 1
adb shell "for i in \$(seq 1 33); do input tap $tx $ty; sleep 0.18; done"
sleep 2
adb exec-out screencap -p > sequence-screen.png
adb shell uiautomator dump /sdcard/window.xml
adb exec-out cat /sdcard/window.xml > seq-after.xml
grep -q 'bir qo‘shish. Alhamdulillah 0 / 33' seq-after.xml
