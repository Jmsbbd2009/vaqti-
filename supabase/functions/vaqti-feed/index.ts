import {CHANNELS} from '../../../src/config/channelsWhitelist.ts';

type Entry={snippet?:{title?:string;description?:string;videoOwnerChannelId?:string;resourceId?:{videoId?:string}};contentDetails?:{relatedPlaylists?:{uploads?:string}}};
type Batch={handle:string;playlist:string;items:Entry[]};
const playlists=new Map<string,string>();
let cached:Batch[]=[];
let expires=0;
let active:Promise<Batch[]>|undefined;

async function youtube(path:string,params:Record<string,string>,key:string):Promise<Entry[]>{
  const url=new URL('https://www.googleapis.com/youtube/v3/'+path);
  url.search=new URLSearchParams(params).toString();
  const response=await fetch(url,{headers:{'X-Goog-Api-Key':key},signal:AbortSignal.timeout(7000)});
  if(!response.ok)throw Error('YouTube request failed');
  const data=await response.json();
  if(!Array.isArray(data.items))throw Error('Invalid response');
  return data.items;
}
async function load(key:string){
  const results=await Promise.allSettled(CHANNELS.map(async({handle})=>{
    let playlist=playlists.get(handle);
    if(!playlist){
      const rows=await youtube('channels',{part:'contentDetails',forHandle:handle},key);
      playlist=rows[0]?.contentDetails?.relatedPlaylists?.uploads;
      if(!playlist||!/^UU[\w-]{22}$/.test(playlist))throw Error('No playlist');
      playlists.set(handle,playlist);
    }
    const items=await youtube('playlistItems',{part:'snippet',playlistId:playlist,maxResults:'5',
      fields:'items(snippet(title,description,videoOwnerChannelId,resourceId(videoId)))'},key);
    return {handle,playlist,items};
  }));
  cached=results.flatMap(r=>r.status==='fulfilled'?[r.value]:[]);
  expires=Date.now()+(cached.length?86400000:60000);
  return cached;
}
Deno.serve(async request=>{
  if(request.method!=='GET')return new Response(null,{status:405});
  const key=Deno.env.get('YOUTUBE_API_KEY');
  if(!key)return Response.json({channels:[]},{status:503});
  if(Date.now()>=expires){
    active??=load(key).finally(()=>{active=undefined;});
    await active;
  }
  return Response.json({channels:cached},{headers:{'Cache-Control':'private, max-age=3600'}});
});
