import surahNames from './surah-names.js';
import { uzbekLatin } from './uzbekLatin.js';
import localSurahs from './surah-list.json' with { type: 'json' };
// QuranEnc returns Arabic text and the named Uzbek translation together.
// Keep returned text intact; never synthesize a verse when the API is unavailable.
export const QURAN_API = 'https://quranenc.com/api/v1';
export const TRANSLATION_KEY = 'uzbek_rwwad';
export const TRANSLATION_SOURCE = 'QuranEnc — «Ruvvodut tarjama» markazi, o‘zbekcha ma’no tarjimasi';
export const DISCLAIMER =
  'Bu tasodifiy tanlangan oyat; shaxsiy hayotiy yoki diniy masalalarda aniq yechim uchun ishonchli manbalar va ilm ahliga murojaat qiling.';

export const reflections = [
  {
    sura: 94,
    aya: 5,
    topic: 'sabr',
    text: 'Oyat qiyinchilik bilan birga yengillik ham zikr etilishini eslatadi. Uni muayyan vaziyat qachon va qanday yakunlanishi haqida va’da sifatida tushunmasdan, sabr ustida mulohaza qilish mumkin.',
  },
  {
    sura: 13,
    aya: 28,
    topic: 'xotirjamlik',
    text: 'Oyat Allohni eslash va qalb xotirjamligi orasidagi bog‘liqlikka e’tibor qaratadi. Bu umumiy ma’no insonni shoshmasdan, o‘z holati ustida mulohaza qilishga undashi mumkin.',
  },
  {
    sura: 39,
    aya: 53,
    topic: 'umid',
    text: 'Oyat Allohning rahmatidan umid uzmaslik mavzusini yoritadi. Uni har bir shaxsiy vaziyatga tayyor hukm sifatida qo‘llamasdan, umid va tavba haqida o‘ylash mumkin.',
  },
];

export function orderedSurahs(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Sura ro‘yxati yaroqsiz');
  const surahs = Object.entries(data)
    .filter(
      ([key, value]) =>
        /^(?:[1-9]|[1-9]\d|1[01]\d|11[0-4])$/.test(key) && typeof value === 'string' && value.trim(),
    )
    .map(([key, name]) => ({ number: Number(key), name }));
  surahs.sort((a, b) => a.number - b.number);
  if (surahs.length !== 114 || surahs.some((s, i) => s.number !== i + 1))
    throw new Error('114 ta sura olinmadi');
  return surahs;
}
export function verifiedVerse(raw, sura, aya) {
  if (
    !raw ||
    Number(raw.sura) !== sura ||
    Number(raw.aya) !== aya ||
    !raw.arabic_text ||
    !raw.translation
  )
    throw new Error('Oyat ma’lumoti yaroqsiz');
  return {
    sura,
    aya,
    arabic: raw.arabic_text,
    translation: raw.translation,
    footnotes: raw.footnotes || '',
  };
}
export function verifiedSura(data, number) {
  if (!Array.isArray(data) || !data.length) throw new Error('Sura ma’lumoti yaroqsiz');
  return data.map((verse, i) => verifiedVerse(verse, number, i + 1));
}
export function selectReflection(previous = null, random = Math.random) {
  const candidates = reflections.filter((x) => x !== previous);
  return candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
}
export function reflectionText(item, situation = '') {
  return (
    item.text +
    (situation.trim()
      ? ` Siz yozgan holatni ${item.topic} mavzusi bilan faqat mulohaza darajasida bog‘lash mumkin; oyat vaziyatingiz uchun qat’iy javob emas.`
      : '')
  );
}
export function catalog(rows) {
  if (!Array.isArray(rows) || rows.length !== 114) throw Error('Sura ro‘yxati yaroqsiz');
  return rows
    .slice()
    .sort((a, b) => a.number - b.number)
    .map((r, i) => {
      if (r.number !== i + 1 || !r.name || r.numberOfAyahs !== localSurahs[i].numberOfAyahs)
        throw Error('Sura ma’lumoti yaroqsiz');
      return {
        number: r.number,
        name: uzbekLatin(surahNames[r.number]),
        arabic: r.name,
        english: r.englishName,
        numberOfAyahs: r.numberOfAyahs,
      };
    });
}
export const offlineSurahs = catalog(localSurahs);
export async function getSurahNames(fetcher = fetch) {
  const response = await fetcher('https://api.alquran.cloud/v1/surah');
  if (!response.ok) throw Error('Suralar olinmadi');
  return catalog((await response.json()).data);
}
const simplify = (value) =>
  uzbekLatin(value)
    .toLowerCase()
    .replace(/[’'ʻ‘ʼ -]|[ً-ٰٟ]/gu, '')
    .replace(/ٱ/g, 'ا');
export function searchSurahs(rows, query) {
  const text = query.trim();
  if (!text) return rows;
  if (/^\d+$/.test(text)) return rows.filter((r) => r.number === Number(text));
  const term = simplify(text);
  return rows.filter((r) => [r.name, r.arabic, r.english].some((v) => simplify(v).includes(term)));
}
export function parseJump(query) {
  const parts = /^([0-9]{1,3})\s*:\s*([0-9]{1,3})$/.exec(query.trim());
  if (!parts) return null;
  const sura = Number(parts[1]),
    aya = Number(parts[2]);
  return aya >= 1 && aya <= offlineSurahs[sura - 1]?.numberOfAyahs ? { sura, aya } : null;
}
export async function getSura(number, fetcher = fetch) {
  if (!Number.isInteger(number) || number < 1 || number > 114) throw new Error('Sura raqami yaroqsiz');
  const response = await fetcher(`${QURAN_API}/translation/sura/${TRANSLATION_KEY}/${number}`);
  if (!response.ok) throw new Error('Sura olinmadi');
  const verses = verifiedSura((await response.json()).result, number);
  if (verses.length !== offlineSurahs[number - 1].numberOfAyahs) throw Error('Sura to‘liq emas');
  return verses;
}
export async function getAyah(sura, aya, fetcher = fetch) {
  if (![sura, aya].every(Number.isInteger) || sura < 1 || sura > 114 || aya < 1)
    throw new Error('Oyat raqami yaroqsiz');
  const response = await fetcher(`${QURAN_API}/translation/aya/${TRANSLATION_KEY}/${sura}/${aya}`);
  if (!response.ok) throw new Error('Oyat olinmadi');
  return verifiedVerse((await response.json()).result, sura, aya);
}
