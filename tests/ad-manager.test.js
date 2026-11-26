const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const puzzles = require('../src/puzzles');
const { AD_UNITS, resolveRewardedUnit } = require('../src/adConfig');
const { createAdManager, shouldShowCustomAd } = require('../src/adManager');
const { monthDays, calendarAction, calendarPlayMode } = require('../src/dailyCalendar');
const { activeCat, restoreTrial } = require('../src/adoption');

function bootGame(initial = {}, options = {}) {
  let saved = structuredClone(initial);
  let now = options.now ?? Date.parse('2026-11-15T04:00:00Z');
  let touchEnd, frame, resizeHandler;
  const labels = [], cloudWrites = [], rewardedCalls = [], customCalls = [], interstitialCalls = [];
  const rewardedCloses = {};
  let customVisible = false;

  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }

  const ctx = new Proxy(
    { fillText: text => labels.push(String(text)), createLinearGradient: () => ({ addColorStop() {} }) },
    { get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => { target[key] = value; return true; } }
  );

  const wx = {
    createCanvas: () => ({ getContext: () => ctx }),
    createImage: () => ({}),
    getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 1 }),
    getStorageSync: () => saved,
    setStorageSync: (_k, value) => { saved = structuredClone(value); },
    onTouchEnd: fn => { touchEnd = fn; },
    onWindowResize: fn => { resizeHandler = fn; },
    vibrateShort() {},
    createInnerAudioContext: () => ({ stop() {}, play() {} }),
    setUserCloudStorage: opts => { cloudWrites.push(opts); opts.success?.(); },
    createRewardedVideoAd: options.ads === false ? undefined : ({ adUnitId }) => ({
      onClose: fn => { rewardedCloses[adUnitId] = fn; },
      onError() {},
      load: async () => {},
      show: async () => { rewardedCalls.push(adUnitId); }
    }),
    createInterstitialAd: options.interstitial ? ({ adUnitId }) => ({
      onLoad() {},
      onError() {},
      onClose() {},
      load: async () => {},
      show: async () => { interstitialCalls.push(adUnitId); }
    }) : undefined,
    createCustomAd: options.custom ? opts => {
      const ad = {
        style: opts.style,
        onLoad() {},
        onError() {},
        show: async () => { customVisible = true; customCalls.push('show'); },
        hide: () => { customVisible = false; customCalls.push('hide'); },
        destroy: () => { customVisible = false; customCalls.push('destroy'); }
      };
      return ad;
    } : undefined
  };

  const sandbox = { console, Date: Clock, setTimeout, clearTimeout, requestAnimationFrame: fn => { frame = fn; }, wx };
  const context = vm.createContext(sandbox);
  const gamePath = path.resolve(__dirname, '../game.js');
  const cache = {};
  sandbox.require = name => {
    if (name !== './src/platform') return createRequire(gamePath)(name);
    if (!cache.platform) {
      const source = fs.readFileSync(path.resolve(__dirname, '../src/platform.js'), 'utf8');
      cache.platform = vm.runInContext(`(function(){const module={exports:{}};${source};return module.exports;})()`, context);
    }
    return cache.platform;
  };
  vm.runInContext(fs.readFileSync(gamePath, 'utf8'), context);

  return {
    labels,
    cloudWrites,
    rewardedCalls,
    customCalls,
    interstitialCalls,
    get customVisible() { return customVisible; },
    get saved() { return saved; },
    run: code => vm.runInContext(code, context),
    frame: () => frame(),
    tick: ms => { now += ms; frame(); },
    tap: (x, y) => { touchEnd({ changedTouches: [{ clientX: x, clientY: y }] }); frame(); },
    resize: (w, h) => resizeHandler?.({ windowWidth: w, windowHeight: h }),
    closeAd: (unitId = AD_UNITS.hint, result = { isEnded: true }) => rewardedCloses[unitId](result),
    closeRevive: (result = { isEnded: true }) => rewardedCloses[AD_UNITS.revive](result)
  };
}

