import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,Text,View} from 'react-native';
import {useEvent} from 'expo';
import {useVideoPlayer,VideoView} from 'expo-video';
import type {Video} from '../services/backend';
export default function NativeClip({item,active,width,height,onViewed}:{item:Video;active:boolean;width:number;height:number;onViewed:()=>void}) {
  const [full,setFull]=useState(false);
  const [retry,setRetry]=useState(0);
  const player=useVideoPlayer(null);
  const {isPlaying}=useEvent(player,'playingChange',{isPlaying:player.playing});
  useEffect(()=>{if(active&&isPlaying)onViewed()},[active,isPlaying]);
  const {status}=useEvent(player,'statusChange',{status:player.status});
  useEffect(()=>{
    let current=true;
    player.pause();
    player.replaceAsync(full?(item.full_url||item.source):item.source)
      .then(()=>{if(current)player.currentTime=0}).catch(()=>{});
    return ()=>{current=false;};
  },[player,item.source,item.full_url,full,retry]);
  useEffect(()=>{
    player.loop=!full;
    player.muted=!active;
    if(active&&status==='readyToPlay') player.play();
    else if(!active)player.pause();
    return ()=>{player.pause()};
  },[active,full,player,status]);
  const videoHeight=Math.min(Math.max(180,height-96),width*16/9);
  return <View style={{width,height,alignItems:'center',justifyContent:'center',backgroundColor:'#000'}}>
    <VideoView player={player} style={{height:videoHeight,width:videoHeight*9/16}} contentFit="contain" nativeControls={active}/>
    {status==='loading'&&active&&<ActivityIndicator color="#9fdbc0"/>}
    <Text numberOfLines={1} style={{color:'#fff',padding:8,fontWeight:'700'}}>{item.title}</Text>
    <Pressable onPress={()=>status==='error'?setRetry(x=>x+1):setFull(x=>!x)} style={{padding:10,backgroundColor:'#315849',borderRadius:10}}>
      <Text style={{color:'#fff'}}>{status==='error'?'Qayta urinish':full?'Lavhaga qaytish':'To‘liq ko‘rish'}</Text>
    </Pressable>
  </View>;
}
