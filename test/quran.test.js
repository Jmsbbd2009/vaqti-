import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCLAIMER,
  getAyah,
  getSura,
  orderedSurahs,
  reflectionText,
  reflections,
  selectReflection,
  verifiedVerse,
} from '../src/quran.js';

test('suralar API ro‘yxati Qur’on tartibida va to‘liq bo‘ladi', () => {
  const reverse = Object.fromEntries(
    Array.from({ length: 114 }, (_, i) => [114 - i, `Sura ${114 - i}`]),
  );
  const names = orderedSurahs(reverse);
  assert.deepEqual([names[0].number, names.at(-1).number], [1, 114]);
  assert.ok(names.every((item, i) => item.number === i + 1));
  assert.throws(() => orderedSurahs({ 1: 'Fotiha' }));
});

test('API oyati tekshiriladi va matni o‘zgartirilmaydi', async () => {
  const raw = {
    sura: '94',
    aya: '5',
    arabic_text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
    translation: 'Manba matni [1]',
    footnotes: '[1] Izoh',
  };
  const fetcher = async (url) => {
    assert.match(url, /uzbek_rwwad\/94\/5$/);
    return { ok: true, json: async () => ({ result: raw }) };
  };
  const verse = await getAyah(94, 5, fetcher);
  assert.equal(verse.arabic, raw.arabic_text);
  assert.equal(verse.translation, raw.translation);
  assert.equal(verse.footnotes, raw.footnotes);
  assert.throws(() => verifiedVerse(raw, 94, 6));
  await assert.rejects(getSura(115, fetcher));
  await assert.rejects(getAyah(94, 6, fetcher));
});

test('mulohaza tasodifiy bo‘lib, hukm chiqarmaydi', () => {
  const first = selectReflection(null, () => 0);
  const second = selectReflection(first, () => 0);
  assert.notDeepEqual(first, second);
  assert.equal(reflections.length, 3);
  assert.equal(reflectionText(first).split('. ').length, 2);
  assert.match(reflectionText(first, 'qiyinchilik'), /qat’iy javob emas/);
  assert.match(DISCLAIMER, /tasodifiy tanlangan oyat/);
});

import { catalog, offlineSurahs, parseJump, searchSurahs, getSurahNames } from '../src/quran.js';
import surahs from '../src/surah-list.json' with { type: 'json' };
import offline from '../src/verses.json' with { type: 'json' };
import { duas } from '../src/duas.js';

test('Al Quran Cloud: 114 ta sura, 6236 oyat va to‘g‘ri tartib', async () => {
  const list = await getSurahNames(async (url) => {
    assert.equal(url, 'https://api.alquran.cloud/v1/surah');
    return { ok: true, json: async () => ({ data: surahs.slice().reverse() }) };
  });
  assert.deepEqual(list, offlineSurahs);
  assert.equal(
    list.reduce((total, s) => total + s.numberOfAyahs, 0),
    6236,
  );
  assert.throws(() => catalog(surahs.slice(1)));
});
test('Sura nomi va aniq oyatga o‘tish', () => {
  for (const query of ['Baqara', 'Бақара', '2', 'al-baqara', 'البقرة'])
    assert.equal(searchSurahs(offlineSurahs, query)[0].number, 2);
  assert.deepEqual(parseJump('2:255'), { sura: 2, aya: 255 });
  for (const v of ['0:1', '1:8', '114:7', '115:1', '2:0', '1:']) assert.equal(parseJump(v), null);
});
test('Oflayn duolar manbali, oyatlar tekshirilgan va raqamlari mos', () => {
  assert.ok(duas.every((d) => d.arabic && d.source && d.meaning && d.id));
  for (const [key, v] of Object.entries(offline)) {
    const pair = parseJump(key);
    assert.ok(pair);
    assert.equal(verifiedVerse(v, pair.sura, pair.aya).arabic, v.arabic_text);
  }
});