test('adConfig resolves dedicated units when configured and falls back to hint otherwise', () => {
  assert.equal(AD_UNITS.hint, 'adunit-d6bdee27716662a0');
  assert.equal(AD_UNITS.revive, 'adunit-162899a1bc5c8faa');
  assert.equal(AD_UNITS.dailyMakeup, 'adunit-03d7f7ade0189981');
  assert.equal(AD_UNITS.dailyRetry, 'adunit-e8b65ab530da7b20');
  assert.equal(AD_UNITS.catTrial, 'adunit-7cf859ee83683d10');
  assert.equal(AD_UNITS.interstitial, 'adunit-d4f7f6c2a5bff931');
  assert.equal(AD_UNITS.customBottom, 'adunit-5f8ec4d4d5302375');
  assert.equal(resolveRewardedUnit('dailyMakeup'), 'adunit-03d7f7ade0189981');
  assert.equal(resolveRewardedUnit('dailyRetry'), 'adunit-e8b65ab530da7b20');
  assert.equal(resolveRewardedUnit('catTrial'), 'adunit-7cf859ee83683d10');
  assert.equal(resolveRewardedUnit('dailyMakeup', { hint: 'h1', dailyMakeup: '' }), 'h1');
  assert.equal(resolveRewardedUnit('revive'), AD_UNITS.revive);
});

test('interstitial enforces newbie protection, win interval, cooldown, rewarded suppression and pending rewards', () => {
  let now = 1000000;
  let shows = 0, closes = null;
  const rewardedCloses = {};
  const mockWx = {
    createRewardedVideoAd: ({ adUnitId }) => ({
      onClose: fn => { rewardedCloses[adUnitId] = fn; },
      onError() {},
      load: async () => {},
      show: async () => {}
    }),
    createInterstitialAd: () => ({
      onLoad() {},
      onError() {},
      onClose: fn => { closes = fn; },
      load: async () => {},
      show: async () => { shows++; }
    })
  };

  // Disabled when interstitial unit ID is empty.
  const disabled = createAdManager(mockWx, { units: { interstitial: '' }, now: () => now });
  disabled.onLevelWin({ daily: false });
  disabled.onLevelWin({ daily: false });
  disabled.onLevelWin({ daily: false });
  assert.equal(disabled.maybeShowInterstitial({ completedLevels: 10 }), false);

  const mgr = createAdManager(mockWx, { units: { interstitial: 'adunit-int-1' }, now: () => now });

  // First 5 levels (<5 completed) are protected even after 3 wins.
  for (let i = 0; i < 3; i++) mgr.onLevelWin({ daily: false });
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 4 }), false);
  assert.equal(shows, 0);

  // Pending chapter reward suppresses interstitial.
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10, hasPendingReward: true }), false);

  // Daily mode suppresses interstitial.
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10, daily: true }), false);

  // Allowed once >=5 completed and >=3 wins.
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10 }), true);
  assert.equal(shows, 1);
  closes();

  // Cooldown blocks another even if 3 more wins happen within 150s.
  for (let i = 0; i < 3; i++) mgr.onLevelWin({ daily: false });
  now += 60000;
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10 }), false);

  // After cooldown expires, allowed again.
  now += 100000;
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10 }), true);
  assert.equal(shows, 2);
  closes();

  // Watching a rewarded video in the current run suppresses interstitial at run end.
  for (let i = 0; i < 3; i++) mgr.onLevelWin({ daily: false });
  now += 200000;
  mgr.onRunStart();
  mgr.showRewarded('hint', () => {});
  rewardedCloses[AD_UNITS.hint]({ isEnded: true });
  assert.equal(mgr.maybeShowInterstitial({ completedLevels: 10 }), false);
});

