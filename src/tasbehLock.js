import {NativeModules, Platform} from 'react-native';
const counter=NativeModules.VaqtiCounter;
let last;
export function syncLockTasbeh(state) {
  const values=[!!state.lockTasbehEnabled,state.zikr,Number(state.counts[state.zikr])||0,Math.max(1,Math.floor(state.goal))];
  const key=JSON.stringify(values);
  if (last!==key && Platform.OS==='android') {
    counter.sync(...values);
    last=key;
  }
}
export async function mergeLockCounts(setState) {
  if(Platform.OS!=='android') return;
  const pending=await counter.take();
  if(!Object.keys(pending).length)return;
  setState(old=>{
    const counts={...old.counts};
    for(const [name,n] of Object.entries(pending))counts[name]=(Number(counts[name])||0)+n;
    return {...old,counts};
  });
}
