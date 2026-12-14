import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {useEffect, useState} from 'react';
import {Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {backend,backendEnabled,configureBackend,post,type Session,type Settings,type Video} from './backend';

const blank = (): Omit<Video,'id'> => ({
  type:'native',source:'',full_url:null,title:'',category:'official',description:'',published:false,
});
function idFor(source:string) {
  if (/^[\w-]{11}$/.test(source)) return source;
  const url = new URL(source);
  const host=url.hostname.replace(/^www\./,'');
  const id=host==='youtu.be' ? url.pathname.split('/')[1] :
    host==='youtube.com' || host==='m.youtube.com' ?
      url.searchParams.get('v') || url.pathname.match(/^\/(shorts|embed|live)\/([\w-]{11})/)?.[2] : null;
  if (!id || !/^[\w-]{11}$/.test(id)) throw Error('YouTube havolasini tekshiring.');
  return id;
}
function https(value:string) {
  if (new URL(value).protocol!=='https:') throw Error('HTTPS havolasi kerak.');
  return value;
}
export default function App() {
  const [project,setProject]=useState('');
  const [publicKey,setPublicKey]=useState('');
  const [configured,setConfigured]=useState(backendEnabled);
  const [editingConnection,setEditingConnection]=useState(!backendEnabled);
  const [session,setSession]=useState<Session|null>(null);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [settings,setSettings]=useState<Settings>();
  const [videos,setVideos]=useState<Video[]>([]);
  const [stats,setStats]=useState<{total:number;online:number}>();
  const [edit,setEdit]=useState<string>();
  const [form,setForm]=useState(blank);
  const [interval,setIntervalValue]=useState('10');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let mounted=true;
    AsyncStorage.getItem('vaqti.admin.connection.1').then(raw=>{
      if(!raw||!mounted)return;
      const saved=JSON.parse(raw);
      configureBackend(saved.project,saved.publicKey);
      setProject(saved.project);setPublicKey(saved.publicKey);
      setConfigured(true);setEditingConnection(false);
    }).catch(()=>{});
    return ()=>{mounted=false};
  },[]);
  async function refresh(token:string, loadSettings=true) {
    const counts=await backend<{total:number;online:number}>('/rest/v1/rpc/vaqti_stats', post({}),token);
    setStats(counts);
    if (loadSettings) {
      const [rows,[row]]=await Promise.all([
        backend<Video[]>('/rest/v1/vaqti_video?order=created_at.desc',{},token),
        backend<Settings[]>('/rest/v1/vaqti_settings?id=eq.1',{},token),
      ]);
      setVideos(rows);setSettings(row);setIntervalValue(String(row.ad_interval));
    }
  }
  async function action(fn:()=>Promise<void>) {
    if (busy) return;
    setBusy(true);setMessage('');
    try {await fn();} catch(e) {setMessage(e instanceof Error ? e.message : 'Xatolik yuz berdi.');}
    finally {setBusy(false);}
  }
  useEffect(()=>{
    if (!session) return;
    const timer=setInterval(()=>refresh(session.access_token,false).catch(()=>{}),30000);
    return ()=>clearInterval(timer);
  },[session]);
  const button=(label:string,fn:()=>void)=><Pressable disabled={busy} onPress={fn} style={s.button}><Text style={s.text}>{label}</Text></Pressable>;
  const field=(label:string,value:string,onChangeText:(text:string)=>void,secure=false)=><TextInput
    accessibilityLabel={label} placeholder={label} placeholderTextColor="#a9bcb5" autoCapitalize="none"
    secureTextEntry={secure} value={value} onChangeText={onChangeText} style={s.input}/>;
  const save=()=>action(async()=>{
    if (!session) return;
    const title=form.title.trim();
    if (!title || title.length>160) throw Error('Sarlavha 1–160 belgidan iborat bo‘lsin.');
    const source=form.type==='youtube'?idFor(form.source.trim()):https(form.source.trim());
    const full_url=form.type==='native' && form.full_url?.trim()?https(form.full_url.trim()):null;
    await backend('/rest/v1/vaqti_video'+(edit?'?id=eq.'+edit:''),{
      ...post({...form,title,source,full_url}), method:edit?'PATCH':'POST',
    },session.access_token);
    setEdit(undefined);setForm(blank());await refresh(session.access_token);
  });
  const saveSettings=(invalidate=false)=>action(async()=>{
    if (!session||!settings) return;
    const n=Number(interval);
    if (!Number.isInteger(n)||n<5||n>100) throw Error('Oraliq 5 dan 100 gacha bo‘lsin.');
    await backend('/rest/v1/vaqti_settings?id=eq.1',{
      ...post({...settings,ad_interval:n,cache_epoch:invalidate?Date.now():settings.cache_epoch}),method:'PATCH',
    },session.access_token);
    await refresh(session.access_token);setMessage('Sozlamalar saqlandi.');
  });
  return <SafeAreaProvider><SafeAreaView style={s.root}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Text style={s.heading}>Vaqti Admin</Text>
    {!!message&&<Text accessibilityLiveRegion="polite" style={s.text}>{message}</Text>}
    {!session ? <>
      {editingConnection ? <View style={s.card}>
        <Text style={s.heading}>Supabase ulanishi</Text>
        {field('Loyiha URL’i',project,setProject)}
        {field('Ochiq legacy anon kaliti',publicKey,setPublicKey,true)}
        {button('Ulanishni saqlash',()=>action(async()=>{
          configureBackend(project,publicKey);
          await AsyncStorage.setItem('vaqti.admin.connection.1',JSON.stringify({project,publicKey}));
          setConfigured(true);setEditingConnection(false);
        }))}
        {configured&&button('Bekor qilish',()=>setEditingConnection(false))}
      </View> : <>
      {button('Ulanishni o‘zgartirish',()=>setEditingConnection(true))}
      {field('Email',email,setEmail)}{field('Parol',password,setPassword,true)}
      {button('Kirish',()=>action(async()=>{
        const auth=await backend<Session>('/auth/v1/token?grant_type=password',post({email:email.trim(),password}));
        setPassword('');await refresh(auth.access_token);setSession(auth);
      }))}
      </>}
    </> : <>
      <View style={s.card}><Text style={s.text}>Jami qurilmalar {stats?.total ?? 0} · Faol {stats?.online ?? 0}</Text>
        {button('Yangilash',()=>action(()=>refresh(session.access_token)))}
        {button('Chiqish',()=>action(async()=>{
          try {await backend('/auth/v1/logout',post({}),session.access_token);}
          finally {setSession(null);setVideos([]);setSettings(undefined);setStats(undefined);}
        }))}
      </View>
      <View style={s.card}>
        <Text style={s.heading}>{edit?'Videoni tahrirlash':'Video qo‘shish'}</Text>
        {button(form.type==='native'?'MP4 · CDN':'YouTube',()=>setForm({...form,type:form.type==='native'?'youtube':'native',source:''}))}
        {field('Sarlavha',form.title,title=>setForm({...form,title}))}
        {field('Video manzili yoki YouTube ID',form.source,source=>setForm({...form,source}))}
        {form.type==='native'&&field('To‘liq MP4 manzili',form.full_url||'',full_url=>setForm({...form,full_url}))}
        {field('Tavsif',form.description,description=>setForm({...form,description}))}
        <View style={s.row}>{(['official','stories','growth'] as const).map((category,i)=><React.Fragment key={category}>
          {button((form.category===category?'✓ ':'')+['Rasmiy','Hikoya','Rivojlanish'][i],()=>setForm({...form,category}))}
        </React.Fragment>)}</View>
        <Text style={s.text}>Nashr qilish</Text><Switch value={form.published} onValueChange={published=>setForm({...form,published})}/>
        {button('Saqlash',save)}{edit&&button('Bekor qilish',()=>{setEdit(undefined);setForm(blank());})}
      </View>
      {videos.map(({id,...video})=><View key={id} style={s.card}>
        <Text style={s.text}>{video.title} · {video.published?'Ochiq':'Qoralama'}</Text>
        <View style={s.row}>{button('Tahrirlash',()=>{setEdit(id);setForm(video);})}
        {button('O‘chirish',()=>Alert.alert('Videoni o‘chirish',video.title,[{text:'Bekor qilish'},{text:'O‘chirish',style:'destructive',onPress:()=>action(async()=>{
          await backend('/rest/v1/vaqti_video?id=eq.'+id,{method:'DELETE'},session.access_token);
          if(edit===id){setEdit(undefined);setForm(blank())}
          await refresh(session.access_token);
        })}]))}</View>
      </View>)}
      {settings&&<View style={s.card}><Text style={s.heading}>Sozlamalar</Text>
        <Text style={s.text}>Homiy kartasi</Text><Switch value={settings.ads_enabled} onValueChange={ads_enabled=>setSettings({...settings,ads_enabled})}/>
        {field('Har nechta videodan keyin',interval,setIntervalValue)}
        {field('Homiy matni',settings.sponsor_text,sponsor_text=>setSettings({...settings,sponsor_text}))}
        {field('Juma eslatmasi',settings.friday_text,friday_text=>setSettings({...settings,friday_text}))}
        {field('Kunlik matn',settings.daily_text,daily_text=>setSettings({...settings,daily_text}))}
        {button('Saqlash',()=>saveSettings())}{button('Lenta keshini yangilash',()=>saveSettings(true))}
      </View>}
    </>}
  </ScrollView></SafeAreaView></SafeAreaProvider>;
}
const s=StyleSheet.create({
  root:{flex:1,backgroundColor:'#0E1B19'},content:{padding:20,gap:14},
  heading:{fontSize:23,fontWeight:'700',color:'#F0F8F2'},text:{color:'#EFF5EF',fontSize:16},
  input:{padding:12,borderColor:'#4A6A5C',borderWidth:1,borderRadius:10,color:'#fff'},
  button:{backgroundColor:'#31584A',padding:12,borderRadius:10},
  card:{backgroundColor:'#1B3027',borderRadius:14,padding:14,gap:10},row:{flexDirection:'row',flexWrap:'wrap',gap:8},
});
