import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { DISCLAIMER, getAyah, getSura, getSuraAudio, getSurahNames, offlineSurahNames, RECITER, reflectionText, selectReflection, TRANSLATION_SOURCE } from './quran.js';
import { uzbekLatin } from './uzbekLatin.js';

import savedVerses from './verses.json';
import {verifiedVerse} from './quran.js';
import readings from './readings.json';
import {findTopic} from './topics.js';
const verseCache = number => `quran-sura-${number}-uzbek-rwwad-v1`;

export default function QuranPanel({ s, c, button, onNavigate = () => {} }) {
  const [query,setQuery]=useState('');
  const [names, setNames] = useState(offlineSurahNames), [selected, setSelected] = useState(null);
  const [verses, setVerses] = useState([]);
  const [error, setError] = useState(''), [loading, setLoading] = useState(false), [playback, setPlayback] = useState(null), [script, setScript] = useState('latin');
  const [situation, setSituation] = useState(''), [reflection, setReflection] = useState(null), [ayah, setAyah] = useState(null), [ayahLoading, setAyahLoading] = useState(false);
  const player = useAudioPlayer(null);
  const audioStatus = useAudioPlayerStatus(player);
  const playbackRef = useRef(null), audioUrlsRef = useRef({}), requestRef = useRef(0), finishHandledRef = useRef(false);

  useEffect(() => {
    let active = true;
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),9000);
    fetch('https://api.alquran.cloud/v1/surah',{signal:controller.signal})
      .then(r=>r.json()).then(({data})=>{
        if(!Array.isArray(data)||data.length!==114)throw Error('Suralar olinmadi');
        const ordered=data.slice().sort((a,b)=>a.number-b.number);
        if(!ordered.every((x,i)=>x.number===i+1))throw Error('Sura raqami xato');
        if(active)setNames(ordered.map(x=>({...offlineSurahNames[x.number-1],aliases:[x.name,x.englishName].join(' ')})));
      }).catch(()=>getSurahNames().then(data=>{if(active)setNames(data);}).catch(()=>{}))
      .finally(()=>clearTimeout(timer));
    return () => { active = false; clearTimeout(timer);controller.abort();requestRef.current++; player.pause(); };
  }, [player]);
  useEffect(() => {
    if (!selected) return;
    let active = true;
    requestRef.current++;
    player.pause(); playbackRef.current = null; setPlayback(null);
    audioUrlsRef.current = {}; setVerses([]); setLoading(true); setError('');
    AsyncStorage.getItem(verseCache(selected)).then(cached => { if (cached && active) setVerses(JSON.parse(cached)); }).catch(() => {});
    getSura(selected).then(data => {
      if (active) setVerses(data);
      AsyncStorage.setItem(verseCache(selected), JSON.stringify(data)).catch(() => {});
    }).catch(() => { if (active) setError('Sura yuklanmadi. Internetni tekshiring yoki qayta urinib ko‘ring.'); })
      .finally(() => { if (active) setLoading(false); });
    getSuraAudio(selected).then(data => { if (active) audioUrlsRef.current = data; }).catch(() => {});
    return () => { active = false; requestRef.current++; };
  }, [selected, player]);

  useEffect(() => {
    if (!audioStatus.didJustFinish) { finishHandledRef.current = false; return; }
    if (finishHandledRef.current) return;
    finishHandledRef.current = true;
    const current = playbackRef.current;
    if (current?.mode === 'surah' && current.aya < current.total) {
      const nextAya = current.aya + 1, url = audioUrlsRef.current[nextAya];
      if (url) {
        const next = { ...current, aya: nextAya };
        playbackRef.current = next; setPlayback(next);
        player.replace(url); player.play();
        return;
      }
    }
    playbackRef.current = null; setPlayback(null);
  }, [audioStatus.didJustFinish, player]);
  useEffect(() => {
    if (audioStatus.error) {
      playbackRef.current = null; setPlayback(null);
      setError('Tilovat uzildi. Internetni tekshirib qayta urinib ko‘ring.');
    }
  }, [audioStatus.error]);

  function stop() {
    requestRef.current++;
    player.pause(); playbackRef.current = null; setPlayback(null);
  }
  function navigate(number) { stop(); setSelected(number); onNavigate(); }
  async function urlsFor(number) {
    if (selected === number && Object.keys(audioUrlsRef.current).length) return audioUrlsRef.current;
    const data = await getSuraAudio(number);
    if (selected === number) audioUrlsRef.current = data;
    return data;
  }
  async function playVerse(verse) {
    const current = playbackRef.current;
    if (current?.mode === 'verse' && current.sura === verse.sura && current.aya === verse.aya) {
      if (audioStatus.playing) player.pause(); else player.play();
      return;
    }
    const request = ++requestRef.current;
    try {
      const url = (await urlsFor(verse.sura))[verse.aya];
      if (!url || request !== requestRef.current) return;
      const next = { mode: 'verse', sura: verse.sura, aya: verse.aya };
      player.replace(url); playbackRef.current = next; setPlayback(next);
      player.play(); setError('');
    } catch { if (request === requestRef.current) setError('Qori ovozini yuklab bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.'); }
  }
  async function playSurah() {
    const current = playbackRef.current;
    if (current?.mode === 'surah' && current.sura === selected) {
      if (audioStatus.playing) player.pause(); else player.play();
      return;
    }
    if (!verses.length) { setError('Avval sura oyatlari yuklanishini kuting.'); return; }
    const request = ++requestRef.current;
    try {
      const urls = await urlsFor(selected);
      if (request !== requestRef.current) return;
      if (verses.some(verse => !urls[verse.aya])) throw new Error('To‘liq tilovat mavjud emas');
      const next = { mode: 'surah', sura: selected, aya: 1, total: verses.length };
      player.replace(urls[1]); playbackRef.current = next; setPlayback(next);
      player.play(); setError('');
    } catch { if (request === requestRef.current) setError('Butun sura tilovatini yuklab bo‘lmadi. Internetni tekshiring.'); }
  }
  const topic=findTopic(situation);
  const busy=useRef(false);
  async function randomAyah() {
    if(busy.current)return;
    if(situation.trim()&&!topic){setError('Mavzu topilmadi. Masalan, sabr, oila, rizq, ilm yoki qayg‘u deb yozing.');return;}
    busy.current=true;
    setAyah(null); setAyahLoading(true); setError('');
    try {
      const key='reflection-history-4';
      const history=JSON.parse(await AsyncStorage.getItem(key)||'[]');
      const item=selectReflection(reflection,Math.random,topic,history);
      const raw=savedVerses[item.sura+':'+item.aya];
      const verse=raw?verifiedVerse(raw,item.sura,item.aya):await getAyah(item.sura,item.aya);
      const id=item.sura+':'+item.aya;
      await AsyncStorage.setItem(key,JSON.stringify([id,...history.filter(x=>x!==id)]));
       setReflection(item); setAyah(verse); }
    catch { setError('Oyatni tekshirilgan manbadan olib bo‘lmadi. Internetni tekshirib qayta urinib ko‘ring.'); }
    finally { busy.current=false; setAyahLoading(false); }
  }
  const nameFor = number => names.find(x => x.number === number)?.name || `${number}-sura`;
  const normalize=value=>String(value).toLowerCase().replace(/['’‘ʻʼ\s-]/g,'');
  const term=normalize(query);
  const matches=names.filter(item=>!term || (/^\d+$/.test(term)?item.number===Number(term):normalize([item.name,uzbekLatin(item.name),item.aliases||''].join(' ')).includes(term)));
  const visible = value => script === 'latin' ? uzbekLatin(value) : value;
  const verseCard = (verse, isReflection = false) => <View key={`${verse.sura}:${verse.aya}`} style={[s.card, playback?.sura === verse.sura && playback.aya === verse.aya && { backgroundColor: c.pale, borderColor: c.gold, borderWidth: 2 }]}>
    <Text style={s.settingLabel}>Manba: {visible(nameFor(verse.sura))} surasi, {verse.sura}:{verse.aya}</Text>
    {playback?.sura === verse.sura && playback.aya === verse.aya && <Text style={{ color: c.accent, fontWeight: '800' }}>🔊 Hozir o‘qilayotgan oyat</Text>}
    <Text style={s.small}>Arabcha matn:</Text><Text style={s.arabic}>{verse.arabic}</Text>
    <View style={{backgroundColor:c.pale,borderRadius:16,padding:14,gap:7}}><Text style={s.settingLabel}>O‘zbekcha o‘qilishi</Text><Text selectable style={[s.body,{fontSize:18,lineHeight:29}]}>{readings[verse.sura+':'+verse.aya]}</Text><Text style={s.small}>Quran.com · So‘zma-so‘z transliteratsiyadan moslandi. O‘qilishi taxminiy. Talaffuzni tilovatdan tinglang.</Text></View>
    <Text style={s.small}>O‘zbekcha ma’no tarjimasi ({script === 'latin' ? 'lotin' : 'kirill'}): {TRANSLATION_SOURCE}</Text>
    <Text style={s.body}>{visible(verse.translation)}</Text>
    {!!verse.footnotes && <Text style={s.small}>{visible(verse.footnotes)}</Text>}
    {isReflection && <><Text style={s.settingLabel}>Qisqa mulohaza / xulosa:</Text><Text style={s.body}>{reflectionText(reflection, situation)}</Text></>}
    <Pressable accessibilityRole="button" accessibilityLabel={`${verse.sura}:${verse.aya} oyat tilovati`} onPress={() => playVerse(verse)} style={s.buttonSecondary}>
      <Text style={[s.buttonTextSecondary, { padding: 12 }]}>{playback?.mode === 'verse' && playback.sura === verse.sura && playback.aya === verse.aya ? (audioStatus.playing ? '⏸ Pauza' : '▶ Davom ettirish') : '▶ Shu oyatni tinglash'}</Text>
    </Pressable>
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`https://quranenc.com/uz/browse/uzbek_rwwad/${verse.sura}`)}><Text style={{ color: c.accent, fontWeight: '700', paddingVertical: 8 }}>QuranEnc manbasida ko‘rish ↗</Text></Pressable>
    {isReflection && <Text style={s.small}>{DISCLAIMER}</Text>}
  </View>;
  const scriptOptions = <View style={s.wrap}>
    <Pressable accessibilityRole="button" accessibilityState={{ selected: script === 'latin' }} onPress={() => setScript('latin')} style={[s.chip, script === 'latin' && s.chipActive]}><Text style={[s.chipText, script === 'latin' && s.chipTextActive]}>O‘zbekcha lotin</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityState={{ selected: script === 'cyrillic' }} onPress={() => setScript('cyrillic')} style={[s.chip, script === 'cyrillic' && s.chipActive]}><Text style={[s.chipText, script === 'cyrillic' && s.chipTextActive]}>O‘zbekcha kirill</Text></Pressable>
  </View>;
  return <>
    {scriptOptions}
    {script === 'latin' && <Text style={s.small}>Lotin yozuvi QuranEnc o‘zbekcha tarjimasidan avtomatik ko‘chirildi; asl matn uchun kirillni tanlang.</Text>}
    {!selected ? <>
      <View style={[s.card,{borderTopColor:c.gold,borderTopWidth:3,borderRadius:24}]}><Text style={[s.h2,{fontFamily:"serif",fontSize:22}]}>Oyat ustida mulohaza</Text><Text style={s.small}>Mavzuni yozing yoki tasodifiy tanlash uchun bo‘sh qoldiring. Bu fol yoki bashorat emas.</Text>
        <TextInput accessibilityLabel="Holatingiz (ixtiyoriy)" value={situation} editable={!ayahLoading} onChangeText={v=>{setSituation(v);setAyah(null);setError("");}} placeholder="Holatingizni yozing (ixtiyoriy)" placeholderTextColor={c.muted} multiline maxLength={500} style={[s.input, { minHeight: 72, textAlignVertical: 'top', paddingVertical: 10 }]} />
        {button(topic?'Oyat tanlash · '+topic:situation.trim()?'Mavzuni tekshirish':'Tasodifiy oyatni ko‘rish', randomAyah)}{ayahLoading && <ActivityIndicator color={c.green} />}
      </View>
      {!!error && <Text style={[s.small,{color:c.text}]}>{error}</Text>}
      {ayah && verseCard(ayah, true)}
      {!ayah && <View style={s.wrap}>{['Sabr','Qayg‘u','Oila','Rizq','Ilm','Duo'].map(t=><Pressable key={t} disabled={ayahLoading} onPress={()=>{setSituation(t);setError('')}} style={[s.chip,{borderWidth:1,borderColor:c.line}]}><Text style={s.chipText}>{t}</Text></Pressable>)}</View>}
      <Text style={s.h2}>Suralar — Qur’on tartibida</Text>
      <TextInput accessibilityLabel="Surani qidirish" placeholder="Sura nomi yoki raqami" placeholderTextColor={c.muted} style={s.input}
        value={query} onChangeText={setQuery} returnKeyType="go" onSubmitEditing={()=>{if(matches.length)navigate(matches[0].number);}}/>
      {!matches.length&&<Text style={s.small}>Sura topilmadi. 1–114 oralig‘ida raqam kiriting.</Text>}
      <View style={s.card}>{matches.map(item => <Pressable key={item.number} accessibilityRole="button" onPress={() => navigate(item.number)} style={s.cityRow}><Text style={s.settingLabel}>{item.number}. {visible(item.name)}</Text></Pressable>)}</View>
    </> : <>
      {button('← Suralar ro‘yxati', () => navigate(null), true)}
      <Text style={s.h2}>{selected}. {visible(nameFor(selected))}</Text>
      <Text style={s.small}>Arabcha matn va o‘zbekcha tarjima: QuranEnc. Erkak qori: {RECITER} (Al Quran Cloud). Tilovat uchun internet kerak.</Text>
      <View style={s.quickRow}>
        {selected > 1 && <View style={{ flex: 1 }}>{button('← Oldingi sura', () => navigate(selected - 1), true)}</View>}
        {selected < 114 && <View style={{ flex: 1 }}>{button('Keyingi sura →', () => navigate(selected + 1), true)}</View>}
      </View>
      {button(playback?.mode === 'surah' && playback.sura === selected ? (audioStatus.playing ? '⏸ Butun surani pauza qilish' : '▶ Surani davom ettirish') : '▶ Butun surani tinglash', playSurah)}
      {playback?.sura === selected && <Text style={s.settingLabel}>Hozir: {selected}:{playback.aya} · {playback.mode === 'surah' ? 'sura ketma-ket' : 'bitta oyat'}</Text>}
      {loading && !verses.length && <ActivityIndicator color={c.green} />}
      {!!error && !verses.length && button('Qayta urinish', () => navigate(null), true)}
      {verses.map(verse => verseCard(verse))}
    </>}
    {selected && !!error && <Text style={[s.small, { color: '#A3332A' }]}>{error}</Text>}
  </>;
}
