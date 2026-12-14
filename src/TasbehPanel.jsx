import React, {useMemo,useRef,useState} from 'react';
import {Animated,Easing,Modal,NativeModules,Pressable,StatusBar,Switch,Text,TextInput,View,useWindowDimensions} from 'react-native';
import Svg,{Circle,Defs,Ellipse,RadialGradient,Path,Stop} from 'react-native-svg';
import {point,roundInfo} from './pearls.js';

const phrases=['سُبْحَانَ اللَّهِ','الْحَمْدُ لِلَّهِ','اللَّهُ أَكْبَرُ','أَسْتَغْفِرُ اللَّهَ','لَا إِلَٰهَ إِلَّا اللَّهُ','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ','سُبْحَانَ اللَّهِ الْعَظِيمِ'];
const Pearl=React.memo(function Pearl({size}){
  return <Svg width={size} height={size} viewBox="0 0 100 100">
    <Defs>
      <RadialGradient id="shell" cx="36%" cy="24%" rx="78%" ry="78%">
        {['#fffdfa','#f1ede6','#d5d0c8','#aaa69f','#777674','#a29e98'].map((color,i)=>
          <Stop key={i} offset={[0,.34,.62,.82,.94,1][i]} stopColor={color}/>)}
      </RadialGradient>
      <RadialGradient id="lustre" cx="50%" cy="50%" rx="50%" ry="50%">
        <Stop offset="0" stopColor="#fff" stopOpacity=".85"/><Stop offset="1" stopColor="#fff" stopOpacity="0"/>
      </RadialGradient>
    </Defs>
    <Circle cx="50" cy="50" r="49.5" fill="url(#shell)"/>
    <Ellipse cx="30" cy="24" rx="23" ry="19" fill="url(#lustre)"/>
    <Path d="M10 56 Q34 77 62 62 T97 42 Q83 91 47 86 Q21 84 10 56" fill="#fff7ea" opacity=".13"/>
    <Path d="M64 75 Q77 72 86 60 M70 79 Q79 76 83 70" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".48" fill="none"/>
  </Svg>
});

function Strand({motion,scale}){
  const beads=useMemo(()=>Array.from({length:14},(_,index)=>{
    const i=index-7, inputRange=[0,.125,.25,.375,.5,.625,.75,.875,1];
    const axis=n=>motion.interpolate({inputRange,outputRange:inputRange.map(t=>(point(i,t)[n]-23.5)*scale)});
    return {position:'absolute',top:0,left:0,transform:[{translateX:axis(0)},{translateY:axis(1)}]};
  }),[motion,scale]);
  return <View pointerEvents="none" style={{width:360*scale,height:248*scale,overflow:'hidden'}}>
    <Svg width="100%" height="100%" viewBox="0 0 360 248">
      <Circle cx="302" cy="492" r="420" stroke="#99938B" strokeWidth="1.15" fill="none"/>
    </Svg>
    {beads.map((style,i)=><Animated.View key={i} style={style}><Pearl size={47*scale}/></Animated.View>)}
  </View>
}

