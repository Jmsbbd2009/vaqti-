import type { Settings } from './backend';
export function sponsorAt(settings: Settings | undefined, completed: number): string | null {
  if (!settings?.ads_enabled || completed < 1 || !Number.isInteger(settings.ad_interval) ||
      settings.ad_interval < 5 || completed % settings.ad_interval !== 0) return null;
  return settings.sponsor_text.trim() || null;
}
