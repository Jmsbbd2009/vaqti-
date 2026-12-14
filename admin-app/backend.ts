let base = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
let key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export let backendEnabled = Boolean(base && key);
export function configureBackend(url: string, publicKey: string) {
  const endpoint = new URL(url.trim());
  const supplied = publicKey.trim();
  if (endpoint.protocol !== 'https:' || endpoint.pathname !== '/' || endpoint.search || endpoint.hash ||
      endpoint.username || endpoint.password || !/^[a-z0-9]{20}\.supabase\.co$/.test(endpoint.hostname)) {
    throw new Error('Supabase loyiha URL’ini kiriting.');
  }
  let payload: {role?:string;ref?:string} = {};
  try { payload = JSON.parse(atob(supplied.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))); } catch {}
  if (payload.role !== 'anon' || payload.ref !== endpoint.hostname.split('.')[0])
    throw new Error('Shu loyihaning legacy anon kaliti kerak.');
  base=endpoint.origin;
  key=supplied;
  backendEnabled=true;
}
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
