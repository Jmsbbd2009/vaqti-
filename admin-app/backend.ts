const base = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const backendEnabled = Boolean(base && key);
export type Session = {access_token: string; refresh_token: string; expires_at?: number};
export type Settings = {
  id: 1; ads_enabled: boolean; ad_interval: number; sponsor_text: string;
  friday_text: string; daily_text: string; cache_epoch: number;
};
export type Video = {
  id: string; type: 'native' | 'youtube'; source: string; full_url: string | null;
  title: string; category: 'official' | 'stories' | 'growth'; description: string; published: boolean;
};
export async function backend<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  if (!base || !key) throw new Error('Supabase sozlamalari kiritilmagan.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(base + path, {
      ...options, signal: controller.signal,
      headers: {apikey:key, Authorization:'Bearer '+(token || key), 'Content-Type':'application/json', ...options.headers},
    });
    if (!res.ok) throw new Error('Server so‘rovni bajara olmadi ('+res.status+').');
    const body = await res.text();
    return (body ? JSON.parse(body) : undefined) as T;
  } finally { clearTimeout(timer); }
}
export const post = (value: unknown): RequestInit => ({method:'POST',body:JSON.stringify(value)});
