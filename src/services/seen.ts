import AsyncStorage from '@react-native-async-storage/async-storage';
const key='vaqti.video.seen.1';
let queue=Promise.resolve();
export async function getSeen() {
  await queue;
  const raw=await AsyncStorage.getItem(key).catch(()=>null);
  try {const ids:unknown=JSON.parse(raw||'[]');return new Set<string>(Array.isArray(ids)?ids.filter(x=>typeof x==='string'):[]);}
  catch {return new Set<string>();}
}
export function markSeen(id:string) {
  queue=queue.catch(()=>{}).then(async()=>{
    const raw=await AsyncStorage.getItem(key);
    let ids:string[]=[];
    try {const data=JSON.parse(raw||'[]');if(Array.isArray(data))ids=data.filter(x=>typeof x==='string');} catch {}
    if(!ids.includes(id))await AsyncStorage.setItem(key,JSON.stringify(ids.concat(id)));
  });
  return queue;
}
export function resetSeen() {
  queue=queue.catch(()=>{}).then(()=>AsyncStorage.removeItem(key));
  return queue;
}
