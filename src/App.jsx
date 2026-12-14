import TasbehPanel from './screens/TasbehPanel';
import Onboarding,{locales} from './onboarding/Language';
import {Ionicons} from '@expo/vector-icons';
import {loadCalendar,officialTimes,regions} from './services/prayerCalendar';
import {content,heartbeat} from './services/publicContent';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, AppState, Easing, Linking, Modal, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import * as IntentLauncher from 'expo-intent-launcher';
import { cities, minuteLabel, nextPrayer, qiblaBearing, timeInUzbekistan, uzDate } from './prayer.js';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import ShortsLoopScreen from './screens/ShortsLoopScreen';
import QuranAndDuasScreen from './screens/QuranAndDuasScreen';
import { coordsFor, defaults, hydrate, names, nearestCity, timesFor, zikrs } from './state.js';
import { askNotificationPermission, refreshReminders } from './reminders.js';

const STORE = 'vaqti-state';
const tabs = [['home', '⌂', 'Vaqtlar'], ['qibla', '◈', 'Qibla'], ['tasbeh', '◎', 'Tasbeh'], ['quran', '☪', 'Qur’on'], ['feed', '▷', 'Lenta'], ['settings', '⚙', 'Sozlama']];
const light = { accent:'#214F3D', bg: '#F8F7F3', paper: '#FFFFFF', text: '#20332D', muted: '#73817A', green: '#264D40', pale: '#E9F1EB', line: '#E3E8E1', gold: '#D7B46A' };
const dark = { accent:'#ADE4CF', bg: '#101D18', paper: '#1B3027', text: '#F3F5EF', muted: '#ADBBB2', green: '#365C4B', pale: '#2A4538', line: '#3A5143', gold: '#E0BF78' };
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
  return <SafeAreaProvider><Vaqti /></SafeAreaProvider>;
}
function Vaqti() {
  const [state, setState] = useState(hydrate()), [ready, setReady] = useState(false);
  const [language,setLanguage]=useState(null);
  const [setup,setSetup]=useState(false);
  const [,updateCalendar]=useState(0);
  const [remote,setRemote]=useState(null);
  const [page, setPage] = useState('home'), [cityOpen, setCityOpen] = useState(false);
  const [clock, setClock] = useState(Date.now()), [heading, setHeading] = useState(null);
  const [goalInput, setGoalInput] = useState('33'), [fridayInput, setFridayInput] = useState('08:30');
  const [offsetInputs, setOffsetInputs] = useState({});
  const first = useRef(true), travelSubscription = useRef(null);
  const c = state.dark ? dark : light;
  const s = useMemo(() => styles(c), [state.dark]);
  const change = patch => setState(current => hydrate({ ...current, ...patch }));
  const notifyError = message => Alert.alert('Vaqti', message);

  useEffect(() => {
    let active = true;
    const started = Date.now();
    Promise.all([AsyncStorage.getItem(STORE),AsyncStorage.getItem('vaqti.language.1')]).then(([raw,lang]) => {
      setLanguage(lang && Object.hasOwn(locales,lang) ? lang : null);
      if (!active) return;
      const saved = hydrate(raw ? JSON.parse(raw) : null);
      setState(saved); setGoalInput(String(saved.goal)); setFridayInput(saved.fridayTime);
      setOffsetInputs(Object.fromEntries(names.map(n => [n, String(saved.offsets[n] || 0)])));
    }).catch(() => { /* Corrupt or unavailable storage falls back to defaults. */ })
      .finally(() => setTimeout(() => { if (active) setReady(true); }, Math.max(0, 1800 - (Date.now() - started))));
    return () => { active = false; };
  }, []);
  const scheduleKey = JSON.stringify([state.city, state.coords, state.asr, state.offsets, state.pre, state.friday, state.fridayTime, state.sounds, state.enabled, remote?.friday_text]);
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORE, JSON.stringify(state)).catch(() => notifyError('Sozlamalarni saqlab bo‘lmadi.'));
  }, [state, ready]);
  useEffect(() => {
    if (!ready || !language) return;
    if (first.current) first.current = false;
    let live=true;
    loadCalendar(state.city,uzDate()).then(()=>{
      if(live){updateCalendar(v=>v+1);return refreshReminders({...state, fridayText:remote?.friday_text});}
    }).catch(()=>notifyError('Eslatmalarni rejalashtirib bo‘lmadi.'));
    return ()=>{live=false};
  }, [scheduleKey, ready, language]);
  useEffect(()=>{
    if(!language)return;
    let alive=true;
    content().then(v=>{if(alive)setRemote(v.settings)}).catch(()=>{});
    const ping=()=>{if(AppState.currentState==='active')heartbeat().catch(()=>{})};
    ping();
    const timer=setInterval(ping,60000);
    const subscription=AppState.addEventListener('change',ping);
    return ()=>{alive=false;clearInterval(timer);subscription.remove()};
  },[language]);
  useEffect(() => {
    const interval = setInterval(() => setClock(Date.now()), 1000);
    const listener = AppState.addEventListener('change', next => {
      if (next === 'active') { setClock(Date.now()); if (ready && language) loadCalendar(state.city,uzDate()).then(()=>{updateCalendar(v=>v+1);return refreshReminders({...state, fridayText:remote?.friday_text});}).catch(()=>{}); }
    });
    return () => { clearInterval(interval); listener.remove(); };
  }, [state, ready, language]);
  useEffect(() => {
    let cancelled = false;
    if (travelSubscription.current) { travelSubscription.current.remove(); travelSubscription.current = null; }
    if (ready && state.travel) {
      Location.requestForegroundPermissionsAsync().then(permission => {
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
      if (Number.isFinite(value)) setHeading(value);
    }).then(value => { if (cancelled) value.remove(); else sub = value; }).catch(() => setHeading(null));
    return () => { cancelled = true; sub?.remove(); };
  }, [page]);

  const date = uzDate(new Date(clock)), t = timesFor(state, date), tomorrow = new Date(date);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const upcoming = nextPrayer(t, timesFor(state, tomorrow), timeInUzbekistan(new Date(clock)));
  const coords = coordsFor(state), bearing = qiblaBearing(...coords);
  const counted = Number(state.counts[state.zikr] || 0);
  const dateText = new Intl.DateTimeFormat('uz-UZ', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(clock));
  let hijri = '';
  try { hijri = new Intl.DateTimeFormat('uz-UZ-u-ca-islamic', { timeZone: 'Asia/Tashkent', day: 'numeric', month: 'long' }).format(new Date(clock)); } catch {}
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
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return notifyError('Joylashuvga ruxsat berilmadi.');
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      change({ city: nearestCity(latitude, longitude), coords: [latitude, longitude] });
      setCityOpen(false);
    } catch { notifyError('Joylashuvni aniqlab bo‘lmadi.'); }
  };

  const home = () => <>
    <View style={s.intro}>{eyebrow('ASSALOMU ALAYKUM')}<Text style={s.h1}>Namoz vaqtlari</Text><Text style={s.muted}>{dateText} · {hijri}</Text></View>
    <View style={s.hero}>{eyebrow('KEYINGI NAMOZ')}<Text style={s.heroTitle}>{upcoming.name} <Text style={{ color: c.gold }}>· {minuteLabel(upcoming.time)}</Text></Text><Text style={s.countdown}>{formatCountdown(upcoming.remaining)}</Text><Text style={s.heroFoot}>{officialTimes(state.city,date) ? 'Islom API' : 'Hisoblangan vaqt'} · {state.city}</Text></View>
    <View style={s.quickRow}><Pressable onPress={() => setPage('qibla')} style={s.quick}>{eyebrow('◈  YO‘NALISH')}<Text style={s.quickTitle}>Qibla</Text><Text style={s.small}>{Math.round(bearing)}° · Kompas</Text></Pressable><Pressable onPress={() => setPage('tasbeh')} style={s.quick}>{eyebrow('◎  KUNLIK ZIKR')}<Text style={s.quickTitle}>Tasbeh</Text><Text style={s.small}>{counted} / {state.goal}</Text></Pressable></View>
    <View style={s.sectionHead}><Text style={s.h2}>Bugungi vaqtlar</Text><Text style={s.small}>{state.city}</Text></View>
    <View style={s.card}>{names.map((n, i) => <View key={n} style={[s.prayerRow, i && s.separator, upcoming.name === n && s.activeRow]}><Text style={s.prayerIcon}>{['☾', '☀', '◌', '◉', '◐', '✦'][i]}</Text><View style={{ flex: 1 }}><Text style={s.prayerName}>{n}</Text><Text style={s.small}>{n === 'Quyosh' ? 'Quyosh chiqishi' : !state.enabled[n] ? 'Eslatma o‘chiq' : ({ signal: 'Signal', soft: 'Yumshoq signal', off: 'Ovozsiz' }[state.sounds[n]] || 'Signal') + (state.pre ? ` · −${state.pre} daq` : '')}</Text></View><Text style={s.prayerTime}>{minuteLabel(t[n])}</Text>{n !== 'Quyosh' && <Pressable accessibilityLabel={`${n} eslatmasi`} accessibilityRole="switch" accessibilityState={{ checked: state.enabled[n] }} onPress={() => change({ enabled: { ...state.enabled, [n]: !state.enabled[n] } })} style={s.bell}><Text style={{ color: state.enabled[n] ? c.green : c.muted, fontSize: 20 }}>{state.enabled[n] ? '♩' : '×'}</Text></Pressable>}</View>)}</View>
    <View style={s.notice}><Text style={s.noticeTitle}>✦  Juma eslatmasi: {state.fridayTime}</Text><Text style={s.small}>{state.friday ? 'Kahf surasini o‘qishni eslatadi' : 'Sozlamalarda yoqishingiz mumkin'}</Text></View>{remote?.daily_text&&<Text style={s.body}>{remote.daily_text}</Text>}{telegram()}
  </>;
  const qibla = () => <>{title('YO‘NALISH', 'Qibla kompassi', `${state.city}dan Ka’ba tomon yo‘nalish.`)}<View style={[s.card, { alignItems: 'center' }]}><View style={s.compass}><Text style={s.north}>SH</Text><View style={[s.needle, { transform: [{ rotate: `${(bearing - (heading || 0) + 360) % 360}deg` }] }]}><Text style={s.arrow}>▲</Text></View><View style={s.dot} /></View><Text style={s.largeNumber}>{Math.round(bearing)}°</Text><Text style={s.muted}>Shimoldan soat yo‘nalishi bo‘ylab</Text><Text style={[s.small, { textAlign: 'center', marginTop: 15 }]}>{heading === null ? 'Sensor mavjud bo‘lmasa xaritadagi shimolga nisbatan burchakni belgilang.' : `Qurilma yo‘nalishi: ${Math.round(heading)}°`}</Text></View><View style={s.card}><Text style={s.h2}>Kompasdan foydalanish</Text><Text style={s.body}>Telefonni tekis ushlang. Sensorni sozlash uchun uni sakkiz shaklida harakatlantiring. Metall buyumlardan uzoqlashing.</Text><Text style={s.small}>GPS ishlatilmasa tanlangan shahar markazi asos bo‘ladi.</Text></View>{telegram()}</>;
  const tasbeh = () => <TasbehPanel state={state} friday={remote?.friday_text}
    update={fn=>setState(current=>hydrate({...current,...fn(current)}))} />;
  const settings = () => <>{button('Til / Language',()=>setSetup(true),true)}{title('MOSLASHTIRISH', 'Sozlamalar', 'Tanlovlar shu qurilmada saqlanadi.')}
    <View style={s.card}><Text style={s.h2}>Vaqt va shahar</Text>{setting('Shahar', button(`${state.city}  ↗`, () => setCityOpen(true), true))}{setting('Safar rejimi', <Switch value={state.travel} onValueChange={travel => change({ travel })} trackColor={{ true: c.green }} />, 'Ilova ochiq paytda joylashuvni kuzatadi')}<Text style={s.settingLabel}>Asr hisoblash</Text>{select([[2, 'Hanafiy (2)'], [1, 'Standart (1)']], state.asr, asr => change({ asr }))}<Text style={s.small}>Quyosh asosidagi taxminiy hisob: Bomdod 18°, Xufton 17°. Mahalliy jadvalda farq bo‘lishi mumkin.</Text></View>
    <View style={s.card}><Text style={s.h2}>Vaqt tuzatishlari</Text><Text style={s.small}>Har bir vaqtni −30 dan +30 daqiqagacha sozlang.</Text>{names.map(n => setting(n, <TextInput key={n} accessibilityLabel={`${n} vaqt tuzatishi`} keyboardType="numbers-and-punctuation" value={offsetInputs[n] ?? String(state.offsets[n] || 0)} onChangeText={value => setOffsetInputs(old => ({ ...old, [n]: value }))} onEndEditing={() => { const value = Math.max(-30, Math.min(30, Number(offsetInputs[n]) || 0)); setOffsetInputs(old => ({ ...old, [n]: String(value) })); change({ offsets: { ...state.offsets, [n]: value } }); }} style={[s.input, { width: 75, textAlign: 'center' }]} />))}</View>
    <View style={s.card}><Text style={s.h2}>Namoz eslatmalari</Text>{button('Bildirishnomaga ruxsat berish', () => askNotificationPermission(state).then(ok => notifyError(ok ? 'Bildirishnomalar yoqildi.' : 'Ruxsat berilmadi.')).catch(() => notifyError('Ruxsatni so‘rab bo‘lmadi.')))}{Platform.OS === 'android' && button('Aniq alarm sozlamalari', () => IntentLauncher.startActivityAsync('android.settings.REQUEST_SCHEDULE_EXACT_ALARM', { data: 'package:uz.booleanteam.vaqti3' }).catch(() => Linking.openSettings()), true)}<Text style={s.settingLabel}>Oldindan ogohlantirish</Text>{select([[0, 'O‘chiq'], [15, '15 daqiqa'], [30, '30 daqiqa']], state.pre, pre => change({ pre }))}<Text style={s.small}>Tizim aniq alarm ruxsatisiz ayrim eslatmalarni kechiktirishi mumkin.</Text></View>
    <View style={s.card}><Text style={s.h2}>Har bir namoz</Text>{names.filter(n => n !== 'Quyosh').map(n => <View key={n} style={s.soundRow}>{setting(n, <Switch value={state.enabled[n]} onValueChange={value => change({ enabled: { ...state.enabled, [n]: value } })} trackColor={{ true: c.green }} />)}{select([['signal', 'Signal'], ['soft', 'Yumshoq'], ['off', 'Ovozsiz']], state.sounds[n], sound => change({ sounds: { ...state.sounds, [n]: sound } }))}</View>)}</View>
    <View style={s.card}><Text style={s.h2}>Qo‘shimcha</Text>{setting('Juma eslatmasi', <Switch value={state.friday} onValueChange={friday => change({ friday })} trackColor={{ true: c.green }} />)}{setting('Juma vaqti (SS:DD)', <TextInput accessibilityLabel="Juma vaqti" value={fridayInput} onChangeText={setFridayInput} onEndEditing={() => { if (/^([01]\d|2[0-3]):[0-5]\d$/.test(fridayInput)) change({ fridayTime: fridayInput }); else { setFridayInput(state.fridayTime); notifyError('Vaqtni 08:30 shaklida kiriting.'); } }} style={[s.input, { width: 90 }]} />)}{setting('Qorong‘u mavzu', <Switch value={state.dark} onValueChange={value => change({ dark: value })} trackColor={{ true: c.green }} />)}</View>{telegram()}
  </>;

  if (!ready) return <StartupScreen />;
  if (!language || setup) return <SafeAreaView style={s.root}><Onboarding initial={language||undefined}
    notifications={()=>askNotificationPermission(state)}
    locate={(lat,lon)=>change({city:nearestCity(lat,lon),coords:[lat,lon]})}
    onFinish={async lang=>{await AsyncStorage.setItem('vaqti.language.1',lang);setLanguage(lang);setSetup(false);}} /></SafeAreaView>;
  return <SafeAreaView style={s.root}><StatusBar barStyle={state.dark ? 'light-content' : 'dark-content'} backgroundColor={c.bg} />
    {page === 'feed' ? <ShortsLoopScreen /> :
     page === 'quran' ? <QuranAndDuasScreen s={s} c={c} button={button} /> :
     <>
     <View style={s.header}><View><Text style={s.brand}>◈  VAQTI</Text><Text style={s.headerSub}>Namoz vaqtlari</Text></View><Pressable accessibilityRole="button" onPress={() => setCityOpen(true)} style={s.cityPill}><Text style={s.cityText}>⌖  {state.city}  ▾</Text></Pressable></View><ScrollView key={page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">{{ home, qibla, tasbeh, settings }[page]()}</ScrollView>
     </>}
     <View style={s.nav}>{tabs.map(([key, icon, label],i) => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: page === key }} onPress={() => setPage(key)} style={s.navItem}><Text style={[s.navIcon, page === key && { color: c.gold }]}><Ionicons name={['time-outline','compass-outline','ellipse-outline','book-outline','play-circle-outline','settings-outline'][i]} size={22} color={page===key?c.gold:c.muted}/></Text><Text numberOfLines={1} style={[s.navLabel, page === key && { color: c.accent, fontWeight: '700' }]}>{locales[language].tabs[i]}</Text></Pressable>)}</View><Modal visible={cityOpen} transparent animationType="slide" onRequestClose={() => setCityOpen(false)}><View style={s.modalBackdrop}><View style={s.modal}><View style={s.setting}><Text style={s.h2}>Shaharni tanlang</Text><Pressable onPress={() => setCityOpen(false)}><Text style={s.h2}>×</Text></Pressable></View>{button('⌖  GPS orqali aniqlash', locate)}<ScrollView style={{ maxHeight: 450 }}>{Array.from(new Set([...Object.keys(cities),...regions])).map(city => <Pressable key={city} onPress={() => selectCity(city)} style={[s.cityRow, city === state.city && s.activeRow]}><Text style={s.settingLabel}>{city}</Text>{city === state.city && <Text style={s.settingLabel}>✓</Text>}</Pressable>)}</ScrollView></View></View></Modal></SafeAreaView>;
}

