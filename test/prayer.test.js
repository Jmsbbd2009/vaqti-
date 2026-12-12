import test from 'node:test';
import assert from 'node:assert/strict';
import { prayerTimes, qiblaBearing, nextPrayer, minuteLabel, cities } from '../src/prayer.js';

test('Toshkentdagi qish kunidagi vaqtlar tartibi va qibla', () => {
  const date = new Date(Date.UTC(2026, 11, 12));
  const t = prayerTimes(date, ...cities.Toshkent);
  const values = Object.values(t);
  assert.ok(values.every((v, i) => i === 0 || v > values[i-1]));
  assert.ok(t.Bomdod > 330 && t.Bomdod < 410);
  assert.ok(t.Shom > 990 && t.Shom < 1060);
  assert.ok(qiblaBearing(...cities.Toshkent) > 235 && qiblaBearing(...cities.Toshkent) < 245);
  assert.equal(minuteLabel(738), '12:18');
});

test('keyingi namoz ertangi bomdodga o‘tadi', () => {
  const t = prayerTimes(new Date(Date.UTC(2026, 11, 12)), ...cities.Toshkent);
  const next = prayerTimes(new Date(Date.UTC(2026, 11, 13)), ...cities.Toshkent);
  assert.equal(nextPrayer(t, next, 1200).name, 'Bomdod');
  assert.equal(nextPrayer(t, next, 900).name, 'Asr');
});

test('barcha shaharlarda yil davomida namozlar tartibli hisoblanadi', () => {
  for (const coords of Object.values(cities)) {
    for (let day = 0; day < 365; day++) {
      const t = prayerTimes(new Date(Date.UTC(2027, 0, 1 + day)), ...coords);
      const values = Object.values(t);
      assert.ok(values.every((v, i) => Number.isFinite(v) && (i === 0 || v > values[i-1])));
    }
  }
});
