import { coordsFor } from './state.js';

export const PRAYER_SOURCE = 'Islom.uz jadvali';
const officialCities = { Toshkent: 27, Andijon: 1, Buxoro: 4, Guliston: 5, Samarqand: 18, Namangan: 15, Navoiy: 14, Jizzax: 9, Nukus: 16, Qarshi: 93, "Qo‘qon": 26, Fargona: 37, Termiz: 74, Urganch: 78 };
const weekdayUz = ['Якшанба', 'Душанба', 'Сешанба', 'Чоршанба', 'Пайшанба', 'Жума', 'Шанба'];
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

export function parseIslomMonth(html, year, month) {
  const table = /<table\b[^>]*class=["'][^"']*prayer_table[^"']*["'][^>]*>([\s\S]*?)<\/table>/i.exec(html)?.[1];
  if (!table) throw new Error('Islom.uz jadvali topilmadi');
  const days = {};
  for (const row of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const columns = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(x => x[1].replace(/<[^>]*>/g, '').trim());
    if (columns.length !== 9) continue;
    const day = Number(columns[1]), timestamp = Date.UTC(year, month - 1, day);
    if (!Number.isInteger(day) || day < 1 || day > 31 || new Date(timestamp).getUTCMonth() !== month - 1 || columns[2] !== weekdayUz[new Date(timestamp).getUTCDay()]) throw new Error('Islom.uz jadvali yili yoki kuni mos kelmadi');
    if (!columns.slice(3).every(x => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x))) throw new Error('Islom.uz vaqt formati noto‘g‘ri');
    days[`${year}-${pad(month)}-${pad(day)}`] = Object.fromEntries(Object.keys(fields).map((name, i) => [name, Number(columns[i + 3].slice(0, 2)) * 60 + Number(columns[i + 3].slice(3))]));
  }
  if (Object.keys(days).length !== new Date(Date.UTC(year, month, 0)).getUTCDate()) throw new Error('Islom.uz jadvali to‘liq emas');
  return days;
}

export async function fetchPrayerMonth(state, date, fetcher = fetch) {
  const [latitude, longitude] = coordsFor(state);
  const year = date.getUTCFullYear(), month = date.getUTCMonth() + 1;
  // The public Islom.uz page contains the current calendar year. Check its
  // weekday labels before using it so a future January cannot reuse old dates.
  if (officialCities[state.city] && year === new Date(Date.now()+5*3600000).getUTCFullYear()) {
    try {
      const official = await fetcher(`https://old.islom.uz/vaqtlar/${officialCities[state.city]}/${month}`);
      if (official.ok) return { days: parseIslomMonth(await official.text(), year, month), source: PRAYER_SOURCE };
    } catch { /* Keep the alternate source clearly labeled. */ }
  }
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
  return { days, source: 'AlAdhan API · hisoblangan vaqt' };
}
