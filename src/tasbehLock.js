import {NativeModules, Platform} from 'react-native';
import {sequence,advance} from './sequence.js';
const counter=NativeModules.VaqtiCounter;
let last;
export function syncLockTasbeh(state) {
  const order=sequence(state);
  const values=[!!state.lockTasbehEnabled,state.zikr,order.length?state.autoStep:Number(state.counts[state.zikr])||0,order.length?33:Math.max(1,Math.floor(state.goal)),order.join('|')];
  const key=JSON.stringify(values);
  if (last!==key && Platform.OS==='android') {
    counter.sync(...values);
    last=key;
  }
}
export async function mergeLockCounts(setState) {
  if(Platform.OS!=='android') return;
  const n=await counter.take();
  if(n>0) {
    last=null;
    setState(old=>advance(old,n));
  }
}
