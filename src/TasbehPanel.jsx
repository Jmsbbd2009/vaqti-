import React, { useRef } from 'react';
import { Animated, Pressable, Switch, Text, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

const RADIUS = 106;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function TasbehPanel({ s, c, count, goal, zikr, zikrs, goalInput, setGoalInput, onCount, onChoose, onSaveGoal, onReset, lockEnabled, onToggleLock, button }) {
  const scale = useRef(new Animated.Value(1)).current;
  const progress = Math.min(1, count / Math.max(1, goal));
  const animate = value => Animated.spring(scale, { toValue: value, friction: 5, useNativeDriver: true }).start();
  return <>
    <View style={s.wrap}>{zikrs.map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: value === zikr }} onPress={() => onChoose(value)} style={[s.chip, value === zikr && s.chipActive]}><Text style={[s.chipText, value === zikr && s.chipTextActive]}>{value}</Text></Pressable>)}</View>
    <View style={{ alignItems: 'center', paddingVertical: 9 }}>
      <View style={{ width: 264, height: 264, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={264} height={264} viewBox="0 0 264 264" style={{ position: 'absolute' }}>
          <Circle cx={132} cy={132} r={RADIUS} fill="none" stroke={c.pale} strokeWidth={12} />
          <Circle cx={132} cy={132} r={RADIUS} fill="none" stroke={c.gold} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`} strokeDashoffset={CIRCUMFERENCE * (1 - progress)} rotation={-90} origin="132,132" />
        </Svg>
        <Animated.View style={{ transform: [{ scale }] }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Tasbeh sanash, bir qo‘shish" onPressIn={() => { animate(.94); onCount(); }} onPressOut={() => animate(1)} style={{ width: 186, height: 186, borderRadius: 93, backgroundColor: c.green, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: .15, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } }}>
            <Text style={{ color: c.gold, fontSize: 10, fontWeight: '800', letterSpacing: 2 }}>BUGUNGI SANOQ</Text>
            <Text style={{ color: '#FFFFFF', fontSize: 62, fontWeight: '300', fontVariant: ['tabular-nums'], marginVertical: 2 }}>{count}</Text>
            <Text style={{ color: '#D9E8DD', fontSize: 13, fontWeight: '700' }}>BOSING  +1</Text>
          </Pressable>
        </Animated.View>
      </View>
      <Text style={{ color: c.text, fontSize: 18, fontWeight: '800', marginTop: 14 }}>{count} / {goal}</Text>
      <Text style={s.small}>{count >= goal ? 'Kunlik maqsad bajarildi' : `${Math.round(progress * 100)}% bajarildi`}</Text>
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
