import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { reminderEvents } from './state.js';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false })
});

let queue = Promise.resolve();
async function channels() {
  if (Platform.OS !== 'android') return;
  for (const [id, name, sound] of [
    ['signal', 'Namoz signali', 'signal.wav'], ['soft', 'Yumshoq signal', 'soft.wav'], ['off', 'Ovozsiz', null]
  ]) {
    await Notifications.setNotificationChannelAsync(id, {
      name, importance: Notifications.AndroidImportance.DEFAULT, sound, vibrationPattern: id === 'off' ? [0] : [0, 120]
    });
  }
}
async function schedule(state) {
  await channels();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  // iOS has a 64 pending notification limit; five days stay below it.
  const days = Platform.OS === 'ios' ? 5 : 30;
  for (const event of reminderEvents(state, Date.now(), days)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: event.title, body: event.body, sound: event.sound === 'off' ? false : `${event.sound}.wav`, data: { tag: event.tag } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(event.at), ...(Platform.OS === 'android' ? { channelId: event.sound } : {}) }
    });
  }
}
export function refreshReminders(state) {
  queue = queue.catch(() => {}).then(() => schedule(state));
  return queue;
}
export async function askNotificationPermission(state) {
  await channels();
  const result = await Notifications.requestPermissionsAsync();
  if (result.granted) await refreshReminders(state);
  return result.granted;
}
