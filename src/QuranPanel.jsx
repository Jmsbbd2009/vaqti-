import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Linking,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DISCLAIMER,
  getAyah,
  getSura,
  getSurahNames,
  offlineSurahs,
  parseJump,
  reflectionText,
  searchSurahs,
  selectReflection,
  TRANSLATION_SOURCE,
  verifiedVerse,
} from './quran.js';
import { uzbekLatin } from './uzbekLatin.js';
import local from './verses.json';

const PAGE_SIZE = 10;
const cacheKey = (sura, aya) =>
  aya ? 'quran-aya-' + sura + '-' + aya + '-rwwad-v1' : 'quran-sura-' + sura + '-uzbek-rwwad-v1';
async function timedFetch(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14000);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
async function saved(sura, aya) {
  const key = sura + ':' + aya;
  if (aya && local[key]) return [verifiedVerse(local[key], sura, aya)];
  const read = async (a) => {
    try {
      const rows = JSON.parse((await AsyncStorage.getItem(cacheKey(sura, a))) || 'null');
      if (!Array.isArray(rows) || rows.length !== (a ? 1 : offlineSurahs[sura - 1].numberOfAyahs))
        return [];
      if (rows.some((r, i) => r.sura !== sura || r.aya !== (a || i + 1) || !r.arabic || !r.translation))
        return [];
      return rows;
    } catch {
      return [];
    }
  };
  const rows = await read(aya);
  if (aya && !rows.length) return (await read(null)).slice(aya - 1, aya);
  return rows;
}
export default function QuranPanel({ s, c, button, onNavigate }) {
  const [names, setNames] = useState(offlineSurahs);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState(null);
  const [verses, setVerses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [error, setError] = useState('');
  const [latin, setLatin] = useState(true);
  const [situation, setSituation] = useState('');
  const [reflection, setReflection] = useState(null);
  const [showReflection, setShowReflection] = useState(false);
  const [ayah, setAyah] = useState(null);
  const [ayahLoading, setAyahLoading] = useState(false);
  const jump = parseJump(query);
  const matches = jump ? [names[jump.sura - 1]] : searchSurahs(names, query);
  useEffect(() => {
    let alive = true;
    getSurahNames(timedFetch)
      .then((data) => {
        if (alive) setNames(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!selection) return;
    let live = true;
    const { sura, aya } = selection;
    async function read() {
      const previous = await saved(sura, aya);
      if (!live) return;
      if (previous.length) {
        setVerses(previous);
        setLoading(false);
      }
      try {
        const rows = aya ? [await getAyah(sura, aya, timedFetch)] : await getSura(sura, timedFetch);
        if (live) setVerses(rows);
        await AsyncStorage.setItem(cacheKey(sura, aya), JSON.stringify(rows)).catch(() => {});
      } catch {
        if (live)
          setError(
            previous.length
              ? 'Saqlangan matn ko‘rsatilmoqda.'
              : 'Matn yuklanmadi. Internetni tekshiring.',
          );
      } finally {
        if (live) setLoading(false);
      }
    }
    read();
    return () => {
      live = false;
    };
  }, [selection]);
  function navigate(sura, aya = null, offset = 0) {
    Keyboard.dismiss();
    setSelection(sura ? { sura, aya } : null);
    setError('');
    setLoading(Boolean(sura));
    setPage(offset);
    setVerses([]);
    onNavigate();
  }
  async function randomAyah() {
    const item = selectReflection(reflection);
    setAyah(null);
    setReflection(item);
    setAyahLoading(true);
    setError('');
    try {
      const cached = await saved(item.sura, item.aya);
      setAyah(cached[0] || (await getAyah(item.sura, item.aya, timedFetch)));
    } catch {
      setError('Oyat manbasiga ulanib bo‘lmadi.');
    } finally {
      setAyahLoading(false);
    }
  }
  const renderVerse = (v, reflect = false) => (
    <View key={v.sura + ':' + v.aya} style={s.card}>
      <Text style={s.settingLabel}>
        Manba: {names[v.sura - 1].name} surasi, {v.sura}:{v.aya}
      </Text>
      <Text style={s.small}>Arabcha matn</Text>
      <Text selectable style={s.arabic}>
        {v.arabic}
      </Text>
      <Text style={s.small}>O‘zbekcha ma’no tarjimasi · {TRANSLATION_SOURCE}</Text>
      <Text selectable style={s.body}>
        {latin ? uzbekLatin(v.translation) : v.translation}
      </Text>
      {!!v.footnotes && <Text style={s.small}>{latin ? uzbekLatin(v.footnotes) : v.footnotes}</Text>}
      <Pressable
        accessibilityRole="link"
        onPress={() =>
          Linking.openURL('https://quranenc.com/uz/browse/uzbek_rwwad/' + v.sura + '#' + v.aya).catch(
            () => Alert.alert('Havola ochilmadi'),
          )
        }
      >
        <Text style={{ color: c.accent, fontWeight: '600', paddingVertical: 9 }}>QuranEnc ↗</Text>
      </Pressable>
      {reflect && (
        <>
          <Text style={s.settingLabel}>Qisqa mulohaza</Text>
          <Text style={s.body}>{reflectionText(reflection, situation)}</Text>
          <Text style={s.small}>{DISCLAIMER}</Text>
        </>
      )}
    </View>
  );
  if (selection) {
    const { sura, aya } = selection;
    return (
      <>
        <View style={s.wrap}>
          {button('‹ Suralar', () => navigate(null), true)}
          {button(latin ? 'Kirill yozuvi' : 'Lotin yozuvi', () => setLatin(!latin), true)}
        </View>
        <Text style={s.h2}>
          {sura}. {names[sura - 1].name}
          {aya ? ' · ' + aya + '-oyat' : ''}
        </Text>
        {latin && <Text style={s.small}>Tarjima kirilldan lotin yozuviga o‘girildi.</Text>}
        {loading && <ActivityIndicator color={c.accent} />}
        {!!error && <Text style={s.body}>{error}</Text>}
        {!!error && button('Qayta urinish', () => navigate(sura, aya, page), true)}
        {verses.slice(page, page + PAGE_SIZE).map((v) => renderVerse(v))}
        {aya ? (
          button('To‘liq surani ochish', () =>
            navigate(sura, null, Math.floor((aya - 1) / PAGE_SIZE) * PAGE_SIZE),
          )
        ) : (
          <View style={s.wrap}>
            {page > 0 &&
              button(
                '‹ Oldingi oyatlar',
                () => {
                  setPage(page - PAGE_SIZE);
                  onNavigate();
                },
                true,
              )}
            {page + PAGE_SIZE < verses.length &&
              button('Keyingi oyatlar ›', () => {
                setPage(page + PAGE_SIZE);
                onNavigate();
              })}
          </View>
        )}
      </>
    );
  }
  return (
    <>
      <TextInput
        accessibilityLabel="Sura yoki oyatni qidirish"
        value={query}
        onChangeText={setQuery}
        placeholder="Sura nomi, raqami yoki 2:255"
        placeholderTextColor={c.muted}
        style={s.input}
        returnKeyType="go"
        autoCorrect={false}
        onSubmitEditing={() => {
          if (matches.length) navigate(matches[0].number, jump?.aya);
        }}
      />
      {!query &&
        button(
          showReflection ? 'Mulohazani yopish' : 'Oyat ustida mulohaza',
          () => setShowReflection(!showReflection),
          true,
        )}
      {!query && showReflection && (
        <>
          <View style={s.card}>
            <Text style={s.small}>Tanlov tasodifiy. Bu fol yoki bashorat emas.</Text>
            <TextInput
              accessibilityLabel="Holatingiz"
              value={situation}
              editable={!ayahLoading}
              onChangeText={(v) => {
                setSituation(v);
                setAyah(null);
              }}
              multiline
              maxLength={500}
              placeholder="Holatingiz (ixtiyoriy)"
              placeholderTextColor={c.muted}
              style={[s.input, { minHeight: 72 }]}
            />
            {ayahLoading ? <ActivityIndicator /> : button('Tasodifiy oyatni ko‘rish', randomAyah)}
            {!!error && <Text style={s.body}>{error}</Text>}
          </View>
          {ayah && renderVerse(ayah, true)}
        </>
      )}
      <Text style={s.small}>
        {matches.length
          ? matches.length + ' ta sura · Qur’on tartibida'
          : 'Natija topilmadi. Sura va oyat raqamini tekshiring.'}
      </Text>
      <View style={s.card}>
        {matches.map((r) => (
          <Pressable
            key={r.number}
            accessibilityRole="button"
            onPress={() => navigate(r.number, jump?.aya)}
            style={s.cityRow}
          >
            <View style={{ flex: 1 }}>
              <Text style={s.settingLabel}>
                {r.number}. {r.name}
              </Text>
              <Text style={s.small}>
                {jump ? jump.aya + '-oyatga o‘tish' : r.numberOfAyahs + ' oyat'}
              </Text>
            </View>
            <Text style={[s.body, { fontSize: 18, color: c.accent }]}>{r.arabic}</Text>
          </Pressable>
        ))}
        {!matches.length && button('Qidiruvni tozalash', () => setQuery(''), true)}
      </View>
    </>
  );
}
