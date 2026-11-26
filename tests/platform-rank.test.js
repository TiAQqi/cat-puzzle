const test = require('node:test');
const assert = require('node:assert/strict');
const platform = require('../src/platform');

test('friend rank waits for authorization and time upload before reading', () => {
  const messages = [];
  const statuses = [];
  let upload;
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    authorize: options => { assert.equal(options.scope, 'scope.WxFriendInteraction'); options.success(); },
    setUserCloudStorage: options => { upload = options; }
  };
  assert.equal(platform.showFriendRank('2026-09-28', 156000, status => statuses.push(status)), true);
  assert.deepEqual(messages.map(message => message.type), ['status']);
  assert.deepEqual(upload.KVDataList, [{ key: 'daily_time_v4', value: '2026-09-28|156000' }]);
  upload.success();
  assert.deepEqual(messages.map(message => message.type), ['status', 'rank']);
  assert.equal(messages[1].key, 'daily_time_v4');
  assert.equal(messages[1].date, '2026-09-28');
  assert.deepEqual(statuses, ['loading', 'reading']);
  delete global.wx;
});

test('friend rank confirms privacy before requesting friend access', () => {
  const calls=[],messages=[];
  let privacyRequest;
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    requirePrivacyAuthorize: options => { calls.push('privacy'); privacyRequest = options; },
    authorize: options => { calls.push('friend'); options.success(); }
  };
  platform.showFriendRank('2026-09-28', 0);
  assert.deepEqual(calls, ['privacy']);
  assert.ok(!messages.some(message => message.type === 'rank'));
  privacyRequest.success();
  assert.deepEqual(calls, ['privacy', 'friend']);
  assert.ok(messages.some(message => message.type === 'rank'));
  delete global.wx;
});

test('friend rank does not read data after privacy refusal', () => {
  const messages=[],statuses=[];
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    requirePrivacyAuthorize: options => options.fail({ errCode: 2001 }),
    authorize: () => assert.fail('friend permission must wait for privacy consent')
  };
  platform.showFriendRank('2026-09-28', 0, status => statuses.push(status));
  assert.equal(statuses.at(-1), 'privacy');
  assert.ok(!messages.some(message => message.type === 'rank'));
  delete global.wx;
});

test('privacy popup configuration error is distinguished from user refusal', () => {
  const messages=[];
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    requirePrivacyAuthorize: options => options.fail({ errCode: 1026, errMsg: 'please go to mp open official popup' }),
    authorize: () => assert.fail('friend permission must wait for privacy consent')
  };
  let finalStatus;
  platform.showFriendRank('2026-09-28', 0, status => { finalStatus = status; });
  assert.equal(finalStatus, 'configuration');
  assert.match(messages.at(-1).message, /隐私授权弹窗/);
  delete global.wx;
});

test('friend rank reports denied relationship permission', () => {
  const messages = [];
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    authorize: options => options.fail({ errCode: 2001, errMsg: 'authorize:fail auth denied' })
  };
  let finalStatus;
  platform.showFriendRank('2026-09-28', 0, status => { finalStatus = status; });
  assert.equal(finalStatus, 'denied');
  assert.equal(messages.at(-1).type, 'status');
  assert.match(messages.at(-1).message, /2001/);
  assert.match(messages.at(-1).message, /微信设置/);
  delete global.wx;
});

test('friend rank explains missing privacy declaration without raw platform error', () => {
  const messages = [];
  global.wx = {
    getOpenDataContext: () => ({ postMessage: message => messages.push(message) }),
    authorize: options => options.fail({ errCode: 1026, errMsg: 'authorize:fail please go to mp to announce your privacy usage' })
  };
  let finalStatus;
  platform.showFriendRank('2026-09-28', 0, status => { finalStatus = status; });
  assert.equal(finalStatus, 'configuration');
  assert.match(messages.at(-1).message, /用户隐私保护指引/);
  assert.match(messages.at(-1).message, /微信朋友关系/);
  assert.doesNotMatch(messages.at(-1).message, /please go to mp/);
  delete global.wx;
});


test('a stalled own-time upload cannot block friend reading and late upload does not duplicate it',()=>{
  const vm=require('node:vm'),fs=require('node:fs');const timers=new Map(),messages=[];let id=0,upload;
  const scope={module:{exports:{}},console,setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id;},clearTimeout:id=>timers.delete(id),wx:{getOpenDataContext:()=>({postMessage:message=>messages.push(message)}),authorize:options=>options.success(),setUserCloudStorage:options=>upload=options}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/platform'),'utf8'),scope);
  scope.module.exports.showFriendRank('2026-10-31',12000);
  [...timers.values()].find(timer=>timer.ms===5000).fn();upload.success();
  assert.equal(messages.filter(message=>message.type==='rank').length,1);
  assert.equal(timers.size,0);
});
