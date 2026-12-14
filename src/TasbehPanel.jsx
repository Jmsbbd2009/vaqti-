import React, { useRef } from 'react';
import { Animated, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Path, Stop } from 'react-native-svg';

const phrases=['سُبْحَانَ اللَّهِ','الْحَمْدُ لِلَّهِ','اللَّهُ أَكْبَرُ','أَسْتَغْفِرُ اللَّهَ'];
const points=Array.from({length:11},(_,i)=>{const t=(i-5)*.138;return [164+214*Math.sin(t),258-214*Math.cos(t)]});
export default function TasbehPanel({ upcoming, pulse, setPulse, mark, onMark, onUndo, s, c, count, goal, zikr, zikrs, goalInput, setGoalInput, onCount, onChoose, onSaveGoal, onReset, lockEnabled, onToggleLock, button }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = value => Animated.spring(scale, { toValue: value, friction: 7, useNativeDriver: true }).start();
  const round=Math.floor(count/goal), pos=count%goal;
  const choices=(values,active,choose)=><View style={s.wrap}>{values.map(v=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:active===v}} style={[s.chip,active===v&&s.chipActive]} onPress={()=>choose(v)}><Text style={[s.chipText,active===v&&s.chipTextActive]}>{v||'O‘chiq'}</Text></Pressable>)}</View>;
  const remaining=goal-pos;
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Tasbeh sanash, bir qo‘shish" onPressIn={()=>animate(.97)} onPressOut={()=>animate(1)} onPress={onCount}
      style={{backgroundColor:'#061211',borderWidth:1,borderColor:'#355348',borderRadius:28,paddingVertical:18,alignItems:'center',overflow:'hidden'}}>
      <Text style={{color:'#EAC98B',letterSpacing:2,fontWeight:'700',fontSize:11}}>DAVRA  {round+1}    ·    MAQSAD  {goal}</Text>
      <Text style={{color:'#FFF9ED',fontSize:32,lineHeight:53}}>{phrases[zikrs.indexOf(zikr)]}</Text>
      <Text style={{color:'#A5D8C5',fontSize:15}}>{zikr}</Text>
      <Animated.View style={{width:'100%',transform:[{scale}]}}>
        <Svg width="100%" height={109} viewBox="0 0 328 116">
          <Defs>{['ivory','gold'].map((k,j)=><RadialGradient key={k} id={k} cx="34%" cy="28%" rx="74%" ry="74%">
            <Stop offset="0" stopColor="#fffef8"/><Stop offset=".46" stopColor={j?'#F8CF80':'#E8E4D8'}/><Stop offset=".88" stopColor={j?'#BB7F30':'#A89F90'}/><Stop offset="1" stopColor={j?'#80531E':'#6F716A'}/>
          </RadialGradient>)}</Defs>
          <Path d="M-6 126 Q164 -35 334 126" stroke="#AB9670" strokeWidth={2} fill="none"/>
          {points.map(([x,y],i)=><Circle key={i} cx={x} cy={y} r={i===count%11?14:12} fill={i===count%11?'url(#gold)':'url(#ivory)'}/>)}
        </Svg>
      </Animated.View>
      <Text adjustsFontSizeToFit numberOfLines={1} style={{fontVariant:['tabular-nums'],color:'#FFFBF1',fontSize:52,lineHeight:61,marginTop:-46,fontWeight:'300'}}>{count}</Text>
      <Text style={{color:'#B5D8CA',fontSize:13}}>Teging  +1   ·   {remaining} ta qoldi</Text>
    </Pressable>
    {choices(zikrs,zikr,onChoose)}
    <View style={s.card}>
      <Text style={s.h2}>Sanoq belgisi</Text>
      <Text style={s.body}>Belgilangan joydan beri  +{Math.max(0,count-mark)}</Text>
      <Text style={s.small}>Jami sanoqni saqlab, shu yerdan alohida hisob boshlang. Har bir zikrning belgisi alohida.</Text>
      <View style={s.wrap}>{button('Belgi qo‘yish',onMark,true)}{button('−1 qaytarish',onUndo,true)}</View>
      {upcoming && <Text style={s.body}>{upcoming.name}gacha {Math.ceil(upcoming.remaining)} daqiqa. Shu davrani tugatish uchun daqiqasiga taxminan {Math.ceil(remaining/Math.max(1,upcoming.remaining))} ta.</Text>}
      <Text style={s.settingLabel}>Kuchli tebranish oralig‘i</Text>
      {choices([0,7,10,33],pulse,setPulse)}
    </View>
    <View style={s.card}><Text style={s.h2}>Maqsadni moslash</Text><View style={s.wrap}><TextInput accessibilityLabel="Kunlik maqsad" keyboardType="number-pad" value={goalInput} onChangeText={setGoalInput} style={[s.input, { width: 105, textAlign: 'center' }]}/>{button('Saqlash', onSaveGoal, true)}{button('Nolga tushirish', onReset, true)}</View></View>
    <View style={s.card}><View style={s.setting}><View style={{ flex: 1 }}><Text style={s.settingLabel}>Qulf ekranida tasbeh</Text><Text style={s.small}>Bildirishnomani bosib sanash</Text></View><Switch value={lockEnabled} onValueChange={onToggleLock} trackColor={{ true: c.green }}/></View><Text style={s.small}>Qulf ekranidagi ko‘rinishni telefon sozlamalari belgilaydi.</Text></View>
  </>;
}
