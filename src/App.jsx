import {wisdom} from './wisdom.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, AppState, Easing, Linking, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { cities, minuteLabel, nextPrayer, qiblaBearing, timeInUzbekistan, uzDate } from './prayer.js';
import { fetchPrayerMonth, PRAYER_SOURCE } from './livePrayer.js';
import { duas } from './duas.js';
import QuranPanel from './QuranPanel.jsx';
import QiblaPanel from './QiblaPanel.jsx';
import TasbehPanel from './TasbehPanel.jsx';
import { signedTurn } from './qiblaUi.js';
import { coordsFor, groups, hydrate, liveTimesFor, names, nearestCity, STORE_KEY, timetableKey, zikrs } from './state.js';
import { askNotificationPermission, refreshReminders, sendOneTimeTestNotification } from './reminders.js';
import { syncLockTasbeh, mergeLockCounts } from './tasbehLock.js';

const tabs = [['home', '⌂', 'Vaqtlar'], ['qibla', '◈', 'Qibla'], ['tasbeh', '◎', 'Tasbeh'], ['quran', '☪', 'Qur’on'], ['duolar', '✦', 'Duolar'], ['settings', '⚙', 'Sozlama']];
const light = { accent:'#105345', bg: '#F6F5EF', paper: '#FFFFFF', text: '#20332D', muted: '#566F66', green: '#105345', pale: '#E9F1EB', line: '#E3E8E1', gold: '#D7B46A' };
const dark = { accent:'#A5E6C9', bg: '#0A1716', paper: '#1B3027', text: '#F3F5EF', muted: '#ADBBB2', green: '#365C4B', pale: '#2A4538', line: '#3A5143', gold: '#E0BF78' };
const formatCountdown = min => { const seconds = Math.max(0, Math.floor(min * 60)); return [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':'); };

function StartupScreen() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 850, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: .7, duration: 650, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [pulse]);
  return <View style={{ flex: 1, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center' }}>
    <StatusBar barStyle="light-content" backgroundColor="#000000" />
    <Animated.Image source={require('../assets/icon.png')} resizeMode="contain" accessibilityLabel="Vaqti logotipi" style={{ width: 290, height: 290, opacity: pulse, transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [.82, 1] }) }] }} />
    <Text style={{ color: '#D7B46A', fontSize: 12, letterSpacing: 2, marginTop: 20 }}>NAMOZ VAQTLARI YUKLANMOQDA</Text>
  </View>;
}

