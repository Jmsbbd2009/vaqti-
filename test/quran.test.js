import test from 'node:test';
import assert from 'node:assert/strict';
import { DISCLAIMER, getAyah, getSura, getSuraAudio, offlineSurahNames, orderedSurahs, reflectionText, reflections, selectReflection, verifiedVerse } from '../src/quran.js';

test('suralar API ro‘yxati Qur’on tartibida va to‘liq bo‘ladi', () => {
  const reverse = Object.fromEntries(Array.from({ length: 114 }, (_, i) => [114 - i, `Sura ${114 - i}`]));
  const names = orderedSurahs(reverse);
  assert.deepEqual([names[0].number, names.at(-1).number], [1, 114]);
  assert.ok(names.every((item, i) => item.number === i + 1));
  assert.throws(() => orderedSurahs({ '1': 'Fotiha' }));
  assert.equal(offlineSurahNames.length, 114);
});

test('erkak qori audiosi oyat raqami va HTTPS manzili bilan tekshiriladi', async () => {
  const audio = await getSuraAudio(1, async url => {
    assert.match(url, /surah\/1\/ar\.alafasy$/);
    return { ok: true, json: async () => ({ code: 200, data: { number: 1, ayahs: [{ numberInSurah: 1, audio: 'https://cdn.islamic.network/1.mp3' }] } }) };
  });
  assert.equal(audio[1], 'https://cdn.islamic.network/1.mp3');
  await assert.rejects(getSuraAudio(115, async () => ({ ok: true })));
});

test('API oyati tekshiriladi va matni o‘zgartirilmaydi', async () => {
  const raw = { sura: '94', aya: '5', arabic_text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', translation: 'Manba matni [1]', footnotes: '[1] Izoh' };
  const fetcher = async url => {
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
  assert.ok(reflections.length >= 28);
  assert.equal(reflectionText(first).split('. ').length, 2);
  assert.match(reflectionText(first, 'qiyinchilik'), /qat’iy javob emas/);
  assert.match(DISCLAIMER, /tasodifiy tanlangan oyat/);
});

import {findTopic} from '../src/topics.js';
test('mavzu, tarix va takrorsiz tanlash',()=>{
 for(const word of ['Mag‘zunlik','МАҲЗУН','qaygʻu'])assert.equal(findTopic(word),'taskin');
 for(const topic of [undefined,...new Set(reflections.map(x=>x.topic))]){
   const history=[];
   const n=reflections.filter(x=>!topic||x.topic===topic).length;
   for(let i=0;i<n;i++){
     const x=selectReflection(null,()=>0,topic,history);
     if(topic)assert.equal(x.topic,topic);
     history.unshift(x.sura+':'+x.aya);
   }
   assert.equal(new Set(history).size,n);
 }
});

import {readFileSync} from 'node:fs';
test('offline oyatlar va o‘qilish raqamlari',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../src/'+name+'.json',import.meta.url),'utf8'));
 const verses=read('verses'),reading=read('readings');
 assert.equal(Object.keys(reading).length,6236);
 for(const {sura,aya} of reflections){
   const id=sura+':'+aya;
   assert.ok(verifiedVerse(verses[id],sura,aya).translation);
   assert.ok(reading[id]);
 }
});
