import React,{useRef,useState} from 'react';
import {Animated,Modal,Pressable,StyleSheet,Text,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Svg,{Circle,Defs,Path,RadialGradient,Stop} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import {useAudioPlayer} from 'expo-audio';
const phrases=[
 ['Subhanalloh','سُبْحَانَ اللَّهِ'],['Alhamdulillah','الْحَمْدُ لِلَّهِ'],['Allohu akbar','اللَّهُ أَكْبَرُ'],
 ['Astag‘firulloh','أَسْتَغْفِرُ اللَّهَ'],['La ilaha illalloh','لَا إِلَٰهَ إِلَّا اللَّهُ'],
 ['Subhanallohi va bihamdihi','سُبْحَانَ اللَّهِ وَبِحَمْدِهِ'],['Subhanallohil azim','سُبْحَانَ اللَّهِ الْعَظِيمِ'],
 ['Qisqa salovat','اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ'],['Salovatulloh','صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ'],
 ['Salovatul Ibrohimiya','اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ، اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ'],
 ['Salovat va salom','اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ'],
];
type State={zikr:string;goal:number;counts:Record<string,number>;pearlSound?:boolean;pearlMode?:number;pearlPulse?:number;pearlMarks?:Record<string,number>};
export default function TasbehPanel({state,update,friday}:{state:State;update:(change:(state:State)=>Partial<State>)=>void;friday?:string}) {
 const [focus,setFocus]=useState(false);
 const [goal,setGoal]=useState(String(state.goal));
 const move=useRef(new Animated.Value(0)).current;
 const audio=useAudioPlayer(require('../../assets/beadtap.wav'));
 const {width}=useWindowDimensions();
 const total=state.counts[state.zikr]||0;
 const target=state.goal>0?state.goal:33;
 const round=Math.floor(total/target)+1;
 const sound=state.pearlSound!==false;
 const cardHeight=Math.min(600,width*1.18);
 function add(){
   update(current=>{
     const n=(current.counts[current.zikr]||0)+1;
     const mode=current.pearlMode||0;
     const list=mode===3?phrases.slice(0,3):phrases;
     const next=list[(list.findIndex(p=>p[0]===current.zikr)+1)%list.length][0];
     return {counts:{...current.counts,[current.zikr]:n},zikr:mode&&n%current.goal===0?next:current.zikr};
   });
   if(sound){audio.seekTo(0).then(()=>audio.play()).catch(()=>{});}
   if(state.pearlPulse && (total+1)%state.pearlPulse===0)Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(()=>{});
   else Haptics.selectionAsync().catch(()=>{});
   move.setValue(1);
   Animated.timing(move,{toValue:0,duration:210,useNativeDriver:true}).start();
 }
 const button=(label:string,fn:()=>void,selected=false)=><Pressable key={label} onPress={fn} style={[s.pill,selected&&s.selected]}><Text style={s.text}>{label}</Text></Pressable>;
 const counter=<View style={[s.panel,{height:focus?Math.max(430,cardHeight):cardHeight}]}>
   <View style={s.toolbar}>{button('Ovoz · '+(sound?'Yoniq':'O‘chiq'),()=>update(()=>({pearlSound:!sound})))}{button(focus?'Yopish':'To‘liq ekran ↗',()=>setFocus(!focus))}</View>
   <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="Tasbeh sanash" style={{flex:1}}>
     <Text style={s.number}>{total%target}<Text style={s.text}> / {target}</Text></Text><Text style={[s.muted,{marginLeft:22}]}>{round}-davra</Text>
     <Animated.View pointerEvents="none" style={{position:'absolute',top:38,left:0,right:0,transform:[{translateX:move.interpolate({inputRange:[0,1],outputRange:[0,-27]})},{translateY:move.interpolate({inputRange:[0,1],outputRange:[0,9]})}]}}>
       <Svg width="100%" height={width*.56} viewBox="0 0 420 226" preserveAspectRatio="none">
         <Defs><RadialGradient id="pearl" cx="32%" cy="24%" r="80%">
           <Stop offset="0" stopColor="#fffefa"/><Stop offset=".55" stopColor="#e1ddd3"/><Stop offset=".9" stopColor="#aaa79c"/><Stop offset="1" stopColor="#e6e1d2"/>
         </RadialGradient></Defs>
         <Path d="M -30 216 Q 38 142 171 85 Q 308 24 460 48" stroke="#938e7e" strokeWidth="2" fill="none"/>
         {([[-12,204],[24,165],[67,132],[113,100],[164,75],[273,44],[329,40],[384,42],[435,47]]).map(([cx,cy])=><Circle key={cx} cx={cx} cy={cy} r={26} fill="url(#pearl)"/>)}
       </Svg>
     </Animated.View>
     <View style={s.phrase}><Text numberOfLines={3} style={s.ar}>{phrases.find(p=>p[0]===state.zikr)?.[1]}</Text><Text style={s.name}>{state.zikr}</Text><Text style={s.muted}>Jami {total}</Text></View>
     <Text style={s.tip}>Har tegishda bir dona o‘tadi</Text>
   </Pressable>
 </View>;
 return <View style={{gap:16}}>
   {focus?<Modal visible onRequestClose={()=>setFocus(false)} animationType="fade"><SafeAreaView style={s.focus}>{counter}</SafeAreaView></Modal>:counter}
   <Text style={s.text}>{target} tadan keyin avtomatik o‘tish</Text>
   <View style={s.row}>{[0,3,1].map((mode,i)=>button(['O‘chiq','3 zikr','Barchasi'][i],()=>update(()=>({pearlMode:mode})),(state.pearlMode||0)===mode))}</View>
   <View style={s.row}>{phrases.map(([zikr])=>button(zikr,()=>update(()=>({zikr})),zikr===state.zikr))}</View>
   <View style={s.card}><Text style={s.name}>Sanoq belgisi</Text><Text style={s.muted}>Belgilangan joydan beri +{Math.max(0,total-(state.pearlMarks?.[state.zikr]||0))}</Text>
     <View style={s.row}>{button('Belgi qo‘yish',()=>update(v=>({pearlMarks:{...v.pearlMarks,[v.zikr]:v.counts[v.zikr]||0}})))}
       {button('−1 qaytarish',()=>update(v=>({counts:{...v.counts,[v.zikr]:Math.max(0,(v.counts[v.zikr]||0)-1)}})))}</View>
     <Text style={s.text}>Kuchli tebranish oralig‘i</Text><View style={s.row}>{[0,7,10,33].map(n=>button(n?String(n):'O‘chiq',()=>update(()=>({pearlPulse:n})),(state.pearlPulse||0)===n))}</View>
   </View>
   <View style={s.card}><Text style={s.name}>Maqsadni moslash</Text>
     <View style={s.row}><TextInput keyboardType="number-pad" maxLength={4} value={goal} onChangeText={setGoal} style={s.input}/>
       {button('Saqlash',()=>{const n=Number(goal);if(Number.isInteger(n)&&n>0&&n<=9999)update(()=>({goal:n}));})}</View>
     {button('Nolga tushirish',()=>update(v=>({counts:{...v.counts,[v.zikr]:0},pearlMarks:{...v.pearlMarks,[v.zikr]:0}})))}
   </View>
   <View style={s.card}><Text style={s.name}>Juma amallari</Text>{['G‘usl qilish','Kahf surasini o‘qish','Salovat aytish','Juma namoziga erta borish','Duo uchun vaqt ajratish'].map(x=><Text key={x} style={s.text}>• {x}</Text>)}{!!friday&&<Text style={s.muted}>{friday}</Text>}</View>
 </View>;
}
const s=StyleSheet.create({
 panel:{backgroundColor:'#000',overflow:'hidden',marginHorizontal:-16},
 focus:{flex:1,backgroundColor:'#000',justifyContent:'center',padding:16},
 toolbar:{flexDirection:'row',justifyContent:'space-between',padding:8},
 number:{fontSize:48,color:'#fff',marginLeft:22,marginTop:9,fontWeight:'300'},
 phrase:{position:'absolute',top:'52%',left:'39%',right:16,alignItems:'center',gap:6},
 ar:{color:'#fff',fontSize:23,textAlign:'center',writingDirection:'rtl'},
 name:{color:'#fff',fontSize:21,fontWeight:'600'},text:{color:'#edfaf1',fontWeight:'600'},
 muted:{color:'#aabeb3',fontSize:15},tip:{color:'#afb4ae',textAlign:'center',position:'absolute',bottom:14,left:0,right:0},
 pill:{backgroundColor:'#284337',paddingHorizontal:14,paddingVertical:10,borderRadius:24},
 selected:{backgroundColor:'#3e6654'},row:{flexDirection:'row',flexWrap:'wrap',gap:8},
 card:{backgroundColor:'#1B3027',borderColor:'#3A5143',borderWidth:1,padding:16,borderRadius:22,gap:13},
 input:{padding:10,color:'#fff',borderWidth:1,borderColor:'#4a6458',borderRadius:10,minWidth:90,textAlign:'center'},
});
