import { cities, minuteLabel, prayerTimes, uzDate } from './prayer.js';

export const names = ['Bomdod', 'Quyosh', 'Peshin', 'Asr', 'Shom', 'Xufton'];
export const zikrs = ['Subhanalloh', 'Alhamdulillah', 'Allohu akbar', 'Astag‘firulloh', 'La ilaha illalloh', 'Subhanallohi va bihamdihi', 'Subhanallohil azim'];
export const STORE_KEY = 'vaqti-state';
export const groups = ['Namozdan keyin', 'Ertalab', 'Kechqurun', 'Suralar'];
export const defaults = {
  city: 'Toshkent', coords: null, dark: true, themeVersion: 1, checkpoints: {}, pulseEvery: 10, travel: false, asr: 2, offsets: {}, timetable: null, locationAsked: false,
  notificationAsked: false, notificationTested: false, permissionSetupAsked: false, exactAlarmAsked: false, lockTasbehEnabled: false,
  wisdomEnabled: true, soundVersion: 4, goal: 33, autoSize: 0, autoStep: 0, zikr: 'Subhanalloh', counts: {}, duoGroup: groups[0], pre: 15,
  friday: true, fridayTime: '08:30',
  sounds: { Bomdod: 'azon', Quyosh: 'off', Peshin: 'azon', Asr: 'azon', Shom: 'azon', Xufton: 'azon' },
  enabled: { Bomdod: true, Quyosh: false, Peshin: true, Asr: true, Shom: true, Xufton: true }
};
export function hydrate(raw) {
  if (!raw || typeof raw !== 'object') return { ...defaults };
  return { ...defaults, ...raw, themeVersion:1, dark:raw.themeVersion ? raw.dark!==false : true, offsets: { ...defaults.offsets, ...raw.offsets },
    counts: { ...raw.counts }, enabled: { ...defaults.enabled, ...raw.enabled },
    sounds: { ...defaults.sounds, ...Object.fromEntries(Object.entries(raw.sounds || {}).map(([k,v])=>[k,raw.soundVersion || v==="off" ? v : "azon"])) } };
}
export const coordsFor = state => state.coords || cities[state.city] || cities.Toshkent;
export function timetableKey(state) {
  const [latitude, longitude] = coordsFor(state);
  return `${latitude.toFixed(4)},${longitude.toFixed(4)},${Number(state.asr) === 2 ? 1 : 0}`;
}
export function liveTimesFor(state, date = uzDate()) {
  const key = date.toISOString().slice(0, 10);
  if (state.timetable?.key !== timetableKey(state)) return null;
  const raw = state.timetable.days?.[key];
  if (!raw) return null;
  return Object.fromEntries(names.map(name => [name, raw[name] + Math.max(-30, Math.min(30, Number(state.offsets[name]) || 0))]));
}
export function timesFor(state, date = uzDate()) {
  const t = prayerTimes(date, ...coordsFor(state), Number(state.asr));
  for (const n of names) t[n] += Math.max(-30, Math.min(30, Number(state.offsets[n]) || 0));
  return t;
}
export function reminderEvents(state, now = Date.now(), days = 7) {
  const events = [], base = uzDate(new Date(now));
  for (let day = 0; day < days; day++) {
    const date = new Date(base);
    date.setUTCDate(date.getUTCDate() + day);
    const t = liveTimesFor(state, date), stamp = date.toISOString().slice(0, 10);
    if (!t) continue;
    for (const n of names.filter(x => x !== 'Quyosh' && state.enabled[x])) {
      for (const early of [false, true]) {
        if (early && !Number(state.pre)) continue;
        const when = t[n] - (early ? Number(state.pre) : 0);
        const at = date.getTime() + (when - 300) * 60000;
        if (at <= now) continue;
        events.push({ at, title: n + (early ? ' vaqti yaqinlashmoqda' : ' vaqti'),
          body: early ? `${state.pre} daqiqadan keyin · ${minuteLabel(t[n])}` : `${minuteLabel(t[n])} · ${state.city}`,
          sound: early ? 'soft' : state.sounds[n], tag: `${stamp}-${n}${early ? '-pre' : ''}` });
      }
    }
    if (state.friday && date.getUTCDay() === 5) {
      const [h, m] = String(state.fridayTime).split(':').map(Number);
      if (Number.isInteger(h) && h >= 0 && h < 24 && Number.isInteger(m) && m >= 0 && m < 60) {
        const at = date.getTime() + (h * 60 + m - 300) * 60000;
        if (at > now) events.push({ at, title: 'Juma muborak', body: 'Kahf surasini o‘qishni eslang', sound: 'soft', tag: `${stamp}-friday` });
      }
    }
  }
  return events.sort((a, b) => a.at - b.at);
}
export function nearestCity(latitude, longitude) {
  return Object.entries(cities).sort((a, b) => {
    const distance = ([, [lat, lon]]) => Math.hypot(lat - latitude, (lon - longitude) * .75);
    return distance(a) - distance(b);
  })[0][0];
}
