const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { restoreAdoption, claimCat, selectCat, pendingCat } = require('../src/adoption');

test('chapter rewards use completed levels, restore old progress, and cannot be claimed twice', () => {
  const locked = restoreAdoption({ unlocked: 19 });
  assert.equal(claimCat(locked, 0), false);
  const unlocked = restoreAdoption({ unlocked: 20 });
  assert.equal(pendingCat(unlocked), 0);
  assert.equal(claimCat(unlocked, 0), true);
  assert.equal(claimCat(unlocked, 0), false);
  assert.equal(selectCat(unlocked, 1), false);
  assert.equal(selectCat(unlocked, -1), true);
  assert.equal(selectCat(unlocked, 0), true);
  assert.deepEqual(restoreAdoption({ adoption: unlocked }), unlocked);
  assert.equal(restoreAdoption({ unlocked: 159 }).completed, 159);
  const all = restoreAdoption({ unlocked: 159, levelTimesV2: { 159: 10000 } });
  assert.equal(claimCat(all, 7), true);
});

function boot(initial, supportsShare = true, initialNow = 100000) {
  let saved = structuredClone(initial), touchEnd, frame, menu, now = initialNow;
  const labels = [], shares = [], toasts = [], cache = {}, sounds=[];
  const gradient = () => ({ addColorStop() {} });
  const ctx = new Proxy({ globalAlpha: 1, createRadialGradient: gradient, createLinearGradient: gradient, fillText: text => labels.push(String(text)) }, {
    get: (target, key) => target[key] ?? (() => {}), set: (target, key, value) => { target[key] = value; return true; }
  });
  class Clock extends Date { static now() { return now; } }
  const sandbox = vm.createContext({ console, Date: Clock, setTimeout, clearTimeout, requestAnimationFrame: fn => { frame = fn; },
    wx: { createCanvas: () => ({ getContext: () => ctx }), createImage: () => ({}),
      getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 1 }),
      getStorageSync: () => saved, setStorageSync: (_, value) => { saved = structuredClone(value); },
      onTouchEnd: fn => { touchEnd = fn; }, showShareMenu() {}, onShareAppMessage: fn => { menu = fn; },
      shareAppMessage: supportsShare ? value => shares.push(value) : undefined,
      showToast: value => toasts.push(value), vibrateShort() {}, createInnerAudioContext: () => ({ stop() {}, play() {sounds.push(this.src);} }) }
  });
  function load(file) {
    const resolved = require.resolve(file);
    if (cache[resolved]) return cache[resolved].exports;
    const module = { exports: {} }; cache[resolved] = module;
    const expose=resolved===path.resolve(__dirname,'../game.js')?'\nmodule.exports={state,place,undo};':'';
    const wrapper = vm.runInContext(`(function(require,module,exports){${fs.readFileSync(resolved, 'utf8')}${expose}\n})`, sandbox, { filename: resolved });
    wrapper(name => load(path.resolve(path.dirname(resolved), name)), module, module.exports);
    return module.exports;
  }
  const entry=load(path.resolve(__dirname, '../game.js'));
  return { tap(x,y) { touchEnd({ changedTouches: [{ clientX:x, clientY:y }] }); frame(); },
    tick(ms) { now += ms; frame(); }, labels, shares, toasts, sounds,entry, get menu() { return menu(); }, get saved() { return saved; } };
}

