// QuranEnc returns Arabic text and the named Uzbek translation together.
// Keep returned text intact; never synthesize a verse when the API is unavailable.
import bundledSurahNames from './surah-names.js';
export const QURAN_API = 'https://quranenc.com/api/v1';
export const AUDIO_API = 'https://api.alquran.cloud/v1';
export const RECITER = 'Mishari Rashid Alafasy';
export const TRANSLATION_KEY = 'uzbek_rwwad';
export const TRANSLATION_SOURCE = 'QuranEnc — «Ruvvodut tarjama» markazi, o‘zbekcha ma’no tarjimasi';
export const DISCLAIMER = 'Bu tasodifiy tanlangan oyat; shaxsiy hayotiy yoki diniy masalalarda aniq yechim uchun ishonchli manbalar va ilm ahliga murojaat qiling.';

import {extra} from './topics.js';
export const reflections = [
  { sura: 94, aya: 5, topic: 'sabr', text: 'Oyat qiyinchilik bilan birga yengillik ham zikr etilishini eslatadi. Uni muayyan vaziyat qachon va qanday yakunlanishi haqida va’da sifatida tushunmasdan, sabr ustida mulohaza qilish mumkin.' },
  { sura: 13, aya: 28, topic: 'xotirjamlik', text: 'Oyat Allohni eslash va qalb xotirjamligi orasidagi bog‘liqlikka e’tibor qaratadi. Bu umumiy ma’no insonni shoshmasdan, o‘z holati ustida mulohaza qilishga undashi mumkin.' },
  { sura: 39, aya: 53, topic: 'umid', text: 'Oyat Allohning rahmatidan umid uzmaslik mavzusini yoritadi. Uni har bir shaxsiy vaziyatga tayyor hukm sifatida qo‘llamasdan, umid va tavba haqida o‘ylash mumkin.' }
  ,...extra
];

export function orderedSurahs(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Sura ro‘yxati yaroqsiz');
  const surahs = Object.entries(data).filter(([key, value]) => /^(?:[1-9]|[1-9]\d|1[01]\d|11[0-4])$/.test(key) && typeof value === 'string' && value.trim()).map(([key, name]) => ({ number: Number(key), name }));
  surahs.sort((a, b) => a.number - b.number);
  if (surahs.length !== 114 || surahs.some((s, i) => s.number !== i + 1)) throw new Error('114 ta sura olinmadi');
  return surahs;
}
export const offlineSurahNames = orderedSurahs(bundledSurahNames);
export function verifiedVerse(raw, sura, aya) {
  if (!raw || Number(raw.sura) !== sura || Number(raw.aya) !== aya || !raw.arabic_text || !raw.translation) throw new Error('Oyat ma’lumoti yaroqsiz');
  return { sura, aya, arabic: raw.arabic_text, translation: raw.translation, footnotes: raw.footnotes || '' };
}
export function verifiedSura(data, number) {
  if (!Array.isArray(data) || !data.length) throw new Error('Sura ma’lumoti yaroqsiz');
  return data.map((verse, i) => verifiedVerse(verse, number, i + 1));
}
export function selectReflection(previous = null, random = Math.random, topic, history = []) {
  const pool=reflections.filter(x=>!topic||x.topic===topic);
  const rank=x=>history.indexOf(x.sura+':'+x.aya);
  const available=pool.filter(x=>x!==previous);
  const unseen=available.filter(x=>rank(x)<0);
  const oldest=Math.max(...available.map(rank));
  const candidates=unseen.length ? unseen : available.filter(x=>rank(x)===oldest);
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
}
export function reflectionText(item, situation = '') {
  return item.text + (situation.trim() ? ` Siz yozgan holatni ${item.topic} mavzusi bilan faqat mulohaza darajasida bog‘lash mumkin; oyat vaziyatingiz uchun qat’iy javob emas.` : '');
}
export async function getSurahNames(fetcher = fetch) {
  const response = await fetcher(`${QURAN_API}/translations/sowar_names?iso_code=uz`);
  if (!response.ok) throw new Error('Sura nomlari olinmadi');
  return orderedSurahs(await response.json());
}
export async function getSura(number, fetcher = fetch) {
  if (!Number.isInteger(number) || number < 1 || number > 114) throw new Error('Sura raqami yaroqsiz');
  const response = await fetcher(`${QURAN_API}/translation/sura/${TRANSLATION_KEY}/${number}`);
  if (!response.ok) throw new Error('Sura olinmadi');
  return verifiedSura((await response.json()).result, number);
}
export async function getAyah(sura, aya, fetcher = fetch) {
  if (![sura, aya].every(Number.isInteger) || sura < 1 || sura > 114 || aya < 1) throw new Error('Oyat raqami yaroqsiz');
  const response = await fetcher(`${QURAN_API}/translation/aya/${TRANSLATION_KEY}/${sura}/${aya}`);
  if (!response.ok) throw new Error('Oyat olinmadi');
  return verifiedVerse((await response.json()).result, sura, aya);
}
export async function getSuraAudio(number, fetcher = fetch) {
  if (!Number.isInteger(number) || number < 1 || number > 114) throw new Error('Sura raqami yaroqsiz');
  const response = await fetcher(`${AUDIO_API}/surah/${number}/ar.alafasy`);
  if (!response.ok) throw new Error('Tilovat olinmadi');
  const body = await response.json();
  if (body.code !== 200 || Number(body.data?.number) !== number || !Array.isArray(body.data.ayahs)) throw new Error('Tilovat javobi yaroqsiz');
  return Object.fromEntries(body.data.ayahs.map(item => {
    if (!Number.isInteger(item.numberInSurah) || !/^https:\/\//.test(item.audio || '')) throw new Error('Tilovat manzili yaroqsiz');
    return [item.numberInSurah, item.audio];
  }));
}
