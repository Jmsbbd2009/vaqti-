import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DISCLAIMER, getAyah, getSura, getSurahNames, reflectionText, selectReflection, TRANSLATION_SOURCE } from './quran.js';

const NAME_CACHE = 'quran-surah-names-v1';
const verseCache = number => `quran-sura-${number}-uzbek-rwwad-v1`;

export default function QuranPanel({ s, c, button }) {
  const [names, setNames] = useState([]), [selected, setSelected] = useState(null);
  const [verses, setVerses] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(false);
  const [situation, setSituation] = useState(''), [reflection, setReflection] = useState(null), [ayah, setAyah] = useState(null), [ayahLoading, setAyahLoading] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(NAME_CACHE).then(cached => {
      if (cached && active) setNames(JSON.parse(cached));
    }).catch(() => {}).finally(() => getSurahNames().then(data => {
      if (active) setNames(data);
      AsyncStorage.setItem(NAME_CACHE, JSON.stringify(data)).catch(() => {});
    }).catch(() => { if (active) setError('Suralar ro‘yxati uchun internet kerak. Ulanib qayta urinib ko‘ring.'); }));
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    setVerses([]); setLoading(true); setError('');
    AsyncStorage.getItem(verseCache(selected)).then(cached => {
      if (cached && active) setVerses(JSON.parse(cached));
      return getSura(selected);
    }).then(data => {
      if (active) setVerses(data);
      return AsyncStorage.setItem(verseCache(selected), JSON.stringify(data));
    }).catch(() => { if (active) setError('Sura yuklanmadi. Internetni tekshiring yoki avval ochilgan surani tanlang.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selected]);
  async function randomAyah() {
    const item = selectReflection(reflection);
    setAyah(null); setAyahLoading(true); setError('');
    try {
      const verse = await getAyah(item.sura, item.aya);
      setReflection(item); setAyah(verse);
    } catch { setError('Oyatni tekshirilgan manbadan olib bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.'); }
    finally { setAyahLoading(false); }
  }
  const nameFor = number => names.find(x => x.number === number)?.name || `${number}-sura`;
  const sourceLink = sura => Linking.openURL(`https://quranenc.com/uz/browse/uzbek_rwwad/${sura}`);
  const verseCard = (verse, isReflection = false) => <View key={`${verse.sura}:${verse.aya}`} style={s.card}>
    <Text style={s.settingLabel}>Manba: {nameFor(verse.sura)} surasi, {verse.sura}:{verse.aya}</Text>
    <Text style={s.small}>Arabcha matn:</Text><Text style={s.arabic}>{verse.arabic}</Text>
    <Text style={s.small}>O‘zbekcha ma’no tarjimasi: {TRANSLATION_SOURCE}</Text>
    <Text style={s.body}>{verse.translation}</Text>
    {!!verse.footnotes && <Text style={s.small}>{verse.footnotes}</Text>}
    {isReflection && <><Text style={s.settingLabel}>Qisqa mulohaza / xulosa:</Text><Text style={s.body}>{reflectionText(reflection, situation)}</Text></>}
    <Pressable accessibilityRole="link" onPress={() => sourceLink(verse.sura)}><Text style={{ color: c.green, fontWeight: '700', paddingVertical: 8 }}>QuranEnc manbasida ko‘rish ↗</Text></Pressable>
    {isReflection && <Text style={s.small}>{DISCLAIMER}</Text>}
  </View>;
  return <>
    <View style={s.card}><Text style={s.h2}>Oyat ustida mulohaza</Text><Text style={s.small}>Tanlangan oyatlar to‘plamidan tasodifiy oyat olinadi. Bu fol yoki bashorat emas.</Text>
      <TextInput accessibilityLabel="Holatingiz (ixtiyoriy)" value={situation} onChangeText={setSituation} placeholder="Holatingizni yozing (ixtiyoriy)" placeholderTextColor={c.muted} multiline maxLength={500} style={[s.input, { minHeight: 72, textAlignVertical: 'top', paddingVertical: 10 }]} />
      {button('Tasodifiy oyatni ko‘rish', randomAyah)}
      {ayahLoading && <ActivityIndicator color={c.green} />}
    </View>
    {ayah && verseCard(ayah, true)}
    {!ayah && <Text style={s.small}>{DISCLAIMER}</Text>}
    <Text style={s.h2}>Suralar — Qur’on tartibida</Text>
    {names.length ? <><Text style={s.small}>1–114 suralar raqami bo‘yicha ketma-ket joylangan. Surani tanlang.</Text><View style={s.card}>{names.map(item => <Pressable key={item.number} onPress={() => setSelected(item.number)} style={[s.cityRow, selected === item.number && s.activeRow]}><Text style={s.settingLabel}>{item.number}. {item.name}</Text></Pressable>)}</View></> : button('Suralarni yuklash', () => getSurahNames().then(setNames).catch(() => setError('Suralar ro‘yxati olinmadi.')), true)}
    {loading && <ActivityIndicator color={c.green} />}
    {!!error && <Text style={[s.small, { color: '#A3332A' }]}>{error}</Text>}
    {selected && <Text style={s.h2}>{selected}. {nameFor(selected)}</Text>}
    {verses.map(verse => verseCard(verse))}
    <Text style={s.small}>Matn va tarjima: QuranEnc, «Ruvvodut tarjama» markazi. Suralar va oyatlar API’dan aynan olingan shaklda ko‘rsatiladi.</Text>
  </>;
}
