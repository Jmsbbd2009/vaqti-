import test from 'node:test';
import assert from 'node:assert/strict';
import {hydrate,zikrs} from '../src/state.js';
import {advance,undo,chooseMode,choosePhrase} from '../src/sequence.js';
const start=()=>chooseMode(hydrate(),3);
test('33, 66, 99 and further taps keep separate totals',()=>{
 let s=start();
 for(let n=1;n<=201;n++){
  s=advance(s);
  assert.equal(s.autoStep,n%33);
  assert.equal(s.zikr,zikrs[Math.floor(n/33)%3]);
  assert.equal(Object.values(s.counts).reduce((a,b)=>a+b),n);
 }
 assert.deepEqual(s.counts,{Subhanalloh:69,Alhamdulillah:66,'Allohu akbar':66});
});
test('undo crosses the 33rd tap exactly once',()=>{
 const s=undo(advance(start(),33));
 assert.equal(s.zikr,zikrs[0]);assert.equal(s.autoStep,32);
 assert.equal(advance(s).zikr,zikrs[1]);
});
test('manual mode keeps goal and counts',()=>{
 const s=advance({...hydrate(),goal:100},101);
 assert.equal(s.zikr,zikrs[0]);assert.equal(s.counts.Subhanalloh,101);
 assert.equal(chooseMode(chooseMode(s,3),0).goal,100);
});
test('all seven phrases cycle after 231 taps including pending lock screen taps',()=>{
 const s=advance(chooseMode(hydrate(),7),231);
 assert.equal(s.zikr,zikrs[0]);assert.equal(s.autoStep,0);
 for(const k of zikrs)assert.equal(s.counts[k],33);
});
test('resume after restart, select a new phrase and preserve old totals',()=>{
 const s=hydrate(JSON.parse(JSON.stringify(advance(start(),32))));
 assert.equal(advance(s).zikr,zikrs[1]);
 const extra=choosePhrase(s,zikrs[4]);
 assert.equal(extra.autoSize,7);assert.equal(extra.autoStep,0);
 assert.equal(advance(extra,33).zikr,zikrs[5]);assert.equal(extra.counts.Subhanalloh,32);
});
