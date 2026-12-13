import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { hydrate, STORE_KEY } from './state.js';

export const TASBEH_ACTION = 'tasbehAddOne';
const TASK = 'vaqtiTasbehAction';
const CATEGORY = 'vaqtiTasbeh';
const NOTIFICATION = 'vaqti-tasbeh-lock';
let notificationQueue = Promise.resolve(), actionQueue = Promise.resolve(), lastPresented = null;

async function configure() {
  await Notifications.setNotificationChannelAsync('tasbeh', {
    name: 'Qulf ekranidagi tasbeh',
    description: 'Qulf ekranidagi +1 tasbeh tugmasi',
    importance: Notifications.AndroidImportance.LOW,
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    sound: null,
    enableVibrate: false,
    showBadge: false
  });
  await Notifications.setNotificationCategoryAsync(CATEGORY, [{
    identifier: TASBEH_ACTION, buttonTitle: '+1 Tasbeh',
    options: { opensAppToForeground: false, isAuthenticationRequired: false, isDestructive: false }
  }]);
}

async function present(state) {
  if (Platform.OS !== 'android') return;
  const signature = JSON.stringify([state.lockTasbehEnabled, state.zikr, state.goal, state.counts[state.zikr]]);
  if (signature === lastPresented) return;
  if (!state.lockTasbehEnabled) {
    await Notifications.dismissNotificationAsync(NOTIFICATION).catch(() => {});
    lastPresented = signature;
    return;
  }
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await configure();
  await Notifications.scheduleNotificationAsync({
    identifier: NOTIFICATION,
    content: {
      title: `Tasbeh · ${state.zikr}`,
      body: `${Number(state.counts[state.zikr]) || 0} / ${state.goal} · +1 tugmasini bosing`,
      data: { tasbehLock: true }, categoryIdentifier: CATEGORY,
      sticky: true, autoDismiss: false, sound: false,
      priority: Notifications.AndroidNotificationPriority.LOW
    },
    trigger: { channelId: 'tasbeh' }
  });
  lastPresented = signature;
}

export function syncLockTasbeh(state) {
  notificationQueue = notificationQueue.catch(() => {}).then(() => present(state));
  return notificationQueue;
}

export function isTasbehAction(data) {
  return data?.actionIdentifier === TASBEH_ACTION && data?.notification?.request?.content?.data?.tasbehLock === true;
}

if (Platform.OS === 'android') {
  TaskManager.defineTask(TASK, ({ data, error }) => {
    if (error || !isTasbehAction(data)) return;
    actionQueue = actionQueue.catch(() => {}).then(async () => {
      const raw = await AsyncStorage.getItem(STORE_KEY);
      const state = hydrate(raw ? JSON.parse(raw) : null);
      if (!state.lockTasbehEnabled) return;
      const value = (Number(state.counts[state.zikr]) || 0) + 1;
      const next = hydrate({ ...state, counts: { ...state.counts, [state.zikr]: value } });
      await AsyncStorage.setItem(STORE_KEY, JSON.stringify(next));
      await syncLockTasbeh(next);
    });
    return actionQueue;
  });
  Notifications.registerTaskAsync(TASK).catch(() => {});
}
