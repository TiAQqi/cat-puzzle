const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const gamePath = path.resolve(__dirname, '../game.js');
const puzzles = require('../src/puzzles');
function boot(initial = {}, adsEnabled = false) {
  let saved = structuredClone(initial), touchEnd, nextFrame;
  let now = Date.now(), shows = 0;
  const adCloses = {}, adShows = {};
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const labels = [], moduleCache = {};
  const ctx = new Proxy({ fillText: text => labels.push(String(text)) }, {
    get(object, key) { return object[key] || (() => {}); }, set(object, key, value) { object[key] = value; return true; }
  });
  const sandbox = { console, Date: Clock, setTimeout, clearTimeout, requestAnimationFrame: fn => { nextFrame = fn; },
    wx: { createRewardedVideoAd: adsEnabled ? ({adUnitId}) => ({ onClose: fn => { adCloses[adUnitId] = fn; }, onError() {}, show: async () => { shows++; adShows[adUnitId]=(adShows[adUnitId]||0)+1; }, load: async () => {} }) : undefined, createCanvas: () => ({ getContext: () => ctx }), createImage: () => ({}),
      getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 1 }),
      getStorageSync: () => saved, setStorageSync: (_, value) => { saved = structuredClone(value); },
      onTouchEnd: fn => { touchEnd = fn; }, vibrateShort() {}, createInnerAudioContext: () => ({ stop() {}, play() {} }) }
  };
  const context = vm.createContext(sandbox);
  // Load platform in the same wx context, without sharing its sound cache between tests.
  sandbox.require = name => {
    if (name !== './src/platform') return createRequire(gamePath)(name);
    if (!moduleCache.platform) {
      const source = fs.readFileSync(path.resolve(__dirname, '../src/platform.js'), 'utf8');
      moduleCache.platform = vm.runInContext(`(function(){const module={exports:{}};${source};return module.exports;})()`, context);
    }
    return moduleCache.platform;
  };
  vm.runInContext(fs.readFileSync(gamePath, 'utf8'), context);

  return { labels, run: code => vm.runInContext(code, context), adShows, closeRevive: result => adCloses['adunit-162899a1bc5c8faa'](result), closeAd: result => adCloses['adunit-d6bdee27716662a0'](result), get shows() { return shows; }, get saved() { return saved; }, frame: () => nextFrame(), tick: ms => { now += ms; nextFrame(); },
    tap: (x, y) => touchEnd({ changedTouches: [{ clientX: x, clientY: y }] }) };
}
test('hint entry is visible but unsupported ads cannot reveal or apply a hint', () => {
  const game = boot({ puzzleSet: 3, tutorialDone: true });
  game.tap(190, 400); game.tap(190,651); game.frame();
  game.labels.length = 0;
  game.tap(195, 668); game.tap(195, 668); game.frame();
  assert.equal(game.saved.progress, undefined);
  for(const label of ['找到唯一位置', '放在这里', '标记排除'])assert.ok(!game.labels.includes(label));
  assert.ok(game.labels.includes('提示'));
  assert.ok(game.labels.includes('广告暂时无法播放，请稍后重试'));
  assert.ok(game.labels.includes('撤销'));
  assert.ok(game.labels.includes('设置'));
  game.tap(300, 668); game.frame();
  assert.ok(game.labels.includes('游戏设置'));
});

test('the lower edge of the illustrated settings button opens settings',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true});
  game.tap(190,400);game.tap(190,651);game.frame();
  game.tap(300,733);game.frame();
  assert.equal(game.run('state.settingsOpen'),true);
});

