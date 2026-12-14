import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPrayerMonth, parseTimings, parseIslomMonth } from '../src/livePrayer.js';
import { readFileSync } from 'node:fs';
const officialHtml = readFileSync(new URL('./fixtures/islom-dec-2026.html', import.meta.url), 'utf8');

test('Islom.uz Toshkent 2026-yil dekabr jadvali aniq o‘qiladi', async () => {
  const days = parseIslomMonth(officialHtml, 2026, 12);
  assert.equal(days['2026-12-13'].Bomdod, 6 * 60 + 14);
  assert.equal(days['2026-12-13'].Asr, 15 * 60 + 13);
  assert.equal(Object.keys(days).length, 31);
  assert.throws(() => parseIslomMonth(officialHtml, 2027, 12), /mos kelmadi/);
  if(new Date().getFullYear()!==2026)return;
  const result = await fetchPrayerMonth(defaults, new Date(Date.UTC(2026, 11, 1)), async url => {
    assert.match(url, /old\.islom\.uz\/vaqtlar\/27\/12/);
    return { ok: true, text: async () => officialHtml };
  });
  assert.equal(result.source, 'Islom.uz jadvali');
  assert.deepEqual(result.days, days);
});
import { defaults } from '../src/state.js';

test('AlAdhan taqvimini tekshiradi va UTC+5 vaqtlarini daqiqaga aylantiradi', async () => {
  const day = { meta: { timezone: 'Asia/Tashkent' }, date: { gregorian: { date: '01-12-2026' } }, timings: { Fajr: '05:51 (+05)', Sunrise: '07:34 (+05)', Dhuhr: '12:16 (+05)', Asr: '15:12 (+05)', Maghrib: '16:53 (+05)', Isha: '18:27 (+05)' } };
  const data = Array.from({ length: 31 }, (_, i) => ({ ...day, date: { gregorian: { date: `${String(i + 1).padStart(2, '0')}-12-2026` } } }));
  const result = await fetchPrayerMonth(defaults, new Date(Date.UTC(2026, 11, 1)), async url => {
    if (url.includes('old.islom.uz')) return { ok: false };
    assert.match(url, /calendar\/2026\/12\?/);
    assert.match(url, /school=1/);
    return { ok: true, json: async () => ({ code: 200, data }) };
  });
  assert.equal(result.days['2026-12-01'].Bomdod, 351);
  assert.equal(result.days['2026-12-31'].Xufton, 1107);
  assert.match(result.source, /AlAdhan/);
  assert.throws(() => parseTimings({ ...day.timings, Fajr: '25:99' }));
});