test('custom bottom ad shows only on levels and non-daily result, handles resize and errors', () => {
  let shown = 0, hidden = 0, errored = null, styleRef = null;
  const mockWx = {
    createCustomAd: opts => {
      styleRef = opts.style;
      return {
        style: opts.style,
        onLoad() {},
        onError: fn => { errored = fn; },
        show: async () => { shown++; },
        hide: () => { hidden++; },
        destroy() {}
      };
    }
  };
  assert.equal(shouldShowCustomAd({ screen: 'levels' }), true);
  assert.equal(shouldShowCustomAd({ screen: 'result', daily: false }), true);
  assert.equal(shouldShowCustomAd({ screen: 'result', daily: true }), false);
  assert.equal(shouldShowCustomAd({ screen: 'home' }), false);
  assert.equal(shouldShowCustomAd({ screen: 'play' }), false);
  assert.equal(shouldShowCustomAd({ screen: 'levels', settingsOpen: true }), false);

  const mgr = createAdManager(mockWx, { units: { customBottom: 'adunit-custom-1' }, layout: { width: 390, height: 844, safeBottom: 20 } });
  mgr.syncScreen({ screen: 'home' });
  assert.equal(shown, 0);

  mgr.syncScreen({ screen: 'levels' });
  assert.equal(shown, 1);
  assert.equal(styleRef.top, 844 - 20 - 106);

  mgr.resize({ width: 414, height: 896, safeBottom: 34 });
  assert.equal(styleRef.top, 896 - 34 - 106);

  mgr.syncScreen({ screen: 'play' });
  assert.equal(hidden, 1);

  mgr.syncScreen({ screen: 'result', daily: false });
  assert.equal(shown, 2);

  mgr.syncScreen({ screen: 'result', daily: false, adPending: true });
  assert.equal(hidden, 2);

  // Error degrades silently without re-throwing.
  errored(new Error('no fill'));
  mgr.syncScreen({ screen: 'levels' });
  assert.equal(shown, 2);
});

test('daily calendar supports historical makeup without overwriting today cloud rank, plus today retry', () => {
  const now = Date.parse('2026-11-15T04:00:00Z');
  const today = '2026-11-15';
  const past = '2026-11-10';
  const stateSample = { calendarMonth: '2026-11', calendarToday: today, calendarDate: past, dailyRecords: { [today]: 50000 } };
  assert.equal(calendarPlayMode(stateSample), 'makeup');
  assert.equal(calendarAction(195, 740, stateSample), 'makeup');
  assert.equal(calendarAction(195, 810, { ...stateSample, calendarDate: today }), 'retryToday');

  const game = bootGame({ puzzleSet: 4, tutorialDone: true, dailyTimeV4: { [today]: 50000 } }, { now });
  game.tap(190, 400);
  game.tap(110, 728); // open dailyCalendar
  assert.equal(game.run('state.screen'), 'dailyCalendar');

  // Select past uncompleted date 2026-11-10.
  const pastCell = monthDays('2026-11')[9];
  game.tap(pastCell.x + 20, pastCell.y + 20);
  assert.ok(game.labels.includes('看广告补打这一天'));

  // Tap makeup CTA -> requires full rewarded ad using dailyMakeup unit.
  game.tap(195, 740);
  assert.deepEqual(game.rewardedCalls, [AD_UNITS.dailyMakeup]);
  game.closeAd(AD_UNITS.dailyMakeup, { isEnded: false });
  game.frame();
  assert.equal(game.run('state.screen'), 'dailyCalendar');
  assert.ok(game.labels.includes('完整看完广告才能补打这一天'));

  // Complete makeup ad -> starts historical date's puzzle.
  game.tap(195, 740);
  game.closeAd(AD_UNITS.dailyMakeup, { isEnded: true });
  game.frame();
  assert.equal(game.run('state.screen'), 'play');
  assert.equal(game.run('state.dailyDate'), past);

  // Solve historical puzzle -> stamps past date and does NOT write to today's cloud rank.
  game.tick(12000);
  const pastBoard = game.run('state.board');
  pastBoard.solution.forEach((col, row) => game.run(`place(${row * pastBoard.size + col})`));
  game.tick(400);
  assert.equal(game.run('state.screen'), 'result');
  assert.equal(game.saved.dailyTimeV4[past], 12000);
  assert.equal(game.cloudWrites.length, 0);

  // Return to calendar -> today is selected -> tap "看广告重刷今日用时" using dailyRetry unit.
  game.tap(195, 760);
  assert.equal(game.run('state.screen'), 'dailyCalendar');
  assert.ok(game.labels.includes('看广告重刷今日用时'));
  game.tap(195, 810);
  assert.equal(game.rewardedCalls.at(-1), AD_UNITS.dailyRetry);
  game.closeAd(AD_UNITS.dailyRetry, { isEnded: true });
  game.frame();
  assert.equal(game.run('state.screen'), 'play');
  assert.equal(game.run('state.dailyDate'), today);

  // Finish faster (20000ms < 50000ms) -> updates dailyTimeV4[today] and publishes to cloud rank.
  game.tick(20000);
  const todayBoard = game.run('state.board');
  todayBoard.solution.forEach((col, row) => game.run(`place(${row * todayBoard.size + col})`));
  game.tick(400);
  assert.equal(game.saved.dailyTimeV4[today], 20000);
  assert.equal(game.cloudWrites.length, 1);
  assert.equal(game.cloudWrites[0].KVDataList[0].value, `${today}|20000`);
});