function styles(c) { return StyleSheet.create({
  root: { flex: 1, backgroundColor: c.bg }, header: { paddingHorizontal: 22, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: c.line }, brand: { color: c.green, fontSize: 20, fontWeight: '900', letterSpacing: 2 }, headerSub: { color: c.muted, fontSize: 11, marginTop: 2 }, cityPill: { backgroundColor: c.pale, padding: 11, borderRadius: 25 }, cityText: { color: c.text, fontWeight: '700', fontSize: 12 }, content: { padding: 20, paddingBottom: 36, gap: 17 }, intro: { paddingVertical: 12, gap: 7 }, eyebrow: { color: c.gold, fontSize: 11, fontWeight: '800', letterSpacing: 1.6, marginBottom: 6 }, h1: { color: c.text, fontSize: 30, fontWeight: '800', letterSpacing: -.7 }, h2: { color: c.text, fontSize: 20, fontWeight: '700', marginBottom: 10 }, muted: { color: c.muted, fontSize: 13, lineHeight: 20 }, small: { color: c.muted, fontSize: 12, lineHeight: 18 }, body: { color: c.text, fontSize: 14, lineHeight: 23, marginVertical: 10 }, pageTitle: { paddingTop: 9, gap: 5 }, hero: { backgroundColor: c.green, borderRadius: 24, padding: 25, minHeight: 190 }, heroTitle: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', marginTop: 5 }, countdown: { color: '#FFFFFF', fontSize: 44, fontWeight: '300', letterSpacing: 3, marginVertical: 13, fontVariant: ['tabular-nums'] }, heroFoot: { color: '#D3E2D9', fontSize: 12 }, quickRow: { flexDirection: 'row', gap: 12 }, quick: { flex: 1, backgroundColor: c.paper, borderRadius: 18, padding: 19, minHeight: 115, borderWidth: 1, borderColor: c.line }, quickTitle: { color: c.text, fontSize: 20, fontWeight: '700', marginBottom: 5 }, sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }, card: { backgroundColor: c.paper, borderRadius: 20, padding: 19, borderWidth: 1, borderColor: c.line, gap: 7 }, prayerRow: { flexDirection: 'row', alignItems: 'center', gap: 11, minHeight: 64, paddingHorizontal: 7 }, separator: { borderTopWidth: 1, borderColor: c.line }, activeRow: { backgroundColor: c.pale, borderRadius: 12 }, prayerIcon: { color: c.green, fontSize: 23, width: 32, textAlign: 'center' }, prayerName: { color: c.text, fontSize: 16, fontWeight: '700' }, prayerTime: { color: c.text, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }, bell: { padding: 8 }, notice: { backgroundColor: c.pale, borderRadius: 18, padding: 18, gap: 5 }, noticeTitle: { color: c.text, fontWeight: '700' }, telegram: { alignSelf: 'center', padding: 15 }, telegramText: { color: c.green, fontWeight: '700', fontSize: 13 }, compass: { width: 230, height: 230, borderRadius: 115, borderWidth: 7, borderColor: c.pale, alignItems: 'center', justifyContent: 'center', marginTop: 15, backgroundColor: c.bg }, north: { position: 'absolute', top: 12, color: c.muted, fontWeight: '800' }, needle: { alignItems: 'center', justifyContent: 'flex-start', height: 150, width: 5 }, arrow: { color: c.gold, fontSize: 57, lineHeight: 60, marginTop: -15 }, dot: { position: 'absolute', width: 16, height: 16, borderRadius: 8, backgroundColor: c.green }, largeNumber: { color: c.text, fontSize: 39, fontWeight: '800', marginTop: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginVertical: 6 }, chip: { borderRadius: 20, paddingHorizontal: 13, paddingVertical: 9, backgroundColor: c.pale }, chipActive: { backgroundColor: c.green }, chipText: { color: c.text, fontSize: 12, fontWeight: '600' }, chipTextActive: { color: '#FFFFFF' }, tap: { alignSelf: 'center', width: 225, height: 225, borderRadius: 113, backgroundColor: c.green, borderWidth: 9, borderColor: c.pale, alignItems: 'center', justifyContent: 'center', marginVertical: 20 }, tapCount: { color: '#FFFFFF', fontSize: 65, fontWeight: '700' }, tapLabel: { color: c.gold, letterSpacing: 2, fontSize: 11, fontWeight: '700' }, track: { height: 9, borderRadius: 5, backgroundColor: c.pale, overflow: 'hidden', marginBottom: 8 }, fill: { height: 9, backgroundColor: c.gold }, arabic: { color: c.text, fontSize: 27, lineHeight: 52, textAlign: 'right', writingDirection: 'rtl', marginVertical: 14 }, trans: { color: c.green, fontSize: 14, lineHeight: 24, fontWeight: '600' }, setting: { minHeight: 51, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderBottomWidth: 1, borderColor: c.line, paddingVertical: 8 }, settingLabel: { color: c.text, fontSize: 14, fontWeight: '600' }, input: { borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, borderRadius: 9, color: c.text, paddingHorizontal: 10, height: 42, fontSize: 14 }, button: { borderRadius: 12, backgroundColor: c.green, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', marginVertical: 4 }, buttonSecondary: { backgroundColor: c.pale }, buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 }, buttonTextSecondary: { color: c.text }, soundRow: { borderTopWidth: 1, borderColor: c.line, paddingVertical: 5 }, nav: { flexDirection: 'row', backgroundColor: c.paper, borderTopWidth: 1, borderColor: c.line, paddingVertical: 7, paddingBottom: Platform.OS === 'ios' ? 11 : 8 }, navItem: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 3 }, navIcon: { color: c.muted, fontSize: 23 }, navLabel: { color: c.muted, fontSize: 10 }, modalBackdrop: { flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }, modal: { backgroundColor: c.paper, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22 }, cityRow: { paddingVertical: 14, paddingHorizontal: 11, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: c.line }
}); }
