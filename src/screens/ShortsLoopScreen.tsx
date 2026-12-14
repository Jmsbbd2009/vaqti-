import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import YoutubePlayer, { type YoutubeIframeRef } from 'react-native-youtube-iframe';
import { CHANNELS, FALLBACK_VIDEOS, type Category, type Clip } from '../config/channelsWhitelist';
import { getFeed } from '../services/youtubeFeedService';

// The iframe wrapper normally uses 16:9 even when the native View is taller.
// Size its container, leaving the YouTube controls and iframe contents untouched.
const fitFrame = `(function(){
  const box = document.querySelector('.container');
  if (box) {
    box.style.paddingBottom = '0';
    box.style.height = '100vh';
    box.style.minHeight = '200px';
    box.style.minWidth = '200px';
  }
})(); true;`;
const tabs: [Category | 'all', string][] = [
  ['all', 'Hammasi'],
  ['official', "Rasmiy ma'ruzalar"],
  ['stories', 'Hikoya & Podkast'],
  ['growth', 'Rivojlanish'],
];
type Props = { item: Clip; active: boolean; warm: boolean; width: number; height: number };
function Video({ item, active, warm, width, height }: Props) {
  const player = useRef<YoutubeIframeRef>(null);
  const fullRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [isFullMode, setFullMode] = useState(false);
  const [failed, setFailed] = useState(false);
  const [play, setPlay] = useState(true);
  const [start, setStart] = useState(item.start);
  const end = start === item.start ? item.end : start + 50;
  const [attempt, setAttempt] = useState(0);
  const [ended, setEnded] = useState(false);
  const videoHeight = Math.min(height - 96, Math.floor(width * 16 / 9));
  const checkDuration = () => {
    const ref = player.current;
    if (!ref || start === 0) return;
    ref
      .getDuration()
      .then((duration) => {
        if (player.current === ref && duration > 0 && duration <= start) {
          setStart(0);
          if (!fullRef.current && active) ref.seekTo(0, true);
        }
      })
      .catch(() => {});
  };
  const seek = () => player.current?.seekTo(fullRef.current ? 0 : start, true);
  const wasActive = useRef(false);
  useEffect(() => {
    if (!active) {
      wasActive.current = false;
      fullRef.current = false;
      setFullMode(false);
      setEnded(false);
      setPlay(true);
    } else if (ready && !wasActive.current) {
      wasActive.current = true;
      seek();
      checkDuration();
    }
  }, [active, ready]);
  useEffect(() => {
    if (!ready || !active || isFullMode || failed) return;
    let alive = true,
      busy = false;
    const id = setInterval(async () => {
      if (busy || !player.current) return;
      busy = true;
      try {
        const t = await player.current.getCurrentTime();
        if (alive && !fullRef.current && t >= end) player.current?.seekTo(start, true);
      } catch {
      } finally {
        busy = false;
      }
    }, 500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [ready, active, isFullMode, start, end, failed]);
  useEffect(() => {
    if (ready || !active) return;
    const id = setTimeout(() => setFailed(true), 18000);
    return () => clearTimeout(id);
  }, [active, ready, attempt]);
  function toggle() {
    fullRef.current = !fullRef.current;
    setFullMode(fullRef.current);
    restart();
  }
  function restart() {
    setPlay(false);
    seek();
    setEnded(false);
    requestAnimationFrame(() => setPlay(true));
  }
  const open = () =>
    Linking.openURL('https://youtu.be/' + item.videoId + '?t=' + item.start).catch(() =>
      Alert.alert('YouTube', 'Havolani ochib bo‘lmadi.'),
    );
  const actions = (
    <View style={styles.details}>
      <Text style={styles.by}>
        {CHANNELS.find((c) => c.handle === item.handle)?.alias || item.handle} ·{' '}
        {isFullMode ? 'To‘liq video' : 'Lavha ↻'}
      </Text>
      <Text style={styles.title} numberOfLines={1}>
        {item.title}
      </Text>
      <View style={{flexDirection:'row',gap:8,alignItems:'center'}}>
        {failed ? <Pressable onPress={() => {
          wasActive.current=false;
          setFailed(false); setReady(false); setEnded(false); setPlay(true);
          setAttempt(n=>n+1);
        }} style={styles.main}><Text style={styles.dark}>Qayta urinish</Text></Pressable> :
        <Pressable disabled={!ready} accessibilityRole="button" onPress={ended ? restart : toggle} style={styles.main}>
          <Text style={styles.dark}>{ended ? 'Qayta ko‘rish' : isFullMode ? 'Loopga qaytish' : 'To‘liq ko‘rish'}</Text>
        </Pressable>}
        <Pressable accessibilityRole="link" accessibilityLabel="YouTube’da ochish" onPress={open} style={styles.link}>
          <Text style={styles.light}>YouTube ↗</Text>
        </Pressable>
      </View>
    </View>
  );
  const small = height < 452 && width >= 360;
  const w = Math.max(200,Math.floor((small ? Math.min(height, width*0.78) : videoHeight)*9/16));
  const h = Math.min(small ? height : Math.max(200,videoHeight),Math.round(w*16/9));
  if (width < 200 || height < 200 || (!small && height < 270))
    return (
      <View style={{ height, width }}>
        <Text style={styles.light}>Videoni ko‘rish uchun oynani kattalashtiring.</Text>
      </View>
    );
  return (
    <View
      style={{
        height,
        width,
        justifyContent: 'center',
        flexDirection: small ? 'row' : 'column',
        alignItems: 'center',
      }}
    >
      <View style={{ height: h, width: w, backgroundColor: '#000' }}>
        {(active || warm) && (
          <YoutubePlayer
            key={attempt}
            ref={player}
            height={h}
            width={w}
            videoId={item.videoId}
            play={active && play && !failed}
            mute={!active}
            initialPlayerParams={{ start: item.start, controls: true }}
            webViewProps={{
              allowsInlineMediaPlayback: true,
              mediaPlaybackRequiresUserAction: false,
              injectedJavaScript: fitFrame,
              scrollEnabled: false,
              onError: () => setFailed(true),
            }}
            onReady={() => {
              
              setReady(true);
              setFailed(false);

            }}
            onError={() => setFailed(true)}
            onChangeState={(state: string) => {
              if (active && state === 'ended') {
                if (fullRef.current) {
                  setEnded(true);
                  setPlay(false);
                } else restart();
              }
              if (active && state === 'playing') {
                checkDuration();
                setEnded(false);
  
              }
            }}
          />
        )}
      </View>
      <View style={{width:small ? width-w : width,flex:1,justifyContent:'center'}}>{actions}</View>
    </View>
  );
}
export default function ShortsLoopScreen({onClose}:{onClose?:()=>void}) {
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [videos, setVideos] = useState<Clip[]>([]);
  const [fallback, setFallback] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [foreground, setForeground] = useState(
    AppState.currentState !== 'background' && AppState.currentState !== 'inactive',
  );
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let live = true;
    getFeed(refresh > 0)
      .then((feed) => {
        if (live) {
          setActiveIndex(feed.items.length); setVideos(feed.items);
          setFallback(feed.fallback);
        }
      })
      .catch(() => {
        if (live) {
          setActiveIndex(FALLBACK_VIDEOS.length); setVideos(FALLBACK_VIDEOS);
          setFallback(true);
        }
      });
    const sub = AppState.addEventListener('change', (v) => setForeground(v === 'active'));
    return () => {
      live = false;
      sub.remove();
    };
  }, [refresh]);
  const visible = useRef(
    ({ viewableItems }: { viewableItems: ReadonlyArray<{ index?: number | null }> }) => {
      setActiveIndex(viewableItems[0]?.index ?? -1);
    },
  ).current;
  const config = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const pool = category === 'all' ? videos : videos.filter((v) => v.category === category);
  const data = React.useMemo(() => Array.from({length:pool.length*3},(_,i)=>pool[i%pool.length]),[videos,category]);
  const list = useRef<FlatList<Clip>>(null);
  return (
    <View style={{ flex: 1, backgroundColor: '#061211' }}>
      <View style={{flexDirection:'row',alignItems:'center'}}>
        {onClose && <Pressable onPress={onClose} accessibilityLabel="Orqaga" style={{paddingHorizontal:15,paddingVertical:6}}><Text style={{fontSize:26,color:'#fff'}}>‹</Text></Pressable>}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 10, paddingVertical: 6, gap: 8 }}
        >
          {tabs.map(([key, label]) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: key === category }}
              onPress={() => {
                if (key !== category) {
                  setActiveIndex(key==='all'?videos.length:videos.filter(v=>v.category===key).length);
                  setCategory(key);
                }
              }}
              style={[styles.pill, key === category && styles.selected]}
            >
              <Text style={key === category ? styles.dark : styles.light}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      {fallback && (
        <Pressable
          onPress={() => {
            setVideos([]);
            setFallback(false);
            setActiveIndex(0);
            setRefresh((n) => n + 1);
          }}
        >
          <Text style={styles.retry}>Zaxira videolar · Yangilash ↻</Text>
        </Pressable>
      )}
      <View
        style={{ flex: 1 }}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ width, height });
        }}
      >
        {!data.length ? (
          <ActivityIndicator color="#bfdfcf" />
        ) : (
          size.height > 0 && (
            <FlatList<Clip>
              key={category + ':' + size.height}
              initialScrollIndex={Math.min(data.length - 1, Math.max(0, activeIndex))}
              data={data}
              extraData={[activeIndex, foreground]}
              ref={list}
              keyExtractor={(v,i) => v.videoId+':'+i}
              disableIntervalMomentum
              decelerationRate="fast"
              removeClippedSubviews={false}
              onMomentumScrollEnd={event=>{
                const i=Math.round(event.nativeEvent.contentOffset.y/size.height);
                if(i>=2*pool.length || i===0){
                  const target=pool.length+(i%pool.length);
                  list.current?.scrollToOffset({offset:target*size.height,animated:false});
                  setActiveIndex(target);
                }
              }}
              pagingEnabled={true}
              windowSize={3}
              maxToRenderPerBatch={2}
              initialNumToRender={2}
              showsVerticalScrollIndicator={false}
              viewabilityConfig={config}
              onViewableItemsChanged={visible}
              getItemLayout={(_, index) => ({ length: size.height, offset: size.height * index, index })}
              renderItem={({ item, index }) => foreground && (index===activeIndex || index===activeIndex+1) ? (
                <Video
                  warm={foreground && index === activeIndex + 1}
                  item={item}
                  active={index === activeIndex && foreground}
                  width={size.width}
                  height={size.height}
                />
              ) : <View style={{height:size.height,width:size.width}}/>}
            />
          )
        )}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  pill: { backgroundColor: '#1B3027', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 24 },
  selected: { backgroundColor: '#A5E6C9' },
  main: { backgroundColor: '#A5E6C9', flex:1,padding: 11, borderRadius: 16, alignItems: 'center' },
  details: { paddingHorizontal: 14, gap: 3 },
  title: { color: '#fff', fontSize: 16, lineHeight: 20, fontWeight: '700' },
  by: { color: '#DCC18D', fontSize: 13 },
  light: { color: '#eef9f4', fontWeight: '600' },
  dark: { color: '#103A31', fontWeight: '700' },
  link: { padding: 12, alignItems: 'center' },
  retry: { color: '#E8CC95', textAlign: 'center', padding: 6 },
});
