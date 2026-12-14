import {test} from 'node:test';
import assert from 'node:assert/strict';
import {point,roundInfo} from '../src/pearls.js';
test('one bead passes per gesture with no overlap or jump at reset',()=>{
 for(let i=-6;i<=5;i++){
  assert.deepEqual(point(i,0),point(i+1,1))
  for(let j=0;j<=100;j++){
    const [x,y]=point(i,j/100), [a,b]=point(i+1,j/100)
    assert.ok(Math.hypot(a-x,b-y)>=47)
  }
 }
})
test('last bead remains visible until next tap',()=>{
 assert.deepEqual(roundInfo(33,33),{pos:33,round:1,done:true})
 assert.deepEqual(roundInfo(34,33),{pos:1,round:2,done:false})
 assert.equal(roundInfo(0,33).round,1)
 assert.equal(roundInfo(114,33).pos,15)
})
