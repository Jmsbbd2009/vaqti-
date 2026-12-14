import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHANNELS, FALLBACK_VIDEOS, type Clip, type Channel } from '../config/channelsWhitelist';

const DAY = 86400000;
const KEY = 'vaqti.yt.feed.4';
const validPlaylist = (id: string, channel: Channel) => /^UU[\w-]{22}$/.test(id) && (!channel.channelId || id === 'UU' + channel.channelId.slice(2));
class QuotaError extends Error {}
const localKey = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY?.trim();
const endpoint = process.env.EXPO_PUBLIC_YOUTUBE_FEED_URL?.trim();
type Row = {
  id?: string;
  contentDetails?: { relatedPlaylists?: { uploads?: string } };
  snippet?: {
    title?: string;
    description?: string;
    resourceId?: { videoId?: string };
    videoOwnerChannelId?: string;
  };
};
type Source = { handle: string; playlist: string; items: Row[] };
type Feed = { items: Clip[]; fallback: boolean; time: number };
export function segment(description: string) {
  const chapters = description.split(/\r?\n/).flatMap(line => {
    const match = line.match(/^[\s▶•-]*(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)\s*[-–—:]?\s*(.*)$/);
    if (!match) return [];
    return [{time:Number(match[1]||0)*3600+Number(match[2])*60+Number(match[3]),label:match[4]}];
  });
  const choices = chapters.map((c,i)=>({...c, length: chapters[i+1]?.time-c.time}))
    .filter(c=>c.label && !/intro|kirish|reklama|homiy|anons|treyler|yakun|salomlash/i.test(c.label) && (Number.isNaN(c.length)||c.length>=15))
    .sort((a,b)=>Math.abs((a.length||200)-50)-Math.abs((b.length||200)-50));
  const chosen=choices[0];
  if(chosen) return {start:chosen.time,end:chosen.time+(chosen.length<=100?chosen.length:50)};
  const m = /(?:^|[^\d:])(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)(?![\d:])/.exec(description);
  const start = m ? Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 30;
  return { start, end: start + 50 };
}
async function request(url: string, headers: Record<string, string> = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, { headers, signal: controller.signal });
    if (!res.ok) {
      if (res.status === 429) throw new QuotaError();
      if (res.status === 403) {
        const details = await res.json().catch(() => null);
        if (
          details?.error?.errors?.some((e: { reason: string }) =>
            /quotaExceeded|dailyLimitExceeded/i.test(e.reason),
          )
        )
          throw new QuotaError();
      }
      throw Error('YouTube ' + res.status);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
async function google(path: string): Promise<Row[]> {
  const json = await request('https://www.googleapis.com/youtube/v3/' + path, {
    'X-Goog-Api-Key': localKey || '',
  });
  if (json.items == null && path.startsWith('channels?')) return [];
  if (!Array.isArray(json.items)) throw Error('Javob bo‘sh');
  return json.items;
}
const playlistKey = (handle: string) => 'vaqti.uploads.' + handle;
async function channelFeed(channel: Channel, remote?: Source[]): Promise<Clip[]> {
  const { handle } = channel;
  const key = playlistKey(handle);
  let playlist = await AsyncStorage.getItem(key).catch(() => null);
  let items: Row[];
  if (remote) {
    const match = remote.find((x) => x.handle === handle);
    if (!match) throw Error('Kanal topilmadi');
    playlist = match.playlist;
    items = match.items;
  } else {
    if (!playlist || !validPlaylist(playlist, channel)) {
      const lookup = async (name: string) => {
        const rows = await google('channels?part=contentDetails&forHandle=' + encodeURIComponent(name));
        return (
          rows.find((r) => r.id && /^UC[\w-]{22}$/.test(r.id) && (!channel.channelId || r.id === channel.channelId))?.contentDetails?.relatedPlaylists?.uploads || null
        );
      };
      playlist = await lookup(handle);
      if (!playlist && channel.alias) playlist = await lookup(channel.alias);
      if (!playlist || !validPlaylist(playlist, channel)) throw Error('Pleylist topilmadi');
      await AsyncStorage.setItem(key, playlist).catch(() => {});
    }
    items = await google(
      'playlistItems?part=snippet&maxResults=5&playlistId=' + encodeURIComponent(playlist),
    );
  }
  if (!playlist || !validPlaylist(playlist, channel)) throw Error('Pleylist yaroqsiz');
  if (remote) await AsyncStorage.setItem(key, playlist).catch(() => {});
  return items.slice(0, 5).flatMap(({ snippet }) => {
    const videoId = snippet?.resourceId?.videoId;
    if (
      !videoId ||
      !/^[-\w]{11}$/.test(videoId) ||
      !snippet?.title ||
      /^(Deleted|Private) video$/i.test(snippet.title)
    )
      return [];
    if (snippet.videoOwnerChannelId && snippet.videoOwnerChannelId !== 'UC' + playlist.slice(2))
      return [];
    return [
      {
        handle,
        category: channel.category,
        videoId,
        title: snippet.title,
        ...segment(snippet.description || ''),
      },
    ];
  });
}
function shuffle(list: Clip[]) {
  const items = Array.from(new Map(list.map((item) => [item.videoId, item])).values());
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  // Mix channels while letting purposeful topics open each category.
  const preferred =
    /ilm|bilim|ta[’‘'ʻʼ]?lim|sabr|umid|niyat|kitob|kasb|maqsad|muvaffaqiyat|mehnat|qiyinchilik|o[’‘'ʻʼ]?rgan|o[’‘'ʻʼ]?zgarish|xotirjam|xislat|intilish|tiklanish|odob|умид|илм|мақсад|сабр/i;
  const intro: Clip[] = [];
  const sources = new Set<string>();
  for (const item of items) {
    if (!sources.has(item.handle) && preferred.test(item.title)) {
      intro.push(item);
      sources.add(item.handle);
    }
  }
  return intro.concat(items.filter((item) => !intro.includes(item)));
}
async function load(force: boolean): Promise<Feed> {
  const backup = { items: shuffle(FALLBACK_VIDEOS), fallback: true, time: Date.now() };
  if (!endpoint && !localKey) return backup;
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  if (saved && !force) {
    try {
      const cache: Feed = JSON.parse(saved);
      const age = Date.now() - cache.time;
      if (
        age >= 0 &&
        age < DAY &&
        cache.items?.length &&
        cache.items.every(
          (v) =>
            Number.isSafeInteger(v.start) &&
            v.start >= 0 &&
            Number.isSafeInteger(v.end) && v.end > v.start && v.end <= v.start + 100 &&
            typeof v.title === 'string' &&
            CHANNELS.some((c) => c.handle === v.handle && c.category === v.category) &&
            /^[\w-]{11}$/.test(v.videoId),
        )
      )
        return cache;
    } catch {}
  }
  let remote: Source[] | undefined;
  if (endpoint) {
    try {
      const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
      const response = await request(
        endpoint,
        anon ? { Authorization: 'Bearer ' + anon, apikey: anon } : {},
      );
      if (!Array.isArray(response.channels)) throw Error('Kanal ma’lumoti yo‘q');
      remote = response.channels;
    } catch {
      if (!localKey) return backup;
    }
  }
  const results = await Promise.allSettled(CHANNELS.map((channel) => channelFeed(channel, remote)));
  if (results.some((r) => r.status === 'rejected' && r.reason instanceof QuotaError)) return backup;
  const videos = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  if (!videos.length) return backup;
  const extra = FALLBACK_VIDEOS.filter((v) => !videos.some((item) => item.category === v.category));
  const feed = { items: shuffle(videos.concat(extra)).sort((a,b)=>Number(/#shorts|#reels/i.test(b.title))-Number(/#shorts|#reels/i.test(a.title))), time: Date.now(), fallback: extra.length > 0 };
  await AsyncStorage.setItem(KEY, JSON.stringify(feed)).catch(() => {});
  return feed;
}
let pending: Promise<Feed> | undefined;
export function getFeed(force = false) {
  if (!pending)
    pending = load(force).finally(() => {
      pending = undefined;
    });
  return pending;
}
