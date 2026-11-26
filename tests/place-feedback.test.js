const test=require('node:test');
const assert=require('node:assert/strict');
const {drawPlaceFeedback,placeFeedbackPose,PLACE_DURATION}=require('../src/placeFeedback');
test('success feedback is short, clipped to its own cell and never replays for old cats',()=>{
  let clips=0;const rects=[];
  const ctx=new Proxy({globalAlpha:1,rect:(...rect)=>rects.push(rect),clip:()=>clips++},{get:(object,key)=>object[key]??(()=>{})});
  for(const cell of [35,62])assert.equal(drawPlaceFeedback(ctx,40,260,cell,180),true);
  assert.deepEqual(rects,[[42,262,31,31],[42,262,58,58]]);assert.equal(clips,2);
  for(const age of [-1,Infinity,NaN,PLACE_DURATION,10000])assert.equal(placeFeedbackPose(age),null);
  assert.equal(drawPlaceFeedback(ctx,0,0,35,Infinity),false);
});
