import {kalimas,prayers,steps} from '../config/worship';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import QuranPanel from '../QuranPanel.jsx';
import { duas } from '../duas.js';
import verses from '../verses.json';
import { uzbekLatin } from '../uzbekLatin.js';

type Entry = {
  id: string;
  group: string;
  title: string;
  arabic: string;
  meaning: string;
  source: string;
  trans?: string;
};
const quranDuas = [
  ['2:201', 'Dunyo va oxirat yaxshiligi', 'Baqara'],
  ['14:41', 'Ota-ona uchun', 'Ibrohim'],
  ['3:8', 'Hidoyat so‘rash', 'Oli Imron'],
  ['7:23', 'Tavba va mag‘firat', 'A’rof'],
  ['25:74', 'Oila va farzandlar uchun', 'Furqon'],
  ['20:114', 'Ilm so‘rash', 'Toha'],
  ['21:83', 'Ayyub alayhissalomning duosi', 'Anbiyo'],
] as const;
const entries: Entry[] = duas.map((d) => ({
  ...d,
  group: d.group,
}));
const kursi = verses['2:255'];
entries.splice(2, 0, {
  id: '2:255',
  group: 'Namozdan keyin',
  title: 'Oyatul Kursiy',
  arabic: kursi.arabic_text,
  meaning: uzbekLatin(kursi.translation),
  source: 'Baqara surasi, 2:255 · QuranEnc, Ruvvod (lotin yozuvida)',
});
for (const [id, title, name] of quranDuas) {
  const verse = verses[id];
  entries.push({
    id,
    group: 'Qur’oniy duolar',
    title,
    arabic: verse.arabic_text,
    meaning: uzbekLatin(verse.translation),
    source: name + ' surasi, ' + id + ' · QuranEnc, Ruvvod (lotin yozuvida)',
  });
}
entries.push(...kalimas.map((k,i)=>({...k,id:'kalima-'+(i+1),group:'Olti kalima',source:'An’anaviy kalima va zikr shakllari'})));
const BOOKMARKS = 'vaqti.duas.saved.1';
type Styles = Record<
  'card' | 'wrap' | 'chip' | 'chipActive' | 'quickRow' | 'button' | 'buttonSecondary',
  StyleProp<ViewStyle>
> &
  Record<
    | 'h2'
    | 'small'
    | 'body'
    | 'arabic'
    | 'trans'
    | 'chipText'
    | 'chipTextActive'
    | 'buttonText'
    | 'buttonTextSecondary',
    StyleProp<TextStyle>
  >;
type Props = {
  s: Styles;
  c: Record<string, string>;
  button: (label: string, fn: () => void, secondary?: boolean) => React.ReactElement;
};
export default function QuranAndDuasScreen({ s, c, button }: Props) {
  const scroll = useRef<React.ElementRef<typeof ScrollView>>(null);
  const onNavigate = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const [tab, setTab] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const clear = setTimeout(() => setCopied(''), 1800);
    return () => clearTimeout(clear);
  }, [copied]);
  const current = useRef<string[]>([]);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(BOOKMARKS)
      .then((raw) => {
        const parsed = JSON.parse(raw || '[]');
        if (live && Array.isArray(parsed)) {
          current.current = entries.filter((d) => parsed.includes(d.id)).map((d) => d.id);
          setSaved(current.current);
        }
      })
      .catch(() => {
        if (live) Alert.alert('Duolar', 'Saqlanganlar ro‘yxatini o‘qib bo‘lmadi.');
      })
      .finally(() => {
        if (live) setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, []);
  function toggle(id: string) {
    if (!loaded) return;
    const previous = current.current;
    const next = previous.includes(id) ? previous.filter((x) => x !== id) : previous.concat(id);
    current.current = next;
    setSaved(next);
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(BOOKMARKS, JSON.stringify(next)))
      .catch(() => {
        if (current.current === next) {
          current.current = previous;
          setSaved(previous);
        }
        Alert.alert('Duolar', 'Saqlashda xatolik yuz berdi.');
      });
  }
  async function copy(d: Entry) {
    try {
      const copiedOk = await Clipboard.setStringAsync(
        [d.title, d.arabic, d.trans, d.meaning, d.source].filter(Boolean).join('\n\n'),
      );
      if (!copiedOk) throw Error();
      setCopied(d.id);
    } catch {
      Alert.alert('Duolar', 'Nusxa olib bo‘lmadi.');
    }
  }
  const list = entries.filter((d) => !onlySaved || saved.includes(d.id));
  return (
    <View style={{ flex: 1 }}>
      <View style={{ gap: 12, padding: 16, borderBottomColor: c.line, borderBottomWidth: 1 }}>
        <Text style={[s.h2, { marginBottom: 0 }]}>Qur'on va Duolar</Text>
        <View style={s.quickRow}>
          {["Qur’on", "Duo va kalima", "Namoz"].map((name, i) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: i === tab }}
              key={name}
              onPress={() => {
                setTab(i);
                onNavigate();
              }}
              style={[
                s.chip,
                { flex: 1, alignItems: 'center', paddingVertical: 12 },
                i === tab && s.chipActive,
              ]}
            >
              <Text style={[s.chipText, i === tab && s.chipTextActive]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 14, padding: 16, paddingBottom: 40 }}
      >
        <View style={{ display: tab === 0 ? 'flex' : 'none', gap: 14 }}>
          <QuranPanel s={s} c={c} button={button} onNavigate={onNavigate} />
        </View>
        {tab === 1 && (
          <>
            {button(
              onlySaved ? 'Barcha duolar' : 'Saqlanganlar · ' + saved.length,
              () => setOnlySaved(!onlySaved),
              true,
            )}
            {!list.length && (
              <Text style={s.body}>Saqlangan duo yo‘q. Barcha duolardan birini saqlang.</Text>
            )}
            {list.map((d, i) => (
              <View key={d.id} style={{ gap: 10 }}>
                {d.group !== list[i - 1]?.group && (
                  <Text style={[s.small, { color: c.accent, fontWeight: '700' }]}>{d.group}</Text>
                )}
                <View style={s.card}>
                  <Text style={s.h2}>{d.title}</Text>
                  <Text selectable style={s.arabic}>
                    {d.arabic}
                  </Text>
                  {!!d.trans && <Text style={[s.trans, { color: c.accent }]}>{d.trans}</Text>}
                  <Text selectable style={s.body}>
                    {d.meaning}
                  </Text>
                  <Text style={s.small}>{d.source}</Text>
                  <View style={s.wrap}>
                    {button(copied === d.id ? 'Nusxalandi ✓' : 'Nusxalash', () => copy(d), true)}
                    {loaded &&
                      button(
                        saved.includes(d.id) ? 'Saqlangan ✓' : 'Saqlash',
                        () => toggle(d.id),
                        saved.includes(d.id),
                      )}
                  </View>
                </View>
              </View>
            ))}
          </>
        )}
        {tab === 2 && <>
          <View style={s.card}><Text style={s.h2}>Hanafiy tartibda namoz</Text>
            {prayers.map(p=><Text key={p.name} style={s.body}>{p.name} · {p.units}</Text>)}
          </View>
          <View style={s.card}><Text style={s.h2}>O‘qish ketma-ketligi</Text>
            {steps.map((step,i)=><Text key={step} style={s.body}>{i+1}. {step}</Text>)}
          </View>
        </>}
      </ScrollView>
    </View>
  );
}
