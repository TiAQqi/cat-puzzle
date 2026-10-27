const test = require('node:test');
const assert = require('node:assert/strict');
const { render } = require('../src/render');

test('home background covers the safe area before content is shifted', () => {
  const calls=[];
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    fillRect:(...args)=>calls.push(['rect',...args]),
    translate:(x,y)=>calls.push(['translate',x,y])
  },{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  render(ctx,{screen:'home',unlocked:0,totalLevels:100},390,844,null,{},50);
  assert.ok(calls.filter(call=>call[0]==='rect'&&call[1]===0&&call[2]===0&&call[3]===390&&call[4]===844).length>=2);
  assert.ok(calls.findIndex(call=>call[0]==='translate'&&call[2]===50)>0);
});
