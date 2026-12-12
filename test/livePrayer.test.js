import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchPrayerMonth, parseTimings } from '../src/livePrayer.js';
import { defaults } from '../src/state.js';

test('AlAdhan taqvimini tekshiradi va UTC+5 vaqtlarini daqiqaga aylantiradi', async () => {
  const day = { meta: { timezone: 'Asia/Tashkent' }, date: { gregorian: { date: '01-12-2026' } }, timings: { Fajr: '05:51 (+05)', Sunrise: '07:34 (+05)', Dhuhr: '12:16 (+05)', Asr: '15:12 (+05)', Maghrib: '16:53 (+05)', Isha: '18:27 (+05)' } };
  const data = Array.from({ length: 31 }, (_, i) => ({ ...day, date: { gregorian: { date: `${String(i + 1).padStart(2, '0')}-12-2026` } } }));
  const days = await fetchPrayerMonth(defaults, new Date(Date.UTC(2026, 11, 1)), async url => {
    assert.match(url, /calendar\/2026\/12\?/);
    assert.match(url, /school=1/);
    return { ok: true, json: async () => ({ code: 200, data }) };
  });
  assert.equal(days['2026-12-01'].Bomdod, 351);
  assert.equal(days['2026-12-31'].Xufton, 1107);
  assert.throws(() => parseTimings({ ...day.timings, Fajr: '25:99' }));
});
