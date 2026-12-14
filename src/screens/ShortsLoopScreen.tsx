import React,{useEffect,useRef,useState} from 'react';
import {ActivityIndicator,Alert,AppState,FlatList,Linking,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import YoutubePlayer,{type YoutubeIframeRef} from 'react-native-youtube-iframe';
import type {Category,Clip} from '../config/channelsWhitelist';
import {getFeed} from '../services/youtubeFeedService';

const tabs:[Category|'all',string][]=[['all','Hammasi'],['official',"Rasmiy ma'ruzalar"],['stories','Hikoya & Podkast'],['growth','Rivojlanish']];
type Props={item:Clip;active:boolean;width:number;height:number};
function Video({item,active,width,height}:Props){
  const player=useRef<YoutubeIframeRef>(null);
  const [ready,setReady]=useState(false);
  const [isFullMode,setFullMode]=useState(false);
  const [failed,setFailed]=useState(false);
  const [play,setPlay]=useState(true);
  const [start,setStart]=useState(item.start);
  const end=start===item.start?item.end:start+50;
  const [attempt,setAttempt]=useState(0);
  const [ended,setEnded]=useState(false);
  const videoHeight=Math.max(200,Math.ceil(width*9/16));
  const seek=()=>player.current?.seekTo(start,true);
  useEffect(()=>{
    if(!ready||!active||isFullMode||failed)return;
    let alive=true,busy=false;
    const id=setInterval(async()=>{
      if(busy||!player.current)return;
      busy=true;
      try{
        const t=await player.current.getCurrentTime();
        if(alive && t>=end)player.current?.seekTo(start,true);
      }catch{}finally{busy=false;}
    },500);
    return ()=>{alive=false;clearInterval(id);};
  },[ready,active,isFullMode,start,end,failed]);
  useEffect(()=>{
    if(ready||!active)return;
    const id=setTimeout(()=>setFailed(true),18000);
    return ()=>clearTimeout(id);
  },[active,ready,attempt]);
  function toggle(){
    if(isFullMode){seek();setEnded(false);setPlay(true);}
    setFullMode(!isFullMode);
  }
  function restart(){
    setPlay(false);
    seek();
    setEnded(false);
    requestAnimationFrame(()=>setPlay(true));
  }
  const open=()=>Linking.openURL('https://youtu.be/'+item.videoId+'?t='+item.start)
    .catch(()=>Alert.alert('YouTube','Havolani ochib bo‘lmadi.'));
  const actions=<View style={styles.details}>
    <Text style={styles.by}>{item.handle}   ·   {isFullMode?'To‘liq video':'50 soniya ↻'}</Text>
    <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
    {failed && <Pressable onPress={()=>{setFailed(false);setReady(false);setAttempt(n=>n+1);}} style={styles.link}><Text style={styles.light}>Video ochilmadi. Qayta urinish</Text></Pressable>}
    {ended && <Pressable onPress={restart} style={styles.link}><Text style={styles.light}>Qayta ko‘rish</Text></Pressable>}
    <Pressable accessibilityRole="button" onPress={toggle} style={styles.main}><Text style={styles.dark}>{isFullMode?'Loopga qaytish':"Davomini shu yerda ko'rish"}</Text></Pressable>
    <Pressable accessibilityRole="link" onPress={open} style={styles.link}><Text style={styles.light}>YouTube'da ochish ↗</Text></Pressable>
  </View>;
  const small=height<420 && width>=420;
  const w=small?Math.floor(width*.53):width;
  const h=small?Math.max(200,Math.min(height,Math.ceil(w*9/16))):videoHeight;
  if(width<200||height<200)return <View style={{height,width}}><Text style={styles.light}>Videoni ko‘rish uchun oynani kattalashtiring.</Text></View>;
  return <View style={{height,width,justifyContent:'center',flexDirection:small?'row':'column',alignItems:'center'}}>
    <View style={{height:h,width:w,backgroundColor:'#000'}}>
      {active && <YoutubePlayer key={attempt} ref={player} height={h} width={w} videoId={item.videoId}
        play={active&&play} initialPlayerParams={{start:item.start,controls:true}}
        webViewProps={{allowsInlineMediaPlayback:true,mediaPlaybackRequiresUserAction:false,scrollEnabled:false}}
        onReady={()=>{
          player.current?.seekTo(item.start,true);
          setReady(true);setFailed(false);
          player.current?.getDuration().then(duration=>{
            if(duration>0&&duration<=item.start){setStart(0);player.current?.seekTo(0,true);}
          }).catch(()=>{});
        }}
        onError={()=>setFailed(true)}
        onChangeState={(state:string)=>{
          if(state==='ended'){
            if(isFullMode){setEnded(true);setPlay(false);}
            else restart();
          }
          if(state==='playing')setEnded(false);
        }}/>}
    </View>
    <ScrollView style={{maxHeight:small?height:Math.max(0,height-h),width:small?width-w:width,flexGrow:0}} scrollEnabled={small||height-h<240} nestedScrollEnabled contentContainerStyle={{justifyContent:'center'}}>{actions}</ScrollView>
  </View>;
}
export default function ShortsLoopScreen(){
  const [category,setCategory]=useState<Category|'all'>('all');
  const [videos,setVideos]=useState<Clip[]>([]);
  const [fallback,setFallback]=useState(false);
  const [activeIndex,setActiveIndex]=useState(0);
  const [foreground,setForeground]=useState(AppState.currentState==='active');
  const [size,setSize]=useState({width:0,height:0});
  const [refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let live=true;
    getFeed().then(feed=>{if(live){setVideos(feed.items);setFallback(feed.fallback);}});
    const sub=AppState.addEventListener('change',v=>setForeground(v==='active'));
    return ()=>{live=false;sub.remove();};
  },[refresh]);
  const visible=useRef(({viewableItems}:{viewableItems:ReadonlyArray<{index?:number|null}>})=>{
    setActiveIndex(viewableItems[0]?.index??-1);
  }).current;
  const config=useRef({itemVisiblePercentThreshold:60}).current;
  const data=category==='all'?videos:videos.filter(v=>v.category===category);
  return <View style={{flex:1,backgroundColor:'#061211'}}>
    <View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{padding:12,gap:8}}>
      {tabs.map(([key,label])=><Pressable key={key} accessibilityRole="tab" accessibilityState={{selected:key===category}} onPress={()=>{if(key!==category){setActiveIndex(0);setCategory(key);}}} style={[styles.pill,key===category&&styles.selected]}><Text style={key===category?styles.dark:styles.light}>{label}</Text></Pressable>)}
    </ScrollView></View>
    {fallback&&<Pressable onPress={()=>{setVideos([]);setFallback(false);setActiveIndex(0);setRefresh(n=>n+1);}}><Text style={styles.retry}>Zaxira videolar · Yangilash ↻</Text></Pressable>}
    <View style={{flex:1}} onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize({width,height});}}>
      {!data.length?<ActivityIndicator color="#bfdfcf"/>:size.height>0&&<FlatList<Clip>
        key={category+':'+size.height} data={data} extraData={[activeIndex,foreground]}
        keyExtractor={v=>v.videoId} pagingEnabled={true} windowSize={3} maxToRenderPerBatch={2}
        initialNumToRender={1} showsVerticalScrollIndicator={false}
        viewabilityConfig={config} onViewableItemsChanged={visible}
        getItemLayout={(_,index)=>({length:size.height,offset:size.height*index,index})}
        renderItem={({item,index})=><Video key={item.videoId+String(index===activeIndex&&foreground)} item={item} active={index===activeIndex&&foreground} width={size.width} height={size.height}/>}/>}
    </View>
  </View>;
}
const styles=StyleSheet.create({
  pill:{backgroundColor:'#1B3027',paddingVertical:12,paddingHorizontal:16,borderRadius:24},
  selected:{backgroundColor:'#A5E6C9'},main:{backgroundColor:'#A5E6C9',padding:15,borderRadius:16,alignItems:'center'},
  details:{padding:16,gap:10},title:{color:'#fff',fontSize:20,fontWeight:'700'},
  by:{color:'#DCC18D',fontSize:13},light:{color:'#eef9f4',fontWeight:'600'},dark:{color:'#103A31',fontWeight:'700'},
  link:{padding:12,alignItems:'center'},retry:{color:'#E8CC95',textAlign:'center',padding:6}
});
