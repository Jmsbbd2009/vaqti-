import { wisdom } from './wisdom.js';
import { uzDate } from './prayer.js';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { reminderEvents } from './state.js';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
});

let queue = Promise.resolve(), channelSetup, scheduledSignature = null, scheduledAt = 0;
async function channels() {
  if (Platform.OS !== 'android') return;
  channelSetup ||= Promise.all([
    ['azon36','Namoz azoni','azon.mp3'], ['signal', 'Namoz signali', 'signal.wav'], ['soft', 'Yumshoq signal', 'soft.wav'], ['off', 'Ovozsiz', null]
  ].map(([id, name, sound]) => Notifications.setNotificationChannelAsync(id, {
      name, importance: id==='azon36'? Notifications.AndroidImportance.HIGH : Notifications.AndroidImportance.DEFAULT, sound, vibrationPattern: id === 'off' ? [0] : [0, 120]
    }))).catch(error => { channelSetup = null; throw error; });
  return channelSetup;
}
async function schedule(state) {
  await channels();
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) { await Notifications.cancelAllScheduledNotificationsAsync(); return false; }
  await Notifications.cancelAllScheduledNotificationsAsync();
  // iOS has a 64 pending notification limit; five days stay below it.
  const days = Platform.OS === 'ios' ? 5 : 30;
  const events = reminderEvents(state, Date.now(), days);
  const today=uzDate();
  if(state.wisdomEnabled)for(let i=0;i<days;i++){
    const d=new Date(today.getTime()+86400000*i), at=d.getTime()+4*3600000;
    const w=wisdom(d);
    if(at>Date.now())events.push({at,title:'Kun hikmati · '+w.source,body:w.body,sound:'off',tag:'hikmat-'+i});
  }
  for (let start = 0; start < events.length; start += 12) {
    await Promise.all(events.slice(start, start + 12).map(event => Notifications.scheduleNotificationAsync({
      content: { title: event.title, body: event.body, sound: event.sound === 'off' ? false : event.sound === "azon" ? "azon.mp3" : `${event.sound}.wav`, data: { tag: event.tag } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(event.at), ...(Platform.OS === 'android' ? { channelId: event.sound==='azon'?'azon36':event.sound } : {}) }
    })));
  }
  return true;
}
export async function refreshReminders(state) {
  const exact=Platform.OS==='android' && (await Notifications.getExactAlarmPermissionsAsync()).granted;
  const granted=(await Notifications.getPermissionsAsync()).granted;
  const signature = JSON.stringify([granted,exact,new Date().toISOString().slice(0, 10), state.city, state.coords, state.asr, state.offsets, state.pre, state.friday, state.fridayTime, state.sounds, state.enabled, state.timetable,state.wisdomEnabled]);
  queue = queue.catch(() => {}).then(async () => {
    if (signature === scheduledSignature && Date.now() - scheduledAt < 6 * 3600000) return;
    if (!granted) scheduledSignature=null;
    if (await schedule(state)) { scheduledSignature = signature; scheduledAt = Date.now(); }
  });
  return queue;
}
export async function askNotificationPermission(state, hasAsked = false) {
  await channels();
  const existing = await Notifications.getPermissionsAsync();
  if (!existing.granted && (hasAsked || !existing.canAskAgain)) return false;
  const result = existing.granted ? existing : await Notifications.requestPermissionsAsync();
  if (result.granted) await refreshReminders(state);
  return result.granted;
}
export async function sendOneTimeTestNotification() {
  await channels();
  if (!(await Notifications.getPermissionsAsync()).granted) throw new Error('Bildirishnoma ruxsati yo‘q');
  return Notifications.scheduleNotificationAsync({
    content: { title: 'Vaqti sinov xabari', body: 'Bildirishnomalar ishlayapti.', sound: 'signal.wav', data: { tag: 'one-time-test' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, ...(Platform.OS === 'android' ? { channelId: 'signal' } : {}) }
  });
}