test('hint previews without changing the board, then confirms, then can be undone', () => {
  const game = boot({ puzzleSet: 3, tutorialDone: true }, true);
  const board = puzzles[0], top = 288, bottom = top + 310;
  game.tap(190, 400); game.tap(190,651); game.frame();
  game.tap(195, bottom + 70); game.closeAd({ isEnded: true }); game.frame();
  assert.equal(game.saved.progress, undefined);
  assert.ok(game.labels.includes('找到唯一位置'));
  assert.ok(game.labels.includes('放在这里'));
  game.tap(195, bottom + 70); game.frame();
  assert.equal(game.saved.progress.cats.length, board.givens.length + 1);
  game.tap(75, bottom + 70);
  assert.deepEqual(game.saved.progress.cats, board.givens);
});
test('exclusion hint can be cancelled, and one confirmation adds only valid Xs', () => {
  const game = boot({ puzzleSet: 3, unlocked: 99, tutorialDone: true }, true);
  game.tap(190, 400); game.tap(190,651); game.frame();
  game.tap(195, 680); game.closeAd({ isEnded: true }); game.frame();
  assert.ok(game.labels.includes('沿着线索排除'));
  assert.equal(game.saved.progress, undefined);
  game.tap(345, 195); game.labels.length = 0; game.frame();
  assert.ok(game.labels.includes('提示'));
  game.tap(195, 680); game.closeAd({ isEnded: true }); game.tap(195, 680);
  const board = puzzles[99], answers = board.solution.map((col, row) => row * board.size + col);
  assert.ok(game.saved.progress.marks.length > 0);
  assert.ok(game.saved.progress.marks.every(i => !answers.includes(i)));
  game.tap(75, 680);
  assert.deepEqual(game.saved.progress.marks, []);
});
test('upgrading archives changed progress but preserves unlocks, settings and early records', () => {
  const oldProgress = { level: 80, cats: [10], marks: [20], elapsed: 9000 };
  const game = boot({ puzzleSet: 2, unlocked: 85, haptics: false, sound: false, progress: oldProgress,
    dailyProgress: { date: '2026-10-08', level: 60 }, levelTimesV2: { 0: 20000, 80: 70000 }, dailyTimeV2: { '2026-10-07': 60000 } });
  assert.equal(game.saved.puzzleSet, 4);
  assert.equal(game.saved.unlocked, 85);
  assert.equal(game.saved.haptics, false); assert.equal(game.saved.sound, false);
  assert.equal(game.saved.progress, null); assert.equal(game.saved.dailyProgress, null);
  assert.deepEqual(game.saved.previousPuzzleSet.progress, oldProgress);
  assert.deepEqual(game.saved.levelTimesV2, { 0: 20000 });
  assert.equal(game.saved.dailyTimeV2['2026-10-07'], 60000);
  const early = boot({ puzzleSet: 2, progress: { level: 0, cats: [], marks: [3], elapsed: 10000 } });
  assert.equal(early.saved.progress.elapsed, 10000);
});
test('completion ends after the short celebration without charging animation time', () => {
  const board = puzzles[0], answers = board.solution.map((col, row) => row * board.size + col);
  const missing = answers.find(i => !board.givens.includes(i));
  const game = boot({ puzzleSet: 3, tutorialDone: true, progress: { level: 0, cats: answers.filter(i => i !== missing), marks: [], elapsed: 30000 } });
  game.tap(190,400);game.tap(190,651);game.frame();
  const x=40+(missing%5+.5)*62,y=288+(Math.floor(missing/5)+.5)*62;
  game.tap(x,y);game.tap(x,y);game.tick(319);
  assert.equal(game.saved.levelTimesV2,undefined);
  game.tick(1);
  assert.equal(game.saved.levelTimesV2[0],30000);
  assert.ok(game.labels.includes('小墨陪你过关啦'));
  const restored = boot({ puzzleSet: 3, tutorialDone: true, progress: { level: 0, cats: answers, marks: [], elapsed: 45000 } });
  restored.tap(190,400);restored.tap(190,651);restored.tick(320);
  assert.equal(restored.saved.levelTimesV2[0],45000);
});

 test('only completed ads unlock a hint and repeated taps cannot start another ad', () => {
  const game = boot({ puzzleSet: 4, tutorialDone: true }, true);
  game.tap(190,400); game.tap(190,651); game.frame();
  for (const result of [{ isEnded: false }, undefined, {}]) {
    game.tap(195,668); const count=game.shows;
    game.tap(195,668); game.tap(75,60);
    assert.equal(game.shows,count);
    game.closeAd(result); game.labels.length=0; game.frame();
    assert.ok(!game.labels.includes('找到唯一位置'));
    assert.ok(game.labels.includes('完整看完广告才能获得提示'));
    assert.equal(game.saved.progress,undefined);
  }
  game.tap(195,668); game.closeAd({ isEnded: true }); game.frame();
  assert.ok(game.labels.includes('找到唯一位置'));
  const count=game.shows;
  game.tap(195,668);
  assert.equal(game.shows,count);
  assert.equal(game.saved.progress.cats.length,puzzles[0].givens.length+1);
 });


