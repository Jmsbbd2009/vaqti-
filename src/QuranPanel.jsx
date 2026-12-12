import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { DISCLAIMER, getAyah, getSura, getSuraAudio, getSurahNames, offlineSurahNames, RECITER, reflectionText, selectReflection, TRANSLATION_SOURCE } from './quran.js';

const verseCache = number => `quran-sura-${number}-uzbek-rwwad-v1`;

export default function QuranPanel({ s, c, button }) {
  const [names, setNames] = useState(offlineSurahNames), [selected, setSelected] = useState(null);
  const [verses, setVerses] = useState([]), [audioUrls, setAudioUrls] = useState({});
  const [error, setError] = useState(''), [loading, setLoading] = useState(false), [playingVerse, setPlayingVerse] = useState(null);
  const [situation, setSituation] = useState(''), [reflection, setReflection] = useState(null), [ayah, setAyah] = useState(null), [ayahLoading, setAyahLoading] = useState(false);
  const player = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(player);

  useEffect(() => {
    let active = true;
    getSurahNames().then(data => { if (active) setNames(data); }).catch(() => {});
    return () => { active = false; player.pause(); };
  }, [player]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    player.pause(); setPlayingVerse(null); setVerses([]); setAudioUrls({}); setLoading(true); setError('');
    AsyncStorage.getItem(verseCache(selected)).then(cached => { if (cached && active) setVerses(JSON.parse(cached)); }).catch(() => {});
    getSura(selected).then(data => {
      if (active) setVerses(data);
      AsyncStorage.setItem(verseCache(selected), JSON.stringify(data)).catch(() => {});
    }).catch(() => { if (active) setError('Sura yuklanmadi. Internetni tekshiring yoki qayta urinib ko‘ring.'); })
      .finally(() => { if (active) setLoading(false); });
    getSuraAudio(selected).then(data => { if (active) setAudioUrls(data); }).catch(() => {});
    return () => { active = false; };
  }, [selected, player]);

  async function playVerse(verse) {
    const key = `${verse.sura}:${verse.aya}`;
    if (playingVerse === key && audioStatus.playing) { player.pause(); return; }
    try {
      const url = selected === verse.sura && audioUrls[verse.aya] ? audioUrls[verse.aya] : (await getSuraAudio(verse.sura))[verse.aya];
      if (!url) throw new Error('Tilovat mavjud emas');
      if (playingVerse !== key) player.replace(url);
      setPlayingVerse(key); player.play(); setError('');
    } catch { setError('Qori ovozini yuklab bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.'); }
  }
  async function randomAyah() {
    const item = selectReflection(reflection);
    setAyah(null); setAyahLoading(true); setError('');
    try { const verse = await getAyah(item.sura, item.aya); setReflection(item); setAyah(verse); }
    catch { setError('Oyatni tekshirilgan manbadan olib bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.'); }
    finally { setAyahLoading(false); }
  }
  const nameFor = number => names.find(x => x.number === number)?.name || `${number}-sura`;
  const verseCard = (verse, isReflection = false) => <View key={`${verse.sura}:${verse.aya}`} style={s.card}>
    <Text style={s.settingLabel}>Manba: {nameFor(verse.sura)} surasi, {verse.sura}:{verse.aya}</Text>
    <Text style={s.small}>Arabcha matn:</Text><Text style={s.arabic}>{verse.arabic}</Text>
    <Text style={s.small}>O‘zbekcha ma’no tarjimasi: {TRANSLATION_SOURCE}</Text>
    <Text style={s.body}>{verse.translation}</Text>
    {!!verse.footnotes && <Text style={s.small}>{verse.footnotes}</Text>}
    {isReflection && <><Text style={s.settingLabel}>Qisqa mulohaza / xulosa:</Text><Text style={s.body}>{reflectionText(reflection, situation)}</Text></>}
    <Pressable accessibilityRole="button" onPress={() => playVerse(verse)} style={s.buttonSecondary}>
      <Text style={[s.buttonTextSecondary, { padding: 12 }]}>{playingVerse === `${verse.sura}:${verse.aya}` && audioStatus.playing ? '⏸ To‘xtatish' : '▶ Qori tilovati'}</Text>
    </Pressable>
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://quranenc.com/uz/browse/uzbek_rwwad/${verse.sura}`)}><Text style={{ color: c.green, fontWeight: '700', paddingVertical: 8 }}>QuranEnc manbasida ko‘rish ↗</Text></Pressable>
    {isReflection && <Text style={s.small}>{DISCLAIMER}</Text>}
  </View>;
  return <>
    {!selected ? <>
      <View style={s.card}><Text style={s.h2}>Oyat ustida mulohaza</Text><Text style={s.small}>Tanlangan oyatlar to‘plamidan tasodifiy oyat olinadi. Bu fol yoki bashorat emas.</Text>
        <TextInput accessibilityLabel="Holatingiz (ixtiyoriy)" value={situation} onChangeText={setSituation} placeholder="Holatingizni yozing (ixtiyoriy)" placeholderTextColor={c.muted} multiline maxLength={500} style={[s.input, { minHeight: 72, textAlignVertical: 'top', paddingVertical: 10 }]} />
        {button('Tasodifiy oyatni ko‘rish', randomAyah)}{ayahLoading && <ActivityIndicator color={c.green} />}
      </View>
      {ayah && verseCard(ayah, true)}
      {!ayah && <Text style={s.small}>{DISCLAIMER}</Text>}
      <Text style={s.h2}>Suralar — Qur’on tartibida</Text>
      <Text style={s.small}>Surani tanlang. Ro‘yxat internet bo‘lmasa ham ochiladi.</Text>
      <View style={s.card}>{names.map(item => <Pressable key={item.number} onPress={() => setSelected(item.number)} style={s.cityRow}><Text style={s.settingLabel}>{item.number}. {item.name}</Text></Pressable>)}</View>
    </> : <>
      {button('← Suralar ro‘yxati', () => { player.pause(); setSelected(null); }, true)}
      <Text style={s.h2}>{selected}. {nameFor(selected)}</Text>
      <Text style={s.small}>Arabcha matn va o‘zbekcha tarjima: QuranEnc. Erkak qori: {RECITER} (Al Quran Cloud). Tilovat uchun internet kerak.</Text>
      <View style={s.quickRow}>
        {selected > 1 && <View style={{ flex: 1 }}>{button('← Oldingi sura', () => setSelected(selected - 1), true)}</View>}
        {selected < 114 && <View style={{ flex: 1 }}>{button('Keyingi sura →', () => setSelected(selected + 1), true)}</View>}
      </View>
      {loading && !verses.length && <ActivityIndicator color={c.green} />}
      {!!error && !verses.length && button('Qayta urinish', () => setSelected(null), true)}
      {verses.map(verse => verseCard(verse))}
    </>}
    {!!error && <Text style={[s.small, { color: '#A3332A' }]}>{error}</Text>}
  </>;
}
