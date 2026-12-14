import React,{useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,View} from 'react-native';
import * as Location from 'expo-location';

export const locales={
  uz:{name:'O‘zbekcha (lotin)',title:'Tilni tanlang',permissions:'Ruxsatlar',notifications:'Namoz bildirishnomalari',location:'Joylashuvni aniqlash',cache:'Qur’on va taqvim ilovaning ichki xotirasida saqlanadi.',finish:'Davom etish',done:'So‘raldi',tabs:['Vaqtlar','Qibla','Tasbeh','Qur’on','Lenta','Sozlama']},
  cy:{name:'Ўзбекча (кирилл)',title:'Тилни танланг',permissions:'Рухсатлар',notifications:'Намоз билдиришномалари',location:'Жойлашувни аниқлаш',cache:'Қуръон ва тақвим илованинг ички хотирасида сақланади.',finish:'Давом этиш',done:'Сўралди',tabs:['Вақтлар','Қибла','Тасбеҳ','Қуръон','Лента','Созлама']},
  ru:{name:'Русский',title:'Выберите язык',permissions:'Разрешения',notifications:'Уведомления о намазе',location:'Определить местоположение',cache:'Коран и календарь сохраняются во внутренней памяти приложения.',finish:'Продолжить',done:'Запрошено',tabs:['Время','Кибла','Тасбих','Коран','Лента','Настройки']},
  en:{name:'English',title:'Choose your language',permissions:'Permissions',notifications:'Prayer notifications',location:'Use my location',cache:'The Quran and calendar use the app’s private storage.',finish:'Continue',done:'Requested',tabs:['Times','Qibla','Tasbih','Quran','Feed','Settings']},
} as const;
export type Language=keyof typeof locales;
export default function Onboarding({initial,onFinish,notifications,locate}:{initial?:Language;onFinish:(language:Language)=>Promise<void>;notifications:()=>Promise<unknown>;locate:(lat:number,lon:number)=>void}){
  const [language,setLanguage]=useState<Language>(initial||'uz');
  const [step,setStep]=useState(0);
  const [busy,setBusy]=useState(false);
  const [asked,setAsked]=useState({notification:false,location:false});
  const [error,setError]=useState('');
  const t=locales[language];
  async function run(fn:()=>Promise<unknown>){
    setBusy(true);setError('');
    try{await fn();}catch{setError('Vaqti · '+t.finish+' ↻');}finally{setBusy(false)}
  }
  const btn=(label:string,onPress:()=>void,selected=false,disabled=false)=><Pressable key={label} disabled={busy||disabled} onPress={onPress} style={[s.button,selected&&s.selected]}><Text style={s.text}>{label}</Text></Pressable>;
  return <View style={s.root}>
    <Text style={s.brand}>VAQTI</Text><Text style={s.heading}>{step?t.permissions:t.title}</Text>
    {!step?(Object.keys(locales) as Language[]).map(k=>btn(locales[k].name,()=>setLanguage(k),k===language)):<>
      <Text style={s.text}>{t.cache}</Text>
      {btn(t.notifications+(asked.notification?' · '+t.done:''),()=>run(async()=>{
        setAsked(v=>({...v,notification:true}));await notifications();
      }),false,asked.notification)}
      {btn(t.location+(asked.location?' · '+t.done:''),()=>run(async()=>{
        setAsked(v=>({...v,location:true}));
        const p=await Location.requestForegroundPermissionsAsync();
        if(p.granted){const {coords}=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});locate(coords.latitude,coords.longitude);}
      }),false,asked.location)}
    </>}
    {busy&&<ActivityIndicator color="#ade4cf"/>}{!!error&&<Text style={s.text}>{error}</Text>}
    {btn(t.finish,()=>step?run(()=>onFinish(language)):setStep(1),true)}
  </View>;
}
const s=StyleSheet.create({
  root:{flex:1,justifyContent:'center',padding:24,gap:12,backgroundColor:'#101D18'},
  brand:{color:'#CFAF75',letterSpacing:7,fontSize:20,fontWeight:'700'},
  heading:{fontSize:30,fontWeight:'700',color:'#fff',marginBottom:12},
  text:{color:'#edf5ed',fontSize:16,lineHeight:23},
  button:{backgroundColor:'#1b3027',padding:15,borderRadius:14,borderWidth:1,borderColor:'#3a5143'},
  selected:{backgroundColor:'#305348',borderColor:'#ADE4CF'},
});
