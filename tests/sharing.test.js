const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const path = require('node:path');
function load(wx) {
  const file = path.resolve(__dirname,'../src/sharing.js'), module = { exports:{} };
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{wx,module,require:createRequire(file),console:{warn(){}}});
  return module.exports;
}
test('unavailable or throwing share API returns false without claiming success',()=>{
  assert.equal(load({}).shareGame({title:'hello'}),false);
  assert.equal(load({shareAppMessage(){throw Error('unsupported');}}).shareGame({title:'hello'}),false);
});
test('menu payload is resolved at click time, not captured at launch',()=>{
  let menu,title='first';
  const api=load({showShareMenu(){},onShareAppMessage:fn=>{menu=fn;}});
  api.setupSharing(()=>({title}));title='new companion';
  assert.equal(menu().title,'new companion');
});
test('share card gracefully falls back when image export fails',()=>{
  const api=load({createCanvas(){throw Error('canvas unavailable');}});
  assert.equal(api.shareImage({adoption:{selected:0}},{adoptionIdle:{}}),'assets/app-icon.png');
});
