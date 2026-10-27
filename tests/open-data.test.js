const test = require('node:test');
const assert = require('node:assert/strict');

test('open data domain shows only friends with today’s time', () => {
  const labels = [];
  const ctx = new Proxy({ fillText: value => labels.push(String(value)), measureText: value => ({ width: String(value).length * 25 }) }, { get(target, key) { return target[key] || (() => {}); }, set(target, key, value) { target[key] = value; return true; } });
  let onMessage;
  global.wx = {
    getSharedCanvas: () => ({ getContext: () => ctx }),
    onMessage: handler => { onMessage = handler; },
    getFriendCloudStorage: options => options.success({ data: [
      { nickname: '今天的好友', KVDataList: [{ key: 'daily_time_v3', value: '2026-09-28|99000' }] },
      { nickname: '昨天的好友', KVDataList: [{ key: 'daily_time_v3', value: '2026-09-27|10000' }] }
    ] })
  };
  require('../openDataContext/index.js');
  onMessage({ type: 'rank', key: 'daily_time_v3', date: '2026-09-28' });
  assert.ok(labels.includes('今天的好友'));
  assert.ok(!labels.includes('昨天的好友'));
  delete global.wx;
});

test('open data domain explains privacy popup error 1026', () => {
  const labels=[];
  const ctx=new Proxy({fillText:value=>labels.push(String(value)),measureText:value=>({width:String(value).length*25})},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let onMessage;
  global.wx={getSharedCanvas:()=>({getContext:()=>ctx}),onMessage:handler=>{onMessage=handler;},getFriendCloudStorage:options=>options.fail({errCode:1026})};
  delete require.cache[require.resolve('../openDataContext/index.js')];
  require('../openDataContext/index.js');
  onMessage({type:'rank',key:'daily_time_v3',date:'2026-09-28'});
  assert.ok(labels.some(label=>label.includes('隐私授权弹窗')));
  delete global.wx;
});

test('friend rank fits a phone-width shared canvas into the card', () => {
  const scales=[],images=[];
  const shared={width:390,height:844};
  const ctx=new Proxy({scale:(x,y)=>scales.push([x,y]),drawImage:(...args)=>images.push(args),measureText:value=>({width:String(value).length*25})},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let onMessage;
  global.wx={getSharedCanvas:()=>({...shared,getContext:()=>ctx}),onMessage:handler=>{onMessage=handler;},getFriendCloudStorage:options=>options.success({data:[]})};
  delete require.cache[require.resolve('../openDataContext/index.js')];
  require('../openDataContext/index.js');
  onMessage({type:'rank',key:'daily_time_v3',date:'2026-09-28'});
  assert.ok(scales.some(([x,y])=>x===390/720&&y===844/850));
  const {render}=require('../src/render');
  render(ctx,{screen:'rank',rankReady:true,rankStatus:'reading',rankTime:0},390,844,shared,{},70);
  assert.deepEqual(images.at(-1),[shared,0,0,390,844,29,151,332,523]);
  delete global.wx;
});