test('old players can claim from home, share the new cat, switch companions and reload', () => {
  const game = boot({ puzzleSet: 4, unlocked: 40, tutorialDone: true });
  game.tap(190,400); game.tap(275,700); game.tap(145,230);
  assert.ok(game.labels.includes('新伙伴到家啦'));
  assert.deepEqual(game.saved.adoption.claimed, [0]);
  game.tick(1800); game.tap(190,735);
  assert.equal(game.shares.length, 1);
  assert.match(game.shares[0].title, /橘子/);
  assert.deepEqual(game.saved.adoption.claimed, [0]);
  game.tap(190,655); game.tap(275,728); game.tap(145,230);
  assert.deepEqual(game.saved.adoption.claimed, [0]);
  assert.equal(game.saved.adoption.selected, 0);
  const reload = boot(game.saved); reload.tap(190,400);
  assert.equal(reload.entry.state.adoption.selected,0);
  assert.ok(!reload.labels.includes('橘子 · 点我摸摸头'));
  assert.match(reload.menu.title, /橘子/);
  reload.tap(275,728); reload.tap(190,760);
  assert.equal(reload.saved.adoption.selected, -1);
});

test('home more menu opens settings and dismisses without starting a level',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true});
  game.tap(190,400);game.tap(315,796);game.tap(285,718);
  assert.equal(game.entry.state.screen,'settings');
  game.tap(25,65);game.tap(315,796);game.tap(100,651);
  assert.equal(game.entry.state.screen,'home');
  assert.equal(game.entry.state.homeMenuOpen,false);
  game.tap(190,651);assert.equal(game.entry.state.screen,'play');
});

test('petting the home companion only changes transient feedback, not progress',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true,unlocked:20,adoption:{completed:20,claimed:[0],selected:0}});
  game.tap(190,400);const before=structuredClone(game.saved);
  game.tap(195,300);
  assert.equal(game.entry.state.screen,'home');assert.equal(game.entry.state.homePet.index,0);
  assert.ok(game.labels.includes('摸摸收到啦，喵。'));
  assert.deepEqual(game.saved,before);
  game.tap(195,300);assert.equal(game.entry.state.homePet.count,0);
  game.tick(3000);game.labels.length=0;game.tick(1);
  assert.ok(!game.labels.includes('摸摸收到啦，喵。'));
});

test('music autoplays without touch and both settings switch and remember tracks',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true,musicTrack:1});
  assert.deepEqual(game.sounds,['audio/afternoon-nap.mp3']);
  game.tap(190,400);game.tap(315,796);game.tap(285,718);
  game.tap(190,675);game.tick(250);
  assert.equal(game.entry.state.musicTrack,2);assert.equal(game.saved.musicTrack,2);
  assert.equal(game.sounds.at(-1),'audio/moonlit-window.mp3');
  const reload=boot(game.saved);
  assert.deepEqual(reload.sounds,['audio/moonlit-window.mp3']);
  game.tap(25,65);game.tap(190,651);
  game.entry.state.settingsOpen=true;
  game.tap(190,560);game.tick(250);
  assert.equal(game.entry.state.musicTrack,0);assert.equal(game.saved.musicTrack,0);
  assert.equal(game.entry.state.settingsOpen,true);
  assert.equal(game.sounds.at(-1),'audio/sunny-paws.mp3');
});

test('saved mute prevents autoplay and switching tracks stays silent',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true,sound:false,musicTrack:0});
  assert.equal(game.sounds.length,0);
  game.tap(190,400);game.tap(315,796);game.tap(285,718);game.tap(190,620);
  assert.equal(game.saved.musicTrack,1);assert.equal(game.sounds.length,0);
  game.tap(190,220);
  assert.ok(game.sounds.includes('audio/afternoon-nap.mp3'));
});

test('music and effects settings remain independent and volume and mode survive reload',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true,musicTrack:0});
  game.tap(190,400);game.tap(315,796);game.tap(285,718);
  game.tap(190,220);assert.equal(game.entry.state.musicEnabled,false);assert.equal(game.entry.state.sound,true);
  game.tap(320,285);game.tap(60,415);game.tap(190,480);
  assert.equal(game.saved.musicVolume,.34);assert.equal(game.saved.soundVolume,.9);assert.equal(game.saved.musicSingle,true);
  const restored=boot(game.saved);assert.equal(restored.sounds.length,0);
  assert.equal(restored.entry.state.musicVolume,.34);assert.equal(restored.entry.state.musicSingle,true);
  game.tap(190,220);game.tap(190,350);
  assert.equal(game.entry.state.musicEnabled,true);assert.equal(game.entry.state.sound,false);
});

