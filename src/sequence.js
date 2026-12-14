import {zikrs} from './state.js';

export function sequence(s) {
  return s.autoSize===3 || s.autoSize===zikrs.length ? zikrs.slice(0,s.autoSize) : [];
}
export function chooseMode(s,size) {
  if (s.autoSize===size) return s;
  const zikr=size && !zikrs.slice(0,size).includes(s.zikr) ? zikrs[0] : s.zikr;
  return {...s,zikr,autoSize:size,autoStep:0,previousZikr:null};
}
export function choosePhrase(s,zikr) {
  if (s.zikr===zikr) return s;
  return {...s,zikr,autoSize:s.autoSize && !sequence(s).includes(zikr)?zikrs.length:s.autoSize,autoStep:0,previousZikr:null};
}
export function advance(s,n=1) {
  if(!Number.isSafeInteger(n)||n<1)return s;
  const order=sequence(s),counts={...s.counts};
  let {zikr,autoStep=0,previousZikr}=s;
  while(n>0){
    const delta=order.length?Math.min(n,33-autoStep):n;
    counts[zikr]=(Number(counts[zikr])||0)+delta;
    n-=delta;
    if(order.length){
      autoStep+=delta;
      if(autoStep===33){
        previousZikr=zikr;
        zikr=order[(order.indexOf(zikr)+1)%order.length];
        autoStep=0;
      }
    }
  }
  return {...s,counts,zikr,autoStep,previousZikr};
}
export function undo(s) {
  const back=s.autoSize && !s.autoStep;
  if(back && !s.previousZikr)return s;
  const zikr=back?s.previousZikr:s.zikr;
  const count=Math.max(0,(s.counts[zikr]||0)-1);
  return {...s,zikr,autoStep:back?32:Math.max(0,s.autoStep-1),
    previousZikr:back?null:s.previousZikr,counts:{...s.counts,[zikr]:count},
    checkpoints:{...s.checkpoints,[zikr]:Math.min(s.checkpoints[zikr]||0,count)}};
}
