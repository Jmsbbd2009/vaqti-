import {calendar,officialTimes} from './calendarStore.js';
export {officialTimes};
import AsyncStorage from '@react-native-async-storage/async-storage';
type Times = Record<'Bomdod'|'Quyosh'|'Peshin'|'Asr'|'Shom'|'Xufton',number>;
const fields={Bomdod:'tong_saharlik',Quyosh:'quyosh',Peshin:'peshin',Asr:'asr',Shom:'shom_iftor',Xufton:'hufton'} as const;
export const regions=['Toshkent','Andijon','Farg‘ona','Namangan','Samarqand','Buxoro','Xorazm','Qashqadaryo','Surxondaryo','Jizzax','Sirdaryo','Navoiy','Qoraqalpog‘iston'] as const;
const aliases:Record<string,string>={Xorazm:'Urganch',Qashqadaryo:'Qarshi',Surxondaryo:'Termiz',Sirdaryo:'Guliston','Qoraqalpog‘iston':'Nukus','Farg‘ona':"Farg'ona",Fargona:"Farg'ona"};
function parse(value:unknown):Times|null {
  if(!value||typeof value!=='object')return null;
  const row=value as Record<string,unknown>;
  const result={} as Times;
  for(const name of Object.keys(fields) as (keyof Times)[]){
    const m=/^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(row[fields[name]]));
    if(!m)return null;
    result[name]=Number(m[1])*60+Number(m[2]);
  }
  return result;
}
async function request(path:string,city:string){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),9000);
  try{
    const r=await fetch('https://islomapi.uz/api/'+path.replace('{region}',encodeURIComponent(city)),{signal:controller.signal});
    if(!r.ok)throw Error('Namoz taqvimi '+r.status);
    return await r.json();
  }finally{clearTimeout(timer)}
}
export async function loadCalendar(city:string,date:Date){
  const current=date.toISOString().slice(0,10);
  const months=[current.slice(0,7)];
  const end=new Date(date);end.setUTCDate(end.getUTCDate()+6);
  if(end.toISOString().slice(0,7)!==months[0])months.push(end.toISOString().slice(0,7));
  await Promise.all(months.map(async month=>{
    const key='vaqti.prayers.2:'+city+':'+month;
    const raw=await AsyncStorage.getItem(key).catch(()=>null);
    let cached:{at:number;rows:Record<string,Times>}|null=null;
    try{cached=raw?JSON.parse(raw):null;if(cached)calendar[city]={...calendar[city],...cached.rows};}catch{}
    if(cached&&Date.now()-cached.at<86400000)return;
    for(const region of [...new Set([city,aliases[city]||city])]){
      try{
        const response=await request('monthly?region={region}&month='+Number(month.slice(5)),region);
        if(!Array.isArray(response))continue;
        const rows:Record<string,Times>={};
        for(const row of response){
          const day=Number(row.day);
          const times=parse(row.times);
          if(times&&Number.isInteger(day)&&day>0&&day<=31)rows[month+'-'+String(day).padStart(2,'0')]=times;
        }
        if(Object.keys(rows).length<28)continue;
        calendar[city]={...calendar[city],...rows};
        await AsyncStorage.setItem(key,JSON.stringify({at:Date.now(),rows})).catch(()=>{});
        return;
      }catch{}
    }
  }));
  if(!officialTimes(city,date)){
    try{
      const response=await request('present/day?region={region}',aliases[city]||city);
      const times=parse(response.times);
      if(times){
        calendar[city]={...calendar[city],[current]:times};
        const rows={[current]:times};
        await AsyncStorage.setItem('vaqti.prayers.2:'+city+':'+months[0],JSON.stringify({at:0,rows})).catch(()=>{});
      }
    }catch{}
  }
}