test('locked cards do nothing and unsupported sharing does not grant rewards', () => {
  const game = boot({ puzzleSet: 4, unlocked: 0 }, false);
  game.tap(190,400); game.tap(275,728); game.tap(145,230);
  assert.equal(game.saved.adoption, undefined);
  game.tap(25,65); game.tap(315,796); game.tap(285,662);
  assert.equal(game.shares.length, 0);
  assert.equal(game.toasts.length, 1);
  assert.equal(game.saved.adoption, undefined);
});

test('finishing chapter 20 offers its cat and chapter reward survives closing the game', () => {
  const board = require('../src/puzzles')[19];
  const cats = board.solution.map((col,row) => row * board.size + col);
  const game = boot({ puzzleSet: 4, unlocked: 19, tutorialDone: true, progress: { level: 19, cats, marks: [], elapsed: 5000 } });
  game.tap(190,400); game.tap(190,651); game.tick(320);
  assert.ok(game.labels.includes('领取新伙伴 · 橘子'));
  assert.equal(game.saved.adoption.completed, 20);
  game.tap(190,580);
  assert.deepEqual(game.saved.adoption.claimed, [0]);
  const reload = boot(game.saved); reload.tap(190,400);
  assert.equal(reload.entry.state.adoption.selected,0);
});

test('home and result sharing use distinct titles and do not change progress', () => {
  const board = require('../src/puzzles')[0];
  const game = boot({ puzzleSet: 4, tutorialDone: true, progress: { level: 0, cats: board.solution.map((col,row) => row * board.size + col), marks: [], elapsed: 5000 } });
  game.tap(190,400); game.tap(315,796); game.tap(285,662);
  assert.match(game.shares[0].title, /一只猫/);
  game.tap(190,651); game.tick(320);
  game.tap(195,670);game.tap(20,580);game.tap(272,750);
  assert.equal(game.entry.state.screen,'result');
  assert.equal(game.shares.length,1);
  game.tap(272,670);
  assert.match(game.shares[1].title, /第1关/);
  assert.equal(game.saved.unlocked, 1);
  assert.deepEqual(game.saved.adoption.claimed, []);
  game.tap(118,670);assert.equal(game.entry.state.screen,'home');
});

test('correct placement plays success cue once; wrong, removed and restored cats do not',()=>{
  const board=require('../src/puzzles')[0],good=board.solution.map((c,r)=>r*board.size+c).find(i=>!board.givens.includes(i));
  const bad=board.regions.findIndex((_,i)=>!board.givens.includes(i)&&board.solution[Math.floor(i/board.size)]!==i%board.size);
  const game=boot({puzzleSet:4,tutorialDone:true});game.tap(190,400);game.tap(190,651);
  game.entry.place(bad);assert.equal(game.entry.state.placeAnimations.size,0);
  game.tick(100);game.entry.place(good);
  assert.ok(game.entry.state.placeAnimations.has(good));assert.equal(game.sounds.filter(src=>src==='audio/place.wav').length,1);
  game.tick(100);game.entry.place(good);
  assert.equal(game.entry.state.placeAnimations.has(good),false);
  assert.equal(game.sounds.filter(src=>src.includes('/place')).length,1);
  const restored=boot({puzzleSet:4,tutorialDone:true,progress:{level:0,cats:[good],marks:[],elapsed:1000}});
  restored.tap(190,400);restored.tap(190,651);
  assert.equal(restored.entry.state.placeAnimations.size,0);
  assert.equal(restored.sounds.filter(src=>src.endsWith('.wav')).length,0);
  assert.equal(restored.sounds.filter(src=>src.endsWith('.mp3')).length,1);
});