test('levels >= 40 allow 2 revives per run and fail screen never shows skip level button', () => {
  // High difficulty level 40 (41st level) allows 2 revives.
  const game = bootGame({ puzzleSet: 4, unlocked: 40, tutorialDone: true, progress: { level: 40, cats: [...puzzles[40].givens], marks: [], elapsed: 5000, errors: 2 } });
  game.tap(190, 400);
  game.tap(190, 651); // primary -> starts level 40
  assert.equal(game.run('state.maxRevives'), 2);

  // First lose & revive.
  game.run('state.errors=3;lose()');
  game.frame();
  assert.ok(!game.labels.includes('看广告跳过本关'));
  game.tap(195, 580);
  game.closeRevive({ isEnded: true });
  game.frame();
  assert.equal(game.run('state.screen'), 'play');
  assert.equal(game.run('state.reviveCount'), 1);
  assert.equal(game.run('state.reviveUsed'), false);

  // Second lose & revive.
  game.run('state.errors=3;lose()');
  game.frame();
  assert.ok(game.labels.includes('看广告继续'));
  game.tap(195, 580);
  game.closeRevive({ isEnded: true });
  game.frame();
  assert.equal(game.run('state.reviveCount'), 2);
  assert.equal(game.run('state.reviveUsed'), true);

  // Third lose -> no revive left and no skip button.
  game.run('state.errors=3;lose()');
  game.labels.length = 0;
  game.frame();
  assert.ok(!game.labels.includes('看广告继续'));
  assert.ok(!game.labels.includes('看广告跳过本关'));
});

test('collection locked chapter cat two-tap trial grants 3 games and decrements on win without claiming', () => {
  assert.equal(restoreTrial({}), null);
  assert.equal(restoreTrial({ catTrial: { id: 2, remaining: 0 } }), null);
  assert.deepEqual(restoreTrial({ catTrial: { id: 2, remaining: 3 } }), { id: 2, remaining: 3 });

  const game = bootGame({ puzzleSet: 4, unlocked: 0, tutorialDone: true });
  game.tap(190, 400);
  game.tap(275, 728); // open collection (fallback layout)

  // First tap on locked cat 0 (橘子) prompts confirmation; second tap starts rewarded ad using catTrial unit.
  game.tap(100, 200);
  assert.equal(game.rewardedCalls.length, 0);
  assert.ok(game.labels.some(l => l.includes('再点可看广告试用 3 局')));

  game.tap(100, 200);
  assert.deepEqual(game.rewardedCalls, [AD_UNITS.catTrial]);
  game.closeAd(AD_UNITS.catTrial, { isEnded: true });
  game.frame();

  assert.deepEqual(game.saved.catTrial, { id: 0, remaining: 3 });
  assert.deepEqual(game.saved.adoption.claimed, []);
  assert.equal(activeCat(game.run('state')), 0);

  // Back to home & solve level 0 -> trial decrements to 2 and celebrates with 橘子.
  game.tap(25, 65);
  game.tap(190, 651);
  const board = game.run('state.board');
  board.solution.forEach((col, row) => game.run(`place(${row * board.size + col})`));
  game.tick(400);
  assert.equal(game.run('state.screen'), 'result');
  assert.ok(game.labels.includes('橘子陪你过关啦'));
  assert.deepEqual(game.saved.catTrial, { id: 0, remaining: 2 });
  assert.deepEqual(game.saved.adoption.claimed, []);
});
