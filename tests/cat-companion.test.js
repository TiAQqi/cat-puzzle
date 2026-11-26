const test=require('node:test');
const assert=require('node:assert/strict');
const {petCompanion,companionPose,companionName}=require('../src/catCompanion');
const {homeAction,homeLayout}=require('../src/home');
test('pet reaction is throttled, settles and never carries over to a different cat',()=>{
  const state={adoption:{selected:0}};
  assert.equal(petCompanion(state,100),true);
  assert.equal(petCompanion(state,500),false);
  assert.equal(companionPose(state,800).active,true);
  assert.ok(companionPose(state,800).text);
  assert.equal(companionPose(state,3000).active,false);
  assert.equal(companionPose(state,3000).text,'');
  petCompanion(state,3100);assert.equal(companionPose(state,3200).text,'');
  state.adoption.selected=1;
  assert.equal(companionPose(state,3300).active,false);
  assert.equal(companionName(state),'银豆');
  assert.equal(petCompanion(state,3300),true);
});
test('cat touch region responds across phone sizes but an open menu consumes the tap',()=>{
  for(const height of [668,751,844]){
    const box=homeLayout(height).hero;
    assert.equal(homeAction(195,box.y+box.h/2,height,false),'hero');
    assert.equal(homeAction(195,box.y+box.h/2,height,true),'dismiss');
    assert.equal(homeAction(20,box.y+box.h/2,height,false),null);
  }
});
