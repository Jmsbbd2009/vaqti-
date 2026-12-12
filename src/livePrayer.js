import { coordsFor } from './state.js';

export const PRAYER_SOURCE = 'AlAdhan API · Muslim World League (18°/17°)';
const fields = { Bomdod: 'Fajr', Quyosh: 'Sunrise', Peshin: 'Dhuhr', Asr: 'Asr', Shom: 'Maghrib', Xufton: 'Isha' };
const pad = value => String(value).padStart(2, '0');

export function parseTimings(timings) {
  const times = {};
  for (const [name, field] of Object.entries(fields)) {
    const match = /^(\d{1,2}):(\d{2})(?:\s|$)/.exec(timings?.[field] || '');
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) throw new Error('Namoz vaqtlari yaroqsiz');
    times[name] = Number(match[1]) * 60 + Number(match[2]);
  }
  return times;
}

export async function fetchPrayerMonth(state, date, fetcher = fetch) {
  const [latitude, longitude] = coordsFor(state);
  const year = date.getUTCFullYear(), month = date.getUTCMonth() + 1;
  const query = `latitude=${latitude}&longitude=${longitude}&method=3&school=${Number(state.asr) === 2 ? 1 : 0}&timezonestring=Asia%2FTashkent`;
  const response = await fetcher(`https://api.aladhan.com/v1/calendar/${year}/${month}?${query}`);
  if (!response.ok) throw new Error('AlAdhan jadvali olinmadi');
  const body = await response.json();
  if (body.code !== 200 || !Array.isArray(body.data) || body.data.length < 28) throw new Error('AlAdhan javobi yaroqsiz');
  const days = {};
  for (const item of body.data) {
    if (item.meta?.timezone !== 'Asia/Tashkent') throw new Error('Vaqt zonasi mos emas');
    const day = item.date?.gregorian?.date?.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (!day || Number(day[2]) !== month || Number(day[3]) !== year) throw new Error('Sana mos emas');
    days[`${day[3]}-${pad(day[2])}-${day[1]}`] = parseTimings(item.timings);
  }
  return days;
}
