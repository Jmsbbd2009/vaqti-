import AsyncStorage from '@react-native-async-storage/async-storage';
import {CHANNELS,FALLBACK_VIDEOS,type Clip,type Channel} from '../config/channelsWhitelist';

const DAY=86400000;
const KEY='vaqti.yt.feed.2';
const localKey=process.env.EXPO_PUBLIC_YOUTUBE_API_KEY?.trim();
const endpoint=process.env.EXPO_PUBLIC_YOUTUBE_FEED_URL?.trim();
type Row={contentDetails?:{relatedPlaylists?:{uploads?:string}},snippet?:{title?:string;description?:string;resourceId?:{videoId?:string};videoOwnerChannelId?:string}};
type Source={handle:string;playlist:string;items:Row[]};
type Feed={items:Clip[];fallback:boolean;time:number};
export function segment(description:string){
  const m=/(?:^|[^\d:])(?:(\d{1,2}):)?(\d{1,2}):([0-5]\d)(?![\d:])/.exec(description);
  const start=m?Number(m[1]||0)*3600+Number(m[2])*60+Number(m[3]):30;
  return {start,end:start+50};
}
async function request(url:string,headers:Record<string,string>={}){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const res=await fetch(url,{headers,signal:controller.signal});
    if(!res.ok)throw Error('YouTube '+res.status);
    return await res.json();
  }finally{clearTimeout(timer);}
}
async function google(path:string):Promise<Row[]>{
  const json=await request('https://www.googleapis.com/youtube/v3/'+path,{'X-Goog-Api-Key':localKey||''});
  if(!Array.isArray(json.items))throw Error('Javob bo‘sh');
  return json.items;
}
const playlistKey=(handle:string)=>'vaqti.uploads.'+handle;
async function channelFeed(channel:Channel,remote?:Source[]):Promise<Clip[]>{
  const {handle}=channel;
  const key=playlistKey(handle);
  let playlist=await AsyncStorage.getItem(key).catch(()=>null);
  let items:Row[];
  if(remote){
    const match=remote.find(x=>x.handle===handle);
    if(!match)throw Error('Kanal topilmadi');
    playlist=match.playlist;
    items=match.items;
  }else{
    if(!playlist){
      const rows=await google('channels?part=contentDetails&forHandle='+encodeURIComponent(handle));
      playlist=rows[0]?.contentDetails?.relatedPlaylists?.uploads||null;
    }
    if(!playlist)throw Error('Pleylist topilmadi');
    await AsyncStorage.setItem(key,playlist).catch(()=>{});
    items=await google('playlistItems?part=snippet&maxResults=5&playlistId='+encodeURIComponent(playlist));
  }
  if(!playlist||!/^UU[\w-]{22}$/.test(playlist))throw Error('Pleylist yaroqsiz');
  if(remote)await AsyncStorage.setItem(key,playlist).catch(()=>{});
  return items.slice(0,5).flatMap(({snippet})=>{
    const videoId=snippet?.resourceId?.videoId;
    if(!videoId||!/^[-\w]{11}$/.test(videoId)||!snippet?.title||/^(Deleted|Private) video$/i.test(snippet.title))return [];
    if(snippet.videoOwnerChannelId && snippet.videoOwnerChannelId!=='UC'+playlist.slice(2))return [];
    return [{...channel,videoId,title:snippet.title,...segment(snippet.description||'')}];
  });
}
function shuffle(list:Clip[]){
  const items=Array.from(new Map(list.map(item=>[item.videoId,item])).values());
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [items[i],items[j]]=[items[j],items[i]];
  }
  return items;
}
async function load():Promise<Feed>{
  const saved=await AsyncStorage.getItem(KEY).catch(()=>null);
  if(saved){
    try{
      const cache:Feed=JSON.parse(saved);
      const age=Date.now()-cache.time;
      if(age>=0 && age<DAY && cache.items?.length && cache.items.every(v=>CHANNELS.some(c=>c.handle===v.handle&&c.category===v.category)&&/^[\w-]{11}$/.test(v.videoId)))return cache;
    }catch{}
  }
  const backup={items:shuffle(FALLBACK_VIDEOS),fallback:true,time:Date.now()};
  if(!endpoint&&!localKey)return backup;
  let remote:Source[]|undefined;
  if(endpoint){
    try{
      const anon=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
      const response=await request(endpoint,anon?{Authorization:'Bearer '+anon,apikey:anon}:{});
      if(!Array.isArray(response.channels))throw Error('Kanal ma’lumoti yo‘q');
      remote=response.channels;
    }catch{if(!localKey)return backup;}
  }
  const results=await Promise.allSettled(CHANNELS.map(channel=>channelFeed(channel,remote)));
  const videos=results.flatMap(r=>r.status==='fulfilled'?r.value:[]);
  if(!videos.length)return backup;
  const extra=FALLBACK_VIDEOS.filter(v=>!videos.some(item=>item.category===v.category));
  const feed={items:shuffle(videos.concat(extra)),time:Date.now(),fallback:extra.length>0};
  await AsyncStorage.setItem(KEY,JSON.stringify(feed)).catch(()=>{});
  return feed;
}
let pending:Promise<Feed>|undefined;
export function getFeed(){
  if(!pending)pending=load().finally(()=>{pending=undefined;});
  return pending;
}
