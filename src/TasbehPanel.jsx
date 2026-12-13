import React, { useRef } from 'react';
import { Animated, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const beads = [[14, 215], [66, 188], [120, 161], [175, 137], [231, 115], [285, 102], [337, 98]];
export default function TasbehPanel({ s, c, count, goal, zikr, zikrs, goalInput, setGoalInput, onCount, onChoose, onSaveGoal, onReset, lockEnabled, onToggleLock, button }) {
  const scale = useRef(new Animated.Value(1)).current;
  const animate = value => Animated.spring(scale, { toValue: value, friction: 7, useNativeDriver: true }).start();
  return <>
    <View style={s.wrap}>{zikrs.map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: value === zikr }} onPress={() => onChoose(value)} style={[s.chip, value === zikr && s.chipActive]}><Text style={[s.chipText, value === zikr && s.chipTextActive]}>{value}</Text></Pressable>)}</View>
    <View style={{ backgroundColor: '#050807', borderRadius: 30, paddingTop: 27, paddingBottom: 24, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: 28 }}><Text style={{ color: '#C7D2CD', fontSize: 12, letterSpacing: 2, fontWeight: '700' }}>BUGUNGI TASBEH</Text><Text style={{ color: '#FFFDF6', fontSize: 45, fontWeight: '300', fontVariant: ['tabular-nums'] }}>{count}<Text style={{ fontSize: 21, color: '#AABCB3' }}> / {goal}</Text></Text></View>
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tasbeh sanash, bir qo‘shish" onPressIn={() => animate(.98)} onPress={onCount} onPressOut={() => animate(1)} style={{ height: 300, justifyContent: 'center' }}>
          <Svg width="100%" height={278} viewBox="0 0 340 300" preserveAspectRatio="xMidYMid slice">
            <Defs><LinearGradient id="pearl" x1="0" x2="0.9" y1="0" y2="1"><Stop offset="0" stopColor="#FFFDF5"/><Stop offset="0.48" stopColor="#D9D9CF"/><Stop offset="1" stopColor="#A0A9A3"/></LinearGradient><LinearGradient id="shine" x1="0" x2="1" y1="0" y2="1"><Stop offset="0" stopColor="#F2D79E"/><Stop offset="1" stopColor="#CE9F56"/></LinearGradient></Defs>
            <Path d="M-28 245 Q 122 135 370 90" stroke="#87948E" strokeWidth={3} fill="none" opacity={.75}/>
            {beads.map(([x,y], i) => <React.Fragment key={i}><Circle cx={x + 3} cy={y + 7} r={37} fill="#36413D" opacity={.35}/><Circle cx={x} cy={y} r={36} fill={(count % Math.max(1, goal)) > i ? 'url(#shine)' : 'url(#pearl)'}/><Circle cx={x - 11} cy={y - 13} r={9} fill="white" opacity={.27}/></React.Fragment>)}
          </Svg>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 5, alignItems: 'center' }}><Text style={{ color: '#F7E8CB', fontFamily: 'serif', fontSize: 24 }}>{zikr}</Text><Text style={{ color: '#9CB0A7', marginTop: 5 }}>Munchoqlarga teging  ·  +1</Text></View>
        </Pressable>
      </Animated.View>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: '#29443A', marginHorizontal: 28, marginTop: 18 }}><View style={{ height: 5, width: String(Math.min(100, count / Math.max(1, goal) * 100)) + '%', borderRadius: 3, backgroundColor: '#D9B775' }}/></View>
      <Text style={{ color: '#A9BDB2', textAlign: 'center', marginTop: 12 }}>{count >= goal ? 'Maqsad bajarildi' : String(Math.round(count / Math.max(1, goal) * 100)) + '% bajarildi'}</Text>
    </View>
    <View style={s.card}><Text style={s.h2}>Maqsadni moslash</Text><View style={s.wrap}><TextInput accessibilityLabel="Kunlik maqsad" keyboardType="number-pad" value={goalInput} onChangeText={setGoalInput} style={[s.input, { width: 105, textAlign: 'center' }]}/>{button('Saqlash', onSaveGoal, true)}{button('Nolga tushirish', onReset, true)}</View></View>
    <View style={s.card}><View style={s.setting}><View style={{ flex: 1 }}><Text style={s.settingLabel}>Qulf ekranida tasbeh</Text><Text style={s.small}>Bildirishnomani bosib sanash</Text></View><Switch value={lockEnabled} onValueChange={onToggleLock} trackColor={{ true: c.green }}/></View><Text style={s.small}>Qulf ekranidagi ko‘rinishni telefon sozlamalari belgilaydi.</Text></View>
  </>;
}