export default function TasbehPanel({ autoSize,autoStep,setMode,sound,setSound,upcoming,pulse,setPulse,mark,onMark,onUndo,s,c,count,goal,zikr,zikrs,goalInput,setGoalInput,onCount,onChoose,onSaveGoal,onReset,lockEnabled,onToggleLock,button }) {
  const [focus,setFocus]=useState(false);
  const {width,height}=useWindowDimensions();
  const motion=useRef(new Animated.Value(1)).current;
  const order=zikrs.slice(0,autoSize);
  const next=order[(order.indexOf(zikr)+1)%order.length];
  if(autoSize) goal=33;
  const {round,pos,done}=autoSize?{round:order.indexOf(zikr)+1,pos:autoStep,done:false}:roundInfo(count,goal);
  const remaining=goal-pos;
  function tap(){
    onCount();
    motion.setValue(0);
    Animated.timing(motion,{toValue:1,duration:190,easing:Easing.out(Easing.quad),useNativeDriver:true}).start();
    if(sound) NativeModules.VaqtiCounter?.click?.(autoSize?autoStep===32:(count+1)%goal===0);
  }
  const choices=(values,active,choose)=><View style={s.wrap}>{values.map(v=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:active===v}} style={[s.chip,active===v&&s.chipActive]} onPress={()=>choose(v)}><Text style={[s.chipText,active===v&&s.chipTextActive]}>{v||'O‘chiq'}</Text></Pressable>)}</View>;
  function stage(full){
    const scale=Math.min(width/360,full?(height-60)/248:1.6);
    return <Pressable accessibilityRole="button" accessibilityLabel={'Tasbeh sanash, bir qo‘shish. '+zikr+' '+pos+' / '+goal} onPress={tap}
      style={{backgroundColor:'#000',justifyContent:'center',alignItems:'center',height:full?'100%':248*scale+42}}>
      <View pointerEvents="none" style={{width:360*scale,height:248*scale}}>
        <Strand motion={motion} scale={scale}/>
        <View style={{position:'absolute',left:20*scale,top:12*scale,width:172*scale}}>
          <Text numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false} style={{color:'#fff',fontSize:36*scale,fontVariant:['tabular-nums']}}>{pos}<Text style={{fontSize:18*scale,color:'#C9C6C2'}}> / {goal}</Text></Text>
          <Text allowFontScaling={false} style={{color:'#D9C49E',fontSize:13*scale}}>{autoSize ? round+' / '+autoSize+' zikr' : round+'-davra'}{done?'  ✓':''}</Text>
        </View>
        <View style={{position:'absolute',right:10*scale,top:125*scale,width:181*scale,alignItems:'center'}}>
          <Text numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false} style={{fontSize:24*scale,color:'#FFF9EF',lineHeight:44*scale}}>{phrases[zikrs.indexOf(zikr)]}</Text>
          <Text numberOfLines={1} adjustsFontSizeToFit allowFontScaling={false} style={{color:'#fff',fontSize:17*scale}}>{zikr}</Text>
          <Text allowFontScaling={false} style={{color:'#BEB7AB',fontSize:12*scale,marginTop:7*scale}}>Jami  {count}</Text>
        </View>
      </View>
    </Pressable>
  }
  const control=(label,action)=><Pressable accessibilityRole="button" onPress={action} style={{padding:14}}><Text style={{color:'#F4E6CC',fontSize:14}}>{label}</Text></Pressable>;
  return <>
    <View style={{marginHorizontal:-20,marginTop:-20,backgroundColor:'#000'}}>
      <View style={{paddingHorizontal:7,flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        {control(sound?'Ovoz  ·  Yoniq':'Ovoz  ·  O‘chiq',()=>setSound(!sound))}
        {control('To‘liq ekran  ↗',()=>setFocus(true))}
      </View>
      {!focus && stage(false)}
      <Text style={{color:'#aaa6a0',textAlign:'center',paddingBottom:19,fontSize:12}}>{autoSize?'Keyingi zikr · '+next:done?'Davra tugadi. Davom etish uchun teging':'Har tegishda bir dona o‘tadi'}</Text>
    </View>
    <Modal visible={focus} animationType="fade" onRequestClose={()=>setFocus(false)}>
      <View style={{flex:1,backgroundColor:'#000'}}>
        {focus && <><StatusBar hidden/>{stage(true)}
          <View style={{position:'absolute',top:22,left:10}}>{control('‹   Qaytish',()=>setFocus(false))}</View></>}
      </View>
    </Modal>
    <View>
      <Text style={s.settingLabel}>33 tadan keyin avtomatik o‘tish</Text>
      {choices(['O‘chiq','3 zikr','Barchasi'],autoSize===3?'3 zikr':autoSize?'Barchasi':'O‘chiq',v=>setMode(v==='3 zikr'?3:v==='Barchasi'?zikrs.length:0))}
      <Text style={s.small}>{autoSize?order.join(' → ')+' ↻':'Zikrni o‘zingiz almashtirasiz.'}</Text>
    </View>
    {choices(zikrs,zikr,onChoose)}
    <View style={s.card}>
      <Text style={s.h2}>Sanoq belgisi</Text>
      <Text style={s.body}>Belgilangan joydan beri  +{Math.max(0,count-mark)}</Text>
      <Text style={s.small}>Jami sanoqni saqlab, shu yerdan alohida hisob boshlang. Har bir zikrning belgisi alohida.</Text>
      <View style={s.wrap}>{button('Belgi qo‘yish',onMark,true)}{button('−1 qaytarish',onUndo,true)}</View>
      {upcoming && !done && <Text style={s.body}>{upcoming.name}gacha {Math.ceil(upcoming.remaining)} daqiqa. Shu davrani tugatish uchun daqiqasiga taxminan {Math.ceil(remaining/Math.max(1,upcoming.remaining))} ta.</Text>}
      <Text style={s.settingLabel}>Kuchli tebranish oralig‘i</Text>
      {choices([0,7,10,33],pulse,setPulse)}
    </View>
    <View style={s.card}><Text style={s.h2}>{autoSize?"Har bir zikr 33 marta":"Maqsadni moslash"}</Text><View style={s.wrap}>{!autoSize && <><TextInput accessibilityLabel="Davra maqsadi" keyboardType="number-pad" value={goalInput} onChangeText={setGoalInput} style={[s.input, { width: 105, textAlign: 'center' }]}/>{button('Saqlash', onSaveGoal, true)}</>}{button('Nolga tushirish', onReset, true)}</View></View>
    <View style={s.card}><View style={s.setting}><View style={{ flex: 1 }}><Text style={s.settingLabel}>Qulf ekranida tasbeh</Text><Text style={s.small}>Bildirishnomani bosib sanash</Text></View><Switch value={lockEnabled} onValueChange={onToggleLock} trackColor={{ true: c.green }}/></View><Text style={s.small}>Qulf ekranidagi ko‘rinishni telefon sozlamalari belgilaydi.</Text></View>
  </>;
}
