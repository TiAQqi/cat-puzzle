const test=require('node:test');
const assert=require('node:assert/strict');
const {restoreAudio,settingsAction}=require('../src/audioSettings');
test('old muted saves stay muted and invalid volumes fall back or clamp',()=>{
  assert.equal(restoreAudio({sound:false}).musicEnabled,false);
  assert.equal(restoreAudio({sound:false,musicEnabled:true}).musicEnabled,true);
  assert.equal(restoreAudio({musicVolume:NaN}).musicVolume,.24);
  assert.equal(restoreAudio({soundVolume:2}).soundVolume,1);
  assert.equal(settingsAction(10,560),null);
  assert.equal(settingsAction(195,620),1);
  assert.equal(settingsAction(195,285),null);
});
