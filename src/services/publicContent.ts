import AsyncStorage from '@react-native-async-storage/async-storage';
import {backend, backendEnabled, post, type Session, type Settings, type Video} from './backend';
type Content = {videos: Video[]; settings?: Settings};
const cacheKey = 'vaqti.public.content.1';
let pending: Promise<Content> | undefined;
export function content() {
  pending ??= load().finally(()=>{pending=undefined});
  return pending;
}
async function load(): Promise<Content> {
  if (!backendEnabled) return {videos:[]};
  try {
    const [videos, [settings]] = await Promise.all([
      backend<Video[]>('/rest/v1/vaqti_published_video?order=created_at.desc&limit=150'),
      backend<Settings[]>('/rest/v1/vaqti_settings?id=eq.1'),
    ]);
    const value = {videos,settings};
    await AsyncStorage.setItem(cacheKey,JSON.stringify(value)).catch(()=>{});
    return value;
  } catch {
    const raw = await AsyncStorage.getItem(cacheKey).catch(()=>null);
    try { return raw ? JSON.parse(raw) : {videos:[]}; } catch { return {videos:[]}; }
  }
}
let ping: Promise<void> | undefined;
export function heartbeat() {
  if (!backendEnabled) return Promise.resolve();
  ping ??= send().finally(()=>{ping=undefined});
  return ping;
}
async function send() {
  const storageKey='vaqti.presence.session.1';
  const raw = await AsyncStorage.getItem(storageKey);
  let session: Session | null = raw ? JSON.parse(raw) : null;
  if (!session) session=await backend<Session>('/auth/v1/signup',post({data:{}}));
  else if (!session.expires_at || session.expires_at*1000 < Date.now()+60000)
    session=await backend<Session>('/auth/v1/token?grant_type=refresh_token',post({refresh_token:session.refresh_token}));
  await AsyncStorage.setItem(storageKey,JSON.stringify(session));
  await backend('/rest/v1/rpc/vaqti_ping',post({}),session.access_token);
}
