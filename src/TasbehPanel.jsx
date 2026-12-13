import React, { useRef } from 'react';
import { Animated, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

const RADIUS = 106;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TasbehPanel({ s, c, count, goal, zikr, zikrs, goalInput, setGoalInput, onCount, onChoose, onSaveGoal, onReset, lockEnabled, onToggleLock, button }) {
  const scale = useRef(new Animated.Value(1)).current;
  const progress = Math.min(1, count / Math.max(1, goal));
  const animate = value => Animated.spring(scale, { toValue: value, friction: 5, useNativeDriver: true }).start();
  return <>
    <View style={s.wrap}>{zikrs.map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: value === zikr }} onPress={() => onChoose(value)} style={[s.chip, value === zikr && s.chipActive]}><Text style={[s.chipText, value === zikr && s.chipTextActive]}>{value}</Text></Pressable>)}</View>
    <View style={{ alignItems:'center',backgroundColor:'#0C372F',borderRadius:30,paddingVertical:18,overflow:'hidden'}}>
      <Text style={{position:'absolute',right:-34,top:-90,fontSize:218,color:'#16473F'}}>۞</Text>
      <Text style={{color:'#F5D79A',fontFamily:'serif',fontSize:23}}>{zikr}</Text>
      <View style={{ width: 264, height: 264, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={264} height={264} viewBox="0 0 264 264" style={{ position: 'absolute' }}>
          <Defs><LinearGradient id="jade" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#286557"/><Stop offset="1" stopColor="#113F35"/></LinearGradient></Defs>
          <Circle cx={132} cy={132} r={94} fill="url(#jade)" stroke="#629484" strokeWidth={1}/>
          {Array.from({length:33},(_,i)=>{const a=2*Math.PI*i/33;return <Circle key={i} cx={132+121*Math.sin(a)} cy={132-121*Math.cos(a)} r={i%11?2:4} fill={i/33<progress?'#FFD691':'#67978A'}/>})}
          <Circle cx={132} cy={132} r={RADIUS} fill="none" stroke="#39645A" strokeWidth={12} />
          <Circle cx={132} cy={132} r={RADIUS} fill="none" stroke={c.gold} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`} strokeDashoffset={CIRCUMFERENCE * (1 - progress)} rotation={-90} origin="132,132" />
        </Svg>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Tasbeh sanash, bir qo‘shish" onPressIn={() => { animate(.94); onCount(); }} onPressOut={() => animate(1)} style={{ width: 186, height: 186, borderRadius: 93, backgroundColor: "transparent", alignItems: 'center', justifyContent: 'center', elevation: 0, shadowColor: '#000', shadowOpacity: .15, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } }}>
            <Text style={{ color: c.gold, fontSize: 10, fontWeight: '800', letterSpacing: 2 }}>SANOQ</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 62, fontWeight: '300', fontVariant: ['tabular-nums'], marginVertical: 2 }}>{count}</Text>
            <Text style={{ color: '#D9E8DD', fontSize: 13, fontWeight: '700' }}>BOSING  +1</Text>
          </Pressable>
        </Animated.View>
      </View>
      <Text style={{ color: "#FFF2CD", fontSize: 18, fontWeight: '800', marginTop: 0 }}>{count} / {goal}</Text>
      <Text style={[s.small,{color:"#AED5C7"}]}>{count >= goal ? 'Maqsad bajarildi' : `${Math.round(progress * 100)}% bajarildi`}</Text>
    </View>
    <View style={s.card}>
      <Text style={s.h2}>Maqsadni moslash</Text>
      <View style={s.wrap}><TextInput accessibilityLabel="Kunlik maqsad" keyboardType="number-pad" value={goalInput} onChangeText={setGoalInput} style={[s.input, { width: 105, textAlign: 'center' }]} />{button('Saqlash', onSaveGoal, true)}{button('Nolga tushirish', onReset, true)}</View>
      <Text style={s.small}>Sanoq shu telefonda saqlanadi. Tugmani bosishingiz bilan ortadi.</Text>
    </View>
    <View style={s.card}>
      <View style={s.setting}><View style={{ flex: 1 }}><Text style={s.settingLabel}>Qulf ekranida tasbeh</Text><Text style={s.small}>Bildirishnomadagi “+1 Tasbeh” tugmasi</Text></View><Switch value={lockEnabled} onValueChange={onToggleLock} trackColor={{ true: c.green }} /></View>
      <Text style={s.small}>Android bildirishnomalari yoqilgan bo‘lishi kerak. Qulf ekranidagi ko‘rinishni telefon sozlamalari belgilaydi.</Text>
    </View>
  </>;
}
