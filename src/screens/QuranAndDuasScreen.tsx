import React,{useEffect,useRef,useState} from 'react';
import {Alert,Pressable,Text,View,type StyleProp,type TextStyle,type ViewStyle} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import QuranPanel from '../QuranPanel.jsx';
import {duas} from '../duas.js';
import verses from '../verses.json';
import {uzbekLatin} from '../uzbekLatin.js';

type Entry={id:string;group:string;title:string;arabic:string;meaning:string;source:string;trans?:string};
const sources=['Baqara, 2:255','Sahih Muslim, 591','Sahih Muslim, 596a','Termiziy, 3391','Termiziy, 3391'];
const quranDuas=[
  ['25:74','Oila va farzandlar uchun','Furqon'],
  ['20:114','Ilm so‘rash','Toha'],
  ['21:83','Ayyub alayhissalomning duosi','Anbiyo']
] as const;
const entries:Entry[]=duas.map((d,i)=>({
  ...d,id:'daily-'+i,source:sources[i],trans:i===0?'':d.trans,
  group:i<3?'Namozdan keyin':'Kundalik duolar'
}));
for(const [id,title,name] of quranDuas){
  const verse=verses[id];
  entries.push({id,group:'Qur’oniy duolar',title,arabic:verse.arabic_text,
    meaning:uzbekLatin(verse.translation),source:name+' surasi, '+id+' · QuranEnc, Ruvvod (lotin yozuvida)'});
}
const BOOKMARKS='vaqti.duas.saved.1';
type Styles=Record<'card'|'wrap'|'chip'|'chipActive'|'quickRow'|'button'|'buttonSecondary',StyleProp<ViewStyle>>&
  Record<'h2'|'small'|'body'|'arabic'|'trans'|'chipText'|'chipTextActive'|'buttonText'|'buttonTextSecondary',StyleProp<TextStyle>>;
type Props={s:Styles;c:Record<string,string>;button:(label:string,fn:()=>void,secondary?:boolean)=>React.ReactElement;onNavigate:()=>void};
export default function QuranAndDuasScreen({s,c,button,onNavigate}:Props){
  const [tab,setTab]=useState(0);
  const [saved,setSaved]=useState<string[]>([]);
  const [onlySaved,setOnlySaved]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [copied,setCopied]=useState('');
  const current=useRef<string[]>([]);
  const writes=useRef(Promise.resolve());
  useEffect(()=>{
    let live=true;
    AsyncStorage.getItem(BOOKMARKS).then(raw=>{
      const parsed=JSON.parse(raw||'[]');
      if(live&&Array.isArray(parsed)){
        current.current=entries.filter(d=>parsed.includes(d.id)).map(d=>d.id);
        setSaved(current.current);
      }
    }).catch(()=>{if(live)Alert.alert('Duolar','Saqlanganlar ro‘yxatini o‘qib bo‘lmadi.');})
      .finally(()=>{if(live)setLoaded(true);});
    return ()=>{live=false;};
  },[]);
  function toggle(id:string){
    if(!loaded)return;
    const previous=current.current;
    const next=previous.includes(id)?previous.filter(x=>x!==id):previous.concat(id);
    current.current=next;setSaved(next);
    writes.current=writes.current.then(()=>AsyncStorage.setItem(BOOKMARKS,JSON.stringify(next))).catch(()=>{
      if(current.current===next){current.current=previous;setSaved(previous);}
      Alert.alert('Duolar','Saqlashda xatolik yuz berdi.');
    });
  }
  async function copy(d:Entry){
    try{
      await Clipboard.setStringAsync([d.title,d.arabic,d.trans,d.meaning,d.source].filter(Boolean).join('\n\n'));
      setCopied(d.id);
    }catch{Alert.alert('Duolar','Nusxa olib bo‘lmadi.');}
  }
  const list=entries.filter(d=>!onlySaved||saved.includes(d.id));
  return <>
    <Text style={[s.h2,{marginBottom:0}]}>Qur'on va Duolar</Text>
    <View style={s.quickRow}>{["Qur'on","Duolar"].map((name,i)=>
      <Pressable accessibilityRole="tab" accessibilityState={{selected:i===tab}} key={name}
        onPress={()=>{setTab(i);onNavigate();}} style={[s.chip,{flex:1,alignItems:'center',paddingVertical:12},i===tab&&s.chipActive]}>
        <Text style={[s.chipText,i===tab&&s.chipTextActive]}>{name}</Text>
      </Pressable>)}</View>
    {tab===0?<QuranPanel s={s} c={c} button={button} onNavigate={onNavigate}/>:<>
      {button(onlySaved?'Barcha duolar':'Saqlanganlar · '+saved.length,()=>setOnlySaved(!onlySaved),true)}
      {!list.length&&<Text style={s.body}>Saqlangan duo yo‘q. Barcha duolardan birini saqlang.</Text>}
      {list.map((d,i)=><View key={d.id} style={{gap:10}}>
        {d.group!==list[i-1]?.group&&<Text style={[s.small,{color:c.accent,fontWeight:'700'}]}>{d.group}</Text>}
        <View style={s.card}>
          <Text style={s.h2}>{d.title}</Text>
          <Text selectable style={s.arabic}>{d.arabic}</Text>
          {!!d.trans&&<Text style={s.trans}>{d.trans}</Text>}
          <Text selectable style={s.body}>{d.meaning}</Text>
          <Text style={s.small}>{d.source}</Text>
          <View style={s.wrap}>
            {button(copied===d.id?'Nusxalandi ✓':'Nusxalash',()=>copy(d),true)}
            {loaded&&button(saved.includes(d.id)?'Saqlangan ✓':'Saqlash',()=>toggle(d.id),saved.includes(d.id))}
          </View>
        </View>
      </View>)}
    </>}
  </>;
}
