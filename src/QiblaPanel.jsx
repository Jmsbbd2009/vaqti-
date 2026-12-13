import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { qiblaInstruction, signedTurn } from './qiblaUi.js';

export default function QiblaPanel({ bearing, heading, accuracy, trueHeading, isGps, city, onLocate, c, s }) {
  const turn = signedTurn(bearing, heading);
  const aligned = turn !== null && Math.abs(turn) <= 8 && accuracy >= 2;
  const instruction = qiblaInstruction(bearing, heading, accuracy);
  return <>
    <View style={[s.card, { alignItems: 'center', paddingVertical: 23 }]}>
      <Text style={{ color: c.muted, fontSize: 11, letterSpacing: 1.8, fontWeight: '800' }}>KA’BA TOMON</Text>
      <View style={{ width: 240, height: 240, marginVertical: 12 }}>
        <Svg width={240} height={240} viewBox="0 0 240 240">
          <Circle cx={120} cy={120} r={108} fill={c.bg} stroke={aligned ? c.gold : c.pale} strokeWidth={8} />
          <Circle cx={120} cy={120} r={91} fill="none" stroke={c.line} strokeWidth={1} />
          {Array.from({ length: 24 }, (_, index) => {
            const angle = index * Math.PI / 12;
            const start = index % 3 === 0 ? 86 : 93;
            return <Line key={index} x1={120 + start * Math.sin(angle)} y1={120 - start * Math.cos(angle)} x2={120 + 99 * Math.sin(angle)} y2={120 - 99 * Math.cos(angle)} stroke={index === 0 ? c.gold : c.muted} strokeWidth={index % 3 === 0 ? 2 : 1} />;
          })}
          <G transform={`rotate(${turn ?? bearing} 120 120)`}>
            <Path d="M120 29 L105 80 L120 70 L135 80 Z" fill={c.gold} />
            <Path d="M120 211 L113 153 L120 164 L127 153 Z" fill={c.muted} opacity={0.45} />
          </G>
          <Circle cx={120} cy={120} r={12} fill={c.green} stroke={c.gold} strokeWidth={4} />
        </Svg>
        <Text style={{ position: 'absolute', top: 66, left: 0, right: 0, textAlign: 'center', color: c.muted, fontSize: 11 }}>TELEFON UCHI</Text>
      </View>
      <Text style={{ color: aligned ? c.green : c.text, fontSize: 21, fontWeight: '800', textAlign: 'center' }}>{instruction}</Text>
      <Text style={[s.small, { textAlign: 'center', marginTop: 9 }]}>Telefonning yuqori chetini strelka yo‘nalishiga burang.</Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
        <View style={{ flex: 1, backgroundColor: c.pale, borderRadius: 13, padding: 12 }}><Text style={s.small}>Qibla burchagi</Text><Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>{Math.round(bearing)}°</Text></View>
        <View style={{ flex: 1, backgroundColor: c.pale, borderRadius: 13, padding: 12 }}><Text style={s.small}>Kompas</Text><Text style={{ color: c.text, fontSize: 19, fontWeight: '800' }}>{heading === null ? '—' : `${Math.round(heading)}°`}</Text></View>
      </View>
    </View>
    <View style={s.card}>
      <Text style={s.h2}>Joylashuv va aniqlik</Text>
      <Text style={s.body}>{isGps ? 'GPS koordinatalari' : `${city} shahri markazi`} asosida qibla hisoblandi.</Text>
      <Pressable accessibilityRole="button" onPress={onLocate} style={s.buttonSecondary}><Text style={[s.buttonTextSecondary, { textAlign: 'center', padding: 12 }]}>⌖ GPS joylashuvini yangilash</Text></Pressable>
      <Text style={s.small}>{heading === null ? 'Kompas sensori bo‘lmasa burchakni shimolga nisbatan qo‘lda belgilang.' : accuracy < 2 ? 'Sensor aniqligi past. Telefonni 8 shaklida harakatlantiring va metall buyumlardan uzoqlashing.' : !trueHeading ? 'Magnit kompas ishlatilmoqda; magnit shimol haqiqiy shimoldan farq qilishi mumkin. GPS ruxsatini va sensorni tekshiring.' : 'Haqiqiy shimol bo‘yicha kompas faol. Atrofdagi magnit buyumlar yo‘nalishga ta’sir qilishi mumkin.'}</Text>
    </View>
  </>;
}