test('line completion gets CLEAR instead of stacking a placement melody',()=>{
  const board=require('../src/puzzles')[0],good=board.solution.map((c,r)=>r*board.size+c).find(i=>!board.givens.includes(i));
  const row=Math.floor(good/board.size),marks=Array.from({length:board.size},(_,col)=>row*board.size+col).filter(i=>i!==good);
  const game=boot({puzzleSet:4,tutorialDone:true,progress:{level:0,cats:[],marks,elapsed:1000}});
  game.tap(190,400);game.tap(190,651);game.entry.place(good);
  assert.ok(game.sounds.includes('audio/clear.wav'));assert.ok(!game.sounds.some(src=>src.includes('/place')));
  assert.ok(game.entry.state.placeAnimations.has(good));
});


test('daily calendar reads old records, selects dates, equips earned decorations and restores them',()=>{
  const now=Date.parse('2026-10-30T04:00:00Z');
  const records=Object.fromEntries([1,3,8,10,15,20,29].map(day=>['2026-10-'+String(day).padStart(2,'0'),60000]));
  const game=boot({puzzleSet:4,tutorialDone:true,dailyTimeV4:records},true,now);
  game.tap(190,400);game.tap(110,728);
  assert.equal(game.entry.state.screen,'dailyCalendar');
  assert.equal(Object.keys(game.entry.state.dailyRecords).length,7);
  const day=require('../src/dailyCalendar').monthDays('2026-10')[28];game.tap(day.x+20,day.y+20);
  assert.ok(game.labels.some(label=>label.includes('完成用时 01:00')));
  game.tap(305,640);assert.equal(game.entry.state.dailyDecoration,null);
  game.tap(195,640);assert.equal(game.saved.dailyDecoration,1);
  const restored=boot(game.saved,true,now);assert.equal(restored.entry.state.dailyDecoration,1);
  game.tap(332,172);assert.equal(game.entry.state.calendarMonth,'2026-10');
  game.tap(25,65);assert.equal(game.entry.state.screen,'home');
  assert.deepEqual(game.saved.dailyTimeV4,records);
});

test('challenge completed after midnight stamps its starting date and does not complete the new day',()=>{
  const game=boot({puzzleSet:4,tutorialDone:true},true,Date.parse('2026-10-30T15:59:59Z'));
  game.tap(190,400);game.tap(110,728);game.tap(195,742);
  assert.equal(game.entry.state.dailyDate,'2026-10-30');
  game.tick(2000);
  const board=game.entry.state.board;
  board.solution.forEach((col,row)=>game.entry.place(row*board.size+col));game.tick(400);
  assert.equal(game.entry.state.screen,'result');
  assert.equal(game.saved.dailyTimeV4['2026-10-30'],2000);
  assert.equal(game.saved.dailyTimeV4['2026-10-31'],undefined);
  game.tap(195,760);assert.equal(game.entry.state.calendarToday,'2026-10-31');
  assert.equal(Object.keys(game.entry.state.dailyRecords).length,1);
  game.tap(195,742);assert.equal(game.entry.state.dailyDate,'2026-10-31');
  assert.equal(game.entry.state.screen,'play');
});


test('reopening a completed daily challenge shows its saved time without adding another stamp',()=>{
  const date='2026-10-30',game=boot({puzzleSet:4,tutorialDone:true,dailyTimeV4:{[date]:61000}},true,Date.parse('2026-10-30T04:00:00Z'));
  game.tap(190,400);game.tap(110,728);game.tap(195,742);
  assert.equal(game.entry.state.screen,'result');assert.equal(game.entry.state.elapsed,61000);
  game.tap(195,760);assert.equal(Object.keys(game.entry.state.dailyRecords).length,1);
  game.tap(195,742);assert.equal(game.entry.state.elapsed,61000);
  assert.equal(Object.keys(game.saved.dailyTimeV4).length,1);
});