test('revive ad restores one fish, preserves the board and time, and is limited to once per run', () => {
  const initial = { puzzleSet: 4, tutorialDone: true, progress: { level: 0, cats: [...puzzles[0].givens], marks: [3], elapsed: 12000, errors: 2 } };
  const game = boot(initial, true);
  game.tap(190,400); game.tap(190,651); game.frame();
  game.run('state.errors=3;lose()'); game.labels.length=0; game.frame();
  assert.ok(game.labels.includes('看广告继续'));
  const before=game.run('JSON.stringify({cats:[...state.cats],marks:[...state.marks],elapsed:state.elapsed})');
  game.tap(195,580); game.tap(195,580); game.tap(195,670);
  assert.equal(game.adShows['adunit-162899a1bc5c8faa'],1);
  assert.equal(game.adShows['adunit-d6bdee27716662a0'],undefined);
  game.closeRevive({isEnded:false}); game.frame();
  assert.equal(game.run('state.screen'),'fail');
  assert.equal(game.run('state.reviveUsed'),false);
  assert.ok(game.labels.includes('完整看完广告才能继续挑战'));
  game.tap(195,580); game.tick(15000); game.closeRevive({isEnded:true});
  assert.equal(game.run('state.screen'),'play');
  assert.equal(game.run('state.errors'),2);
  assert.equal(game.run('JSON.stringify({cats:[...state.cats],marks:[...state.marks],elapsed:state.elapsed})'),before);
  assert.equal(game.saved.progress.reviveUsed,true);
  const restored=boot(game.saved,true);
  restored.tap(190,400); restored.tap(190,651);
  assert.equal(restored.run('state.reviveUsed'),true);
  game.closeRevive({isEnded:true});
  game.run('state.errors=3;lose()'); game.labels.length=0; game.frame();
  assert.ok(!game.labels.includes('看广告继续'));
  game.tap(195,580);
  assert.equal(game.run('state.errors'),0);
  assert.equal(game.run('state.reviveUsed'),false);
  assert.equal(game.adShows['adunit-162899a1bc5c8faa'],2);
});

test('unavailable revive ads leave retry and home available without granting a fish', () => {
  const game=boot({puzzleSet:4,tutorialDone:true});
  game.tap(190,400); game.tap(190,651);
  game.run('state.errors=3;lose()');
  game.tap(195,580); game.frame();
  assert.equal(game.run('state.screen'),'fail');
  assert.equal(game.run('state.errors'),3);
  assert.equal(game.run('state.reviveAdPending'),false);
  assert.ok(game.labels.includes('广告暂时无法播放，请稍后重试'));
  game.tap(195,664);
  assert.equal(game.run('state.screen'),'fail');
  game.tap(272,664);
  assert.equal(game.run('state.screen'),'home');
});

test('daily challenge has three fish, immediate hint ads, daily revival and daily retry',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true,progress:{level:0,cats:[],marks:[],elapsed:12000}},true);
  game.tap(190,400);game.tap(110,728);game.tap(195,742);game.frame();
  assert.ok(game.labels.includes('3/3'));assert.ok(!game.labels.includes('∞'));
  game.run('hint()');assert.equal(game.adShows['adunit-d6bdee27716662a0'],1);
  game.closeAd({isEnded:true});game.frame();assert.ok(game.run('Boolean(state.hintPreview)'));
  game.run('state.hintPreview=null;state.errors=3;lose()');
  assert.equal(game.saved.dailyProgress,null);assert.equal(game.saved.progress.elapsed,12000);
  game.tap(195,580);game.closeRevive({isEnded:true});game.frame();
  assert.equal(game.run('state.daily'),true);assert.equal(game.run('state.errors'),2);
  assert.equal(game.saved.dailyProgress.reviveUsed,true);
  game.run('state.errors=3;lose()');game.tap(195,580);game.frame();
  assert.equal(game.run('state.daily'),true);assert.equal(game.run('state.errors'),0);
});

test('three actual daily mistakes consume all fish and enter failure',async()=>{
  const game=boot({puzzleSet:4,tutorialDone:true});
  game.tap(190,400);game.tap(110,728);game.tap(195,742);
  game.run(`const bad=state.board.regions.findIndex((_,i)=>state.board.solution[Math.floor(i/state.board.size)]!==i%state.board.size);place(bad);place(bad);place(bad);`);
  assert.equal(game.run('state.errors'),3);
  await new Promise(resolve=>setTimeout(resolve,750));game.frame();
  assert.equal(game.run('state.screen'),'fail');assert.equal(game.saved.dailyProgress,null);
});