export default function App() {
  const [state, setState] = useState(hydrate()), [ready, setReady] = useState(false);
  const [page, setPage] = useState('home'), [cityOpen, setCityOpen] = useState(false);
  const [clock, setClock] = useState(Date.now()), [heading, setHeading] = useState(null), [headingAccuracy, setHeadingAccuracy] = useState(0), [headingTrue, setHeadingTrue] = useState(false);
  const [goalInput, setGoalInput] = useState('33'), [fridayInput, setFridayInput] = useState('08:30');
  const [offsetInputs, setOffsetInputs] = useState({});
  const [apiStatus, setApiStatus] = useState('loading');
  const [permissionStatus, setPermissionStatus] = useState({ notification: false, alarm: false });
  const [reloadToken, setReloadToken] = useState(0);
  const travelSubscription = useRef(null), swipeStart = useRef(null), contentRef = useRef(null), testPending = useRef(false), setupPending = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const c = state.dark ? dark : light;
  const s = useMemo(() => styles(c), [state.dark]);
  const change = patch => setState(current => hydrate({ ...current, ...patch }));
  const notifyError = message => Alert.alert('Vaqti', message);
  const scrollToTop = () => requestAnimationFrame(() => contentRef.current?.scrollTo({ y: 0, animated: false }));
  const checkPermissions = () => Promise.all([
    Notifications.getPermissionsAsync(),
    Platform.OS === 'android' ? Notifications.getExactAlarmPermissionsAsync() : Promise.resolve({ granted: true })
  ]).then(([notification, alarm]) => setPermissionStatus({ notification: notification.granted, alarm: alarm.granted })).catch(() => {});

  useEffect(() => {
    let active = true;
    const started = Date.now();
    AsyncStorage.getItem(STORE_KEY).then(raw => {
      if (!active) return;
      const saved = hydrate(raw ? JSON.parse(raw) : null);
      setState(saved); setGoalInput(String(saved.goal)); setFridayInput(saved.fridayTime);
      setOffsetInputs(Object.fromEntries(names.map(n => [n, String(saved.offsets[n] || 0)])));
    }).catch(() => { /* Corrupt or unavailable storage falls back to defaults. */ })
      .finally(() => setTimeout(() => { if (active) setReady(true); }, Math.max(0, 1800 - (Date.now() - started))));
    return () => { active = false; };
  }, []);
  const scheduleKey = JSON.stringify([state.city, state.coords, state.asr, state.offsets, state.pre, state.friday, state.fridayTime, state.sounds, state.enabled, state.timetable,state.wisdomEnabled]);
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORE_KEY, JSON.stringify(state))
      .then(() => { if (Platform.OS === 'android') return syncLockTasbeh(state); })
      .catch(() => notifyError('Sozlamalarni saqlab bo‘lmadi.'));
  }, [state, ready]);
  useEffect(() => { if (ready) {checkPermissions(); mergeLockCounts(setState).catch(()=>{});} }, [ready]);
  useEffect(() => {
    if (!ready) return;
    refreshReminders(state).catch(() => notifyError('Eslatmalarni rejalashtirib bo‘lmadi.'));
  }, [scheduleKey, ready]);
  useEffect(()=>{
    if(ready && !state.permissionSetupAsked) setupPermissions();
  },[ready]);
  const calendarDate = uzDate(new Date(clock));
  const calendarMonth = calendarDate.toISOString().slice(0, 7);
  const sourceKey = timetableKey(state);
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const base = new Date(`${calendarMonth}-01T00:00:00Z`);
    const next = new Date(base); next.setUTCMonth(next.getUTCMonth() + 1);
    setApiStatus('loading');
    Promise.allSettled([fetchPrayerMonth(state, base), fetchPrayerMonth(state, next)]).then(results => {
      if (!active) return;
      const successful = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      const days = Object.assign({}, ...successful.map(result => result.days));
      const sources = Object.assign({}, ...successful.map(result => Object.fromEntries(Object.keys(result.days).map(day => [day, result.source]))));
      if (!Object.keys(days).length) throw new Error('Jadval olinmadi');
      setState(old => hydrate({ ...old, timetable: { key: sourceKey, days: { ...(old.timetable?.key === sourceKey ? old.timetable.days : {}), ...days }, sources: { ...(old.timetable?.key === sourceKey ? old.timetable.sources : {}), ...sources } } }));
      setApiStatus(results.every(result => result.status === 'fulfilled') ? 'ready' : 'offline');
    }).catch(() => { if (active) setApiStatus('offline'); });
    return () => { active = false; };
  }, [ready, calendarMonth, sourceKey, reloadToken]);
  useEffect(() => {
    const interval = setInterval(() => setClock(Date.now()), page === 'home' ? 1000 : 60000);
    const listener = AppState.addEventListener('change', next => {
      if (next === 'active') {
        setClock(Date.now());
        checkPermissions();
        if (ready) {
          refreshReminders(stateRef.current).catch(() => {});
          mergeLockCounts(setState).catch(()=>{});
        }
      }
    });
    return () => { clearInterval(interval); listener.remove(); };
  }, [ready, page]);
  useEffect(() => {
    let cancelled = false;
    if (travelSubscription.current) { travelSubscription.current.remove(); travelSubscription.current = null; }
    if (ready && state.travel) {
      Location.getForegroundPermissionsAsync().then(permission => {
        if (!permission.granted) { notifyError('Safar rejimi uchun joylashuv ruxsati kerak.'); change({ travel: false }); return null; }
        return Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 5000, timeInterval: 300000 }, pos => {
          const { latitude, longitude } = pos.coords;
          setState(old => {
            if (old.coords && Math.hypot((old.coords[0] - latitude) * 111, (old.coords[1] - longitude) * 83) < 5) return old;
            return hydrate({ ...old, city: nearestCity(latitude, longitude), coords: [latitude, longitude] });
          });
        });
      }).then(sub => { if (sub) { if (cancelled) sub.remove(); else travelSubscription.current = sub; } }).catch(() => notifyError('Joylashuvni kuzatib bo‘lmadi.'));
    }
    return () => { cancelled = true; travelSubscription.current?.remove(); travelSubscription.current = null; };
  }, [ready, state.travel]);
  useEffect(() => {
    let sub, cancelled = false;
    if (page === 'qibla') Location.watchHeadingAsync(result => {
      const value = result.trueHeading >= 0 ? result.trueHeading : result.magHeading;
      if (Number.isFinite(value)) setHeading(previous => previous === null ? value : (previous + signedTurn(value, previous) * .35 + 360) % 360);
      setHeadingAccuracy(Number(result.accuracy) || 0);
      setHeadingTrue(result.trueHeading >= 0);
    }).then(value => { if (cancelled) value.remove(); else sub = value; }).catch(() => setHeading(null));
    return () => { cancelled = true; sub?.remove(); };
  }, [page]);

  const date = uzDate(new Date(clock)), t = liveTimesFor(state, date), tomorrow = new Date(date);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const nextDayTimes = liveTimesFor(state, tomorrow);
  const nowMinute=timeInUzbekistan(new Date(clock));
  const upcoming = t && (nowMinute<t.Xufton || nextDayTimes) ? nextPrayer(t,nextDayTimes,nowMinute) : null;
  const coords = coordsFor(state), bearing = qiblaBearing(...coords);
  const counted = Number(state.counts[state.zikr] || 0);
  const monthNames = 'yanvar fevral mart aprel may iyun iyul avgust sentabr oktabr noyabr dekabr'.split(' ');
  const dateText = calendarDate.getUTCDate() + '-' + monthNames[calendarDate.getUTCMonth()] + ', ' + calendarDate.getUTCFullYear();
  let hijri = '';
  try { const fmt = new Intl.DateTimeFormat('uz-UZ-u-ca-islamic', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'long' }); if(fmt.resolvedOptions().calendar.startsWith('islamic') && fmt.resolvedOptions().locale.startsWith('uz')) hijri=fmt.format(new Date(clock)); } catch {}
  const telegram = () => <Pressable accessibilityRole="link" onPress={() => Linking.openURL('https://t.me/booleanteam')} style={s.telegram}><Text style={s.telegramText}>↗  Telegram: @booleanteam</Text></Pressable>;
  const eyebrow = value => <Text style={s.eyebrow}>{value}</Text>;
  const title = (label, headingText, caption) => <View style={s.pageTitle}>{eyebrow(label)}<Text style={s.h1}>{headingText}</Text><Text style={s.muted}>{caption}</Text></View>;
  const button = (label, fn, secondary = false) => <Pressable accessibilityRole="button" onPress={fn} style={[s.button, secondary && s.buttonSecondary]}><Text style={[s.buttonText, secondary && s.buttonTextSecondary]}>{label}</Text></Pressable>;
  const chip = (label, selected, fn) => <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected }} onPress={fn} style={[s.chip, selected && s.chipActive]}><Text style={[s.chipText, selected && s.chipTextActive]}>{label}</Text></Pressable>;
  const setting = (label, control, detail) => <View style={s.setting}><View style={{ flex: 1 }}><Text style={s.settingLabel}>{label}</Text>{detail && <Text style={s.small}>{detail}</Text>}</View>{control}</View>;
  const select = (options, selected, fn) => <View style={s.wrap}>{options.map(([value, label]) => chip(label, String(selected) === String(value), () => fn(value)))}</View>;
  const selectCity = city => { change({ city, coords: null }); setCityOpen(false); };
  const locate = async () => {
    try {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) return Linking.openSettings();
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      change({ city: nearestCity(latitude, longitude), coords: [latitude, longitude] });
      setCityOpen(false);
    } catch { notifyError('Joylashuvni aniqlab bo‘lmadi.'); }
  };
  const requestNotifications = async () => {
    const asked = state.notificationAsked;
    if (asked && !permissionStatus.notification) { await Linking.openSettings(); return; }
    if (!asked) change({ notificationAsked: true });
    const granted = await askNotificationPermission(state, asked);
    checkPermissions();
    notifyError(granted ? 'Bildirishnomalar yoqildi.' : 'Bildirishnomani telefon sozlamalaridan yoqing.');
  };
  const testNotification = async () => {
    if (state.notificationTested || testPending.current) return;
    testPending.current = true;
    try {
      const asked = state.notificationAsked;
      if (!asked) change({ notificationAsked: true });
      if (!(await askNotificationPermission(state, asked))) {
        notifyError('Sinov xabari uchun bildirishnomaga ruxsat bering.');
        return;
      }
      await sendOneTimeTestNotification();
      change({ notificationTested: true });
      notifyError('Bir martalik sinov xabari 5 soniyadan keyin keladi.');
    } catch { notifyError('Sinov xabarini yuborib bo‘lmadi.'); }
    finally { testPending.current = false; }
  };
  const incrementTasbeh = () => {
    setState(old => hydrate({ ...old, counts: { ...old.counts, [old.zikr]: (Number(old.counts[old.zikr]) || 0) + 1 } }));
    if (state.pulseEvery && (counted+1)%state.pulseEvery===0) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>{});
    else Haptics.selectionAsync().catch(()=>{});
  };
  const toggleLockTasbeh = async enabled => {
    if (!enabled) { change({ lockTasbehEnabled: false }); return; }
    try {
      const asked = state.notificationAsked;
      if (!asked) change({ notificationAsked: true });
      if (await askNotificationPermission(state, asked)) change({ lockTasbehEnabled: true });
      else notifyError('Qulf ekranidagi tasbeh uchun bildirishnomaga ruxsat bering.');
    } catch { notifyError('Qulf ekranidagi tugmani yoqib bo‘lmadi.'); }
  };
  const setupPermissions = async () => {
    if (state.permissionSetupAsked || setupPending.current) return;
    setupPending.current = true;
    const requested=hydrate({...state,permissionSetupAsked:true,notificationAsked:true,locationAsked:true,exactAlarmAsked:true});
    setState(requested);
    try {
      await AsyncStorage.setItem(STORE_KEY,JSON.stringify(requested));
      const loc=await (state.locationAsked ? Location.getForegroundPermissionsAsync() : Location.requestForegroundPermissionsAsync()).catch(()=>null);
      if(loc?.granted && !state.locationAsked){
        const initialCity=state.city;
        Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced}).then(({coords})=>{
          if(stateRef.current.city!==initialCity || stateRef.current.coords)return;
          change({city:nearestCity(coords.latitude,coords.longitude),coords:[coords.latitude,coords.longitude]});
        }).catch(()=>{});
      }
      await askNotificationPermission(stateRef.current,!!state.notificationAsked).catch(()=>false);
      if(Platform.OS==='android'&&!state.exactAlarmAsked){
        const alarm=await Notifications.getExactAlarmPermissionsAsync();
        if(!alarm.granted) {
          Alert.alert('Namozni vaqtida eslatish','Android sozlamalarida Vaqti uchun aniq signalni yoqing. Fon faoliyati cheklangan bo‘lsa, batareya sozlamalarini ham tekshiring.',[
          {text:'Keyin',style:'cancel'},
          {text:'Aniq signalni sozlash',onPress:()=>Notifications.requestExactAlarmPermissionsAsync().then(checkPermissions).catch(()=>Linking.openSettings())}]);
        }
      }
    } catch { notifyError('Ruxsatlarni Sozlamalar bo‘limida tekshiring.'); }
    finally { setupPending.current=false; checkPermissions(); }
  };

  const quote=wisdom(calendarDate);
  const home = () => <>
    <View style={s.intro}>{eyebrow('ASSALOMU ALAYKUM')}<Text style={s.h1}>Namoz vaqtlari</Text><Text style={s.muted}>{dateText}{hijri ? ' · '+hijri : ''}</Text></View>
    <View style={s.hero}>{eyebrow('KEYINGI NAMOZ')}<Text style={s.heroTitle}>{upcoming ? upcoming.name : 'Jadval yuklanmoqda'} <Text style={{ color: c.gold }}>{upcoming ? `· ${minuteLabel(upcoming.time)}` : ''}</Text></Text><Text style={s.countdown}>{upcoming ? formatCountdown(upcoming.remaining) : '--:--:--'}</Text><Text style={s.heroFoot}>{state.travel ? 'Safar rejimi' : 'Mahalliy vaqt'} · {state.city}</Text></View>
    <Text style={s.small}>{state.timetable?.sources?.[calendarDate.toISOString().slice(0, 10)] || 'Jadval manbasi olinmoqda'} · {t ? (apiStatus === 'offline' ? 'saqlangan jadval' : 'yangilangan jadval') : 'Internetga ulaning, jadval hali olinmadi'}</Text>
    {!t && button('Jadvalni yangilash', () => setReloadToken(value => value + 1), true)}
    <Pressable onPress={()=>Linking.openURL(quote.url)} style={{backgroundColor:'#123F36',padding:22,borderRadius:24,overflow:'hidden',gap:12}}>
      <Text style={{position:'absolute',right:-18,top:-62,fontSize:176,color:'#225449'}}>✧</Text>
      <Text style={{color:'#EAC582',letterSpacing:2,fontWeight:'800',fontSize:11}}>✦  KUN HIKMATI</Text>
      <Text style={{fontFamily:'serif',fontSize:21,lineHeight:31,color:'#FFFBEE'}}>{quote.body}</Text>
      <Text style={{color:'#C4DFD2',fontSize:12}}>{quote.source}  ↗</Text>
    </Pressable>
    <View style={s.quickRow}><Pressable onPressIn={() => setPage('qibla')} android_ripple={{ color: c.pale }} style={s.quick}>{eyebrow('◈  YO‘NALISH')}<Text style={s.quickTitle}>Qibla</Text><Text style={s.small}>{Math.round(bearing)}° · Kompas</Text></Pressable><Pressable onPressIn={() => setPage('tasbeh')} android_ripple={{ color: c.pale }} style={s.quick}>{eyebrow('◎  KUNLIK ZIKR')}<Text style={s.quickTitle}>Tasbeh</Text><Text style={s.small}>{counted} / {state.goal}</Text></Pressable></View>
    <View style={s.sectionHead}><Text style={s.h2}>Bugungi vaqtlar</Text><Text style={s.small}>{state.city}</Text></View>
    <View style={s.card}>{names.map((n, i) => <View key={n} style={[s.prayerRow, i && s.separator, upcoming?.name === n && s.activeRow]}><Text style={s.prayerIcon}>{['☾', '☀', '◌', '◉', '◐', '✦'][i]}</Text><View style={{ flex: 1 }}><Text style={s.prayerName}>{n}</Text><Text style={s.small}>{n === 'Quyosh' ? 'Quyosh chiqishi' : !state.enabled[n] ? 'Eslatma o‘chiq' : ({ signal: 'Signal', soft: 'Yumshoq signal', off: 'Ovozsiz' }[state.sounds[n]] || 'Signal') + (state.pre ? ` · −${state.pre} daq` : '')}</Text></View><Text style={s.prayerTime}>{t ? minuteLabel(t[n]) : '--:--'}</Text>{n !== 'Quyosh' && <Pressable accessibilityLabel={`${n} eslatmasi`} accessibilityRole="switch" accessibilityState={{ checked: state.enabled[n] }} onPress={() => change({ enabled: { ...state.enabled, [n]: !state.enabled[n] } })} style={s.bell}><Text style={{ color: state.enabled[n] ? c.accent : c.muted, fontSize: 20 }}>{state.enabled[n] ? '♩' : '×'}</Text></Pressable>}</View>)}</View>
    <View style={s.notice}><Text style={s.noticeTitle}>✦  Juma eslatmasi: {state.fridayTime}</Text><Text style={s.small}>{state.friday ? 'Kahf surasini o‘qishni eslatadi' : 'Sozlamalarda yoqishingiz mumkin'}</Text></View>{telegram()}
  </>;
  const qibla = () => <>{title('YO‘NALISH', 'Qibla kompassi', 'Telefonni qiblaga burish uchun strelkaga qarang.')}<QiblaPanel bearing={bearing} heading={heading} accuracy={headingAccuracy} trueHeading={headingTrue} isGps={!!state.coords} city={state.city} onLocate={locate} c={c} s={s} />{telegram()}</>;
  const tasbeh = () => <><TasbehPanel sound={state.beadSound!==false} setSound={beadSound=>change({beadSound})} s={s} c={c} count={counted} goal={state.goal} zikr={state.zikr} zikrs={zikrs} goalInput={goalInput} setGoalInput={setGoalInput} onCount={incrementTasbeh} upcoming={upcoming} pulse={state.pulseEvery} setPulse={pulseEvery=>change({pulseEvery})}
      mark={state.checkpoints?.[state.zikr]||0} onMark={()=>change({checkpoints:{...state.checkpoints,[state.zikr]:counted}})}
      onUndo={()=>setState(old=>({...old,counts:{...old.counts,[old.zikr]:Math.max(0,(old.counts[old.zikr]||0)-1)},checkpoints:{...old.checkpoints,[old.zikr]:Math.min(old.checkpoints?.[old.zikr]||0,Math.max(0,(old.counts[old.zikr]||0)-1))}}))} onChoose={zikr => change({ zikr })} onSaveGoal={() => { const goal = Math.max(1, Math.min(99999, Math.floor(Number(goalInput)) || 33)); change({ goal }); setGoalInput(String(goal)); }} onReset={() => Alert.alert('Tasbeh', `${state.zikr} sanog‘ini nolga tushirasizmi?`, [{ text: 'Bekor qilish' }, { text: 'Nolga tushirish', onPress: () => change({ counts: { ...state.counts, [state.zikr]: 0 }, checkpoints:{...state.checkpoints,[state.zikr]:0} }) }])} lockEnabled={!!state.lockTasbehEnabled} onToggleLock={toggleLockTasbeh} button={button} />{telegram()}</>;
  const duolar = () => <>{title('KUNLIK MUTOLAA', 'Duolar va suralar', 'Arabcha matn, o‘qilishi va qisqa ma’nosi.')}<View style={s.wrap}>{groups.map(g => chip(g, g === state.duoGroup, () => change({ duoGroup: g })))}</View>{state.duoGroup === 'Suralar' ? <QuranPanel s={s} c={c} button={button} onNavigate={scrollToTop} /> : duas.filter(d => d.group === state.duoGroup).map(d => <View key={d.title} style={s.card}>{eyebrow(d.group)}<Text style={s.h2}>{d.title}</Text><Text style={s.arabic}>{d.arabic}</Text><Text style={s.trans}>{d.trans}</Text><Text style={s.body}>{d.meaning}</Text></View>)}{state.duoGroup !== 'Suralar' && <Text style={s.small}>Transkripsiya talaffuzni to‘liq ifodalay olmaydi. Arabcha o‘qishni ishonchli tilovat bilan tekshiring.</Text>}{telegram()}</>;
  const quran = () => <>{title('QUR’ON', 'Suralar va tilovat', 'Oyatlar, o‘zbekcha ma’no va qori ovozi.')}<QuranPanel s={s} c={c} button={button} onNavigate={scrollToTop} /></>;
  const settings = () => <>{title('MOSLASHTIRISH', 'Sozlamalar', 'Tanlovlar shu qurilmada saqlanadi.')}
    <View style={s.card}><Text style={s.h2}>Vaqt va shahar</Text>{setting('Shahar', button(`${state.city}  ↗`, () => setCityOpen(true), true))}{setting('Safar rejimi', <Switch value={state.travel} onValueChange={travel => change({ travel })} trackColor={{ true: c.green }} />, 'Ilova ochiq paytda joylashuvni kuzatadi')}<Text style={s.settingLabel}>Asr hisoblash</Text>{select([[2, 'Hanafiy (2)'], [1, 'Standart (1)']], state.asr, asr => change({ asr }))}<Text style={s.small}>Joriy yil uchun {PRAYER_SOURCE} ishlatiladi. Rasmiy jadval hali chiqmagan sana yoki shahar uchun boshqa manba alohida ko‘rsatiladi.</Text></View>
    <View style={s.card}><Text style={s.h2}>Vaqt tuzatishlari</Text><Text style={s.small}>Har bir vaqtni −30 dan +30 daqiqagacha sozlang.</Text>{names.map(n => setting(n, <TextInput key={n} accessibilityLabel={`${n} vaqt tuzatishi`} keyboardType="numbers-and-punctuation" value={offsetInputs[n] ?? String(state.offsets[n] || 0)} onChangeText={value => setOffsetInputs(old => ({ ...old, [n]: value }))} onEndEditing={() => { const value = Math.max(-30, Math.min(30, Number(offsetInputs[n]) || 0)); setOffsetInputs(old => ({ ...old, [n]: String(value) })); change({ offsets: { ...state.offsets, [n]: value } }); }} style={[s.input, { width: 75, textAlign: 'center' }]} />))}</View>
    <View style={s.card}><Text style={s.h2}>Telefon ruxsatlari</Text><Text style={s.small}>Joylashuv shahar va qibla uchun, bildirishnomalar azon va tasbeh uchun kerak. Aniq signal namoz vaqtida eslatadi.</Text>{button('Ilova ruxsatlarini ochish',()=>Linking.openSettings(),true)}</View>
    <View style={s.card}><Text style={s.h2}>Namoz eslatmalari</Text><Text style={s.small}>Bildirishnoma: {permissionStatus.notification ? 'yoqilgan' : 'o‘chiq'} · Aniq alarm: {permissionStatus.alarm ? 'yoqilgan' : 'sozlash kerak'}</Text>{!state.permissionSetupAsked && button('Ruxsatlarni bir marta sozlash', setupPermissions)}{button('Bildirishnomaga ruxsat berish', () => requestNotifications().catch(() => notifyError('Ruxsatni tekshirib bo‘lmadi.')))}{!state.notificationTested ? button('Bir martalik sinov xabari', testNotification, true) : <Text style={s.small}>Sinov xabari bir marta yuborildi.</Text>}{Platform.OS === 'android' && button('Aniq alarm sozlamalari', () => Notifications.requestExactAlarmPermissionsAsync().then(checkPermissions).catch(() => Linking.openSettings()), true)}{Platform.OS === 'android' && button('Fon cheklovlarini ko‘rish', () => IntentLauncher.startActivityAsync('android.settings.IGNORE_BATTERY_OPTIMIZATION_SETTINGS').catch(() => Linking.openSettings()), true)}<Text style={s.small}>Fon cheklovini Android sozlamalarida o‘zingiz belgilaysiz; ilova uni avtomatik bera olmaydi.</Text><Text style={s.settingLabel}>Oldindan ogohlantirish</Text>{select([[0, 'O‘chiq'], [15, '15 daqiqa'], [30, '30 daqiqa']], state.pre, pre => change({ pre }))}<Text style={s.small}>Tizim aniq alarm ruxsatisiz ayrim eslatmalarni kechiktirishi mumkin.</Text></View>
    <View style={s.card}>{setting('Kun hikmati', <Switch value={state.wisdomEnabled} onValueChange={wisdomEnabled=>change({wisdomEnabled})}/>, 'Har kuni 09:00 · Toshkent vaqti')}</View>
    <View style={s.card}><Text style={s.h2}>Har bir namoz</Text>{names.filter(n => n !== 'Quyosh').map(n => <View key={n} style={s.soundRow}>{setting(n, <Switch value={state.enabled[n]} onValueChange={value => change({ enabled: { ...state.enabled, [n]: value } })} trackColor={{ true: c.green }} />)}{select([['azon','Azon'], ['signal', 'Signal'], ['soft', 'Yumshoq'], ['off', 'Ovozsiz']], state.sounds[n], sound => change({ sounds: { ...state.sounds, [n]: sound } }))}</View>)}</View>
    <View style={s.card}><Text style={s.h2}>Qo‘shimcha</Text>{setting('Juma eslatmasi', <Switch value={state.friday} onValueChange={friday => change({ friday })} trackColor={{ true: c.green }} />)}{setting('Juma vaqti (SS:DD)', <TextInput accessibilityLabel="Juma vaqti" value={fridayInput} onChangeText={setFridayInput} onEndEditing={() => { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(fridayInput)) change({ fridayTime: fridayInput }); else { setFridayInput(state.fridayTime); notifyError('Vaqtni 08:30 shaklida kiriting.'); } }} style={[s.input, { width: 90 }]} />)}{setting('Qorong‘u mavzu', <Switch value={state.dark} onValueChange={value => change({ dark: value })} trackColor={{ true: c.green }} />)}</View>{telegram()}
  </>;

  if (!ready) return <StartupScreen />;
  return <SafeAreaView edges={['top', 'bottom']} style={s.root}><StatusBar barStyle={state.dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />{page!=='tasbeh' && <View style={s.header}><View><Text style={s.brand}>◈  VAQTI</Text><Text style={s.headerSub}>Namoz vaqtlari</Text></View><Pressable accessibilityRole="button" onPress={() => setCityOpen(true)} style={s.cityPill}><Text style={s.cityText}>⌖  {state.city}  ▾</Text></Pressable></View>}<ScrollView ref={contentRef} key={page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" onTouchStart={event => { const touch = event.nativeEvent.touches?.[0]; if (touch) swipeStart.current = { x: touch.pageX, y: touch.pageY }; }} onTouchEnd={event => { const touch = event.nativeEvent.changedTouches?.[0], start = swipeStart.current; swipeStart.current = null; if (!touch || !start) return; const dx = touch.pageX - start.x, dy = touch.pageY - start.y; if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.5) return; const index = tabs.findIndex(tab => tab[0] === page); setPage(tabs[Math.max(0, Math.min(tabs.length - 1, index + (dx < 0 ? 1 : -1)))][0]); }}>{{ home, qibla, tasbeh, quran, duolar, settings }[page]()}</ScrollView><View style={s.nav}>{tabs.map(([key, icon, label]) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: page === key }} onPressIn={() => setPage(key)} android_ripple={{ color: c.pale }} style={s.navItem}><Text style={[s.navIcon, page === key && { color: c.gold }]}>{icon}</Text><Text numberOfLines={1} style={[s.navLabel, page === key && { color: c.accent, fontWeight: '700' }]}>{label}</Text></Pressable>)}</View><Modal visible={cityOpen} transparent animationType="slide" onRequestClose={() => setCityOpen(false)}><View style={s.modalBackdrop}><View style={s.modal}><View style={s.setting}><Text style={s.h2}>Shaharni tanlang</Text><Pressable onPress={() => setCityOpen(false)}><Text style={s.h2}>×</Text></Pressable></View>{button('⌖  GPS orqali aniqlash', locate)}<ScrollView style={{ maxHeight: 450 }}>{Object.keys(cities).map(city => <Pressable key={city} onPress={() => selectCity(city)} style={[s.cityRow, city === state.city && s.activeRow]}><Text style={s.settingLabel}>{city}</Text>{city === state.city && <Text style={s.settingLabel}>✓</Text>}</Pressable>)}</ScrollView></View></View></Modal></SafeAreaView>;
}

function styles(c) { return StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg }, header: { paddingHorizontal: 22, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: c.line }, brand: { color: c.accent, fontSize: 20, fontWeight: '900', letterSpacing: 2 }, headerSub: { color: c.muted, fontSize: 11, marginTop: 2 }, cityPill: { backgroundColor: c.pale, padding: 11, borderRadius: 25 }, cityText: { color: c.text, fontWeight: '700', fontSize: 12 }, content: { padding: 20, paddingBottom: 36, gap: 17 }, intro: { paddingVertical: 12, gap: 7 }, eyebrow: { color: c.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginBottom: 6 }, h1: { color: c.text, fontSize: 30, fontWeight: '800', letterSpacing: -.7 }, h2: { color: c.text, fontSize: 20, fontWeight: '700', marginBottom: 10 }, muted: { color: c.muted, fontSize: 13, lineHeight: 20 }, small: { color: c.muted, fontSize: 12, lineHeight: 18 }, body: { color: c.text, fontSize: 14, lineHeight: 23, marginVertical: 10 }, pageTitle: { paddingTop: 9, gap: 5 }, hero: { backgroundColor: c.green, borderRadius: 24, padding: 25, minHeight: 190 }, heroTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 5 }, countdown: { color: '#FFFFFF', fontSize: 44, fontWeight: '300', letterSpacing: 3, marginVertical: 13, fontVariant: ['tabular-nums'] }, heroFoot: { color: '#D3E2D9', fontSize: 12 }, quickRow: { flexDirection: 'row', gap: 12 }, quick: { flex: 1, backgroundColor: c.paper, borderRadius: 23, padding: 19, minHeight: 115, borderWidth: 1, borderColor: c.line }, quickTitle: { color: c.text, fontSize: 20, fontWeight: '700', marginBottom: 5 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }, card: { backgroundColor: c.paper, borderRadius: 20, padding: 19, borderWidth: 1, borderColor: c.line, gap: 7 }, prayerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 64, paddingHorizontal: 7 }, separator: { borderTopWidth: 1, borderColor: c.line }, activeRow: { backgroundColor: c.pale, borderRadius: 12 }, prayerIcon: { color: c.accent, fontSize: 23, width: 32, textAlign: 'center' }, prayerName: { color: c.text, fontSize: 16, fontWeight: '700' }, prayerTime: { color: c.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }, bell: { padding: 8 }, notice: { backgroundColor: c.pale, borderRadius: 23, padding: 18, gap: 5 }, noticeTitle: { color: c.text, fontWeight: '700' }, telegram: { alignSelf: 'center', padding: 15 }, telegramText: { color: c.accent, fontWeight: '700', fontSize: 13 }, compass: { width: 230, height: 230, borderRadius: 115, borderWidth: 7, borderColor: c.pale, alignItems: 'center', justifyContent: 'center', marginTop: 15, backgroundColor: c.bg }, north: { position: 'absolute', top: 12, color: c.muted, fontWeight: '800' }, needle: { alignItems: 'center', justifyContent: 'flex-start', height: 150, width: 5 }, arrow: { color: c.gold, fontSize: 57, lineHeight: 60, marginTop: -15 }, dot: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: c.green }, largeNumber: { color: c.text, fontSize: 39, fontWeight: '800', marginTop: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginVertical: 6 }, chip: { borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: c.pale }, chipActive: { backgroundColor: c.green }, chipText: { color: c.text, fontSize: 12, fontWeight: '600' }, chipTextActive: { color: '#FFFFFF' }, tap: { alignSelf: 'center', width: 225, height: 225, borderRadius: 113, backgroundColor: c.green, borderWidth: 9, borderColor: c.pale, alignItems: 'center', justifyContent: 'center', marginVertical: 20 }, tapCount: { color: '#FFFFFF', fontSize: 65, fontWeight: '700' }, tapLabel: { color: c.gold, letterSpacing: 2, fontSize: 11, fontWeight: '700' }, track: { height: 9, borderRadius: 5, backgroundColor: c.pale, overflow: 'hidden', marginBottom: 8 }, fill: { height: 9, backgroundColor: c.gold }, arabic: { color: c.text, fontSize: 27, lineHeight: 52, textAlign: 'right', writingDirection: 'rtl', marginVertical: 14 }, trans: { color: c.accent, fontSize: 14, lineHeight: 24, fontWeight: '600' }, setting: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 }, settingLabel: { color: c.text, fontSize: 14, fontWeight: '600' }, input: { borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, borderRadius: 9, color: c.text, paddingHorizontal: 10, height: 42, fontSize: 14 }, button: { borderRadius: 12, backgroundColor: c.green, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', marginVertical: 4 }, buttonSecondary: { backgroundColor: c.pale }, buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 }, buttonTextSecondary: { color: c.text }, soundRow: { borderTopWidth: 1, borderColor: c.line, paddingVertical: 5 }, nav: { flexDirection: 'row', backgroundColor: c.paper, borderTopWidth: 1, borderColor: c.line, paddingVertical: 7, paddingBottom: Platform.OS === 'ios' ? 11 : 8 }, navItem: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 3 }, navIcon: { color: c.muted, fontSize: 23 }, navLabel: { color: c.muted, fontSize: 10 }, modalBackdrop: { flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }, modal: { backgroundColor: c.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22 }, cityRow: { paddingVertical: 14, paddingHorizontal: 11, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: c.line }
}); }
