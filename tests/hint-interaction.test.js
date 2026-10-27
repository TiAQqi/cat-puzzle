const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const path = require('node:path');
const gamePath = path.resolve(__dirname, '../game.js');
const puzzles = require('../src/puzzles');
function boot(initial = {}) {
  let saved = structuredClone(initial), touchEnd, nextFrame;
  let now = Date.now();
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now])); } static now() { return now; } }
  const labels = [], moduleCache = {};
  const ctx = new Proxy({ fillText: text => labels.push(String(text)) }, {
    get(object, key) { return object[key] || (() => {}); }, set(object, key, value) { object[key] = value; return true; }
  });
  const sandbox = { console, Date: Clock, setTimeout, clearTimeout, requestAnimationFrame: fn => { nextFrame = fn; },
    wx: { createCanvas: () => ({ getContext: () => ctx }), createImage: () => ({}),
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
  return { labels, get saved() { return saved; }, frame: () => nextFrame(), tick: ms => { now += ms; nextFrame(); },
    tap: (x, y) => touchEnd({ changedTouches: [{ clientX: x, clientY: y }] }) };
}
test('hint previews without changing the board, then confirms, then can be undone', () => {
  const game = boot({ puzzleSet: 3, tutorialDone: true });
  const board = puzzles[0], top = 288, bottom = top + 310;
  game.tap(190, 400); game.tap(190, 590); game.frame();
  game.tap(195, bottom + 70); game.frame();
  assert.equal(game.saved.progress, undefined);
  assert.ok(game.labels.includes('找到唯一位置'));
  assert.ok(game.labels.includes('放在这里'));
  game.tap(195, bottom + 70); game.frame();
  assert.equal(game.saved.progress.cats.length, board.givens.length + 1);
  game.tap(75, bottom + 70);
  assert.deepEqual(game.saved.progress.cats, board.givens);
});
test('exclusion hint can be cancelled, and one confirmation adds only valid Xs', () => {
  const game = boot({ puzzleSet: 3, unlocked: 99, tutorialDone: true });
  game.tap(190, 400); game.tap(190, 590); game.frame();
  game.tap(195, 680); game.frame();
  assert.ok(game.labels.includes('沿着线索排除'));
  assert.equal(game.saved.progress, undefined);
  game.tap(345, 195); game.labels.length = 0; game.frame();
  assert.ok(game.labels.includes('提示'));
  game.tap(195, 680); game.tap(195, 680);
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
  assert.equal(game.saved.puzzleSet, 3);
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
  game.tap(190,400);game.tap(190,590);game.frame();
  const x=40+(missing%5+.5)*62,y=288+(Math.floor(missing/5)+.5)*62;
  game.tap(x,y);game.tap(x,y);game.tick(319);
  assert.equal(game.saved.levelTimesV2,undefined);
  game.tick(1);
  assert.equal(game.saved.levelTimesV2[0],30000);
  assert.ok(game.labels.includes('喵！挑战完成'));
  const restored = boot({ puzzleSet: 3, tutorialDone: true, progress: { level: 0, cats: answers, marks: [], elapsed: 45000 } });
  restored.tap(190,400);restored.tap(190,590);restored.tick(320);
  assert.equal(restored.saved.levelTimesV2[0],45000);
});
