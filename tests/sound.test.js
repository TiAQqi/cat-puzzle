const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function boot() {
  let now = 0;
  const contexts = [];
  const scope = { module: { exports: {} }, console, Date: { now: () => now }, wx: {
    createInnerAudioContext() {
      const audio = { plays: 0, stops: 0, play() { this.plays++; }, stop() { this.stops++; },
        onError(fn) { this.error = fn; }, destroy() { this.destroyed = true; } };
      contexts.push(audio);
      return audio;
    }
  } };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/platform.js'), 'utf8'), scope);
  return { sound: scope.module.exports.sound, setSoundVolume: scope.module.exports.setSoundVolume, contexts, advance(ms) { now += ms; } };
}

test('effect volume updates active contexts and applies to newly created variants',()=>{
  const game=boot();game.sound(true,'mark');
  game.setSoundVolume(.5);assert.equal(game.contexts[0].volume,.55*.5);
  game.advance(80);game.sound(true,'mark');assert.equal(game.contexts[1].volume,.55*.5);
  game.setSoundVolume(0);assert.equal(game.contexts[0].volume,0);assert.equal(game.contexts[1].volume,0);
});

test('rapid action sounds are bounded and alternate without cutting the previous note', () => {
  const game = boot();
  game.sound(true, 'mark');
  for (let i = 0; i < 20; i++) game.sound(true, 'mark');
  assert.equal(game.contexts.length, 1);
  assert.equal(game.contexts[0].plays, 1);
  game.advance(60); game.sound(true, 'mark');
  assert.equal(game.contexts[0].stops, 1);
  assert.equal(game.contexts[1].src, 'audio/mark-2.wav');
  for (let i = 0; i < 100; i++) { game.advance(60); game.sound(true, 'mark'); }
  assert.equal(game.contexts.length, 3);
});

test('result cues stop existing sounds and disabling audio stops the result immediately', () => {
  const game = boot();
  game.sound(true, 'tap'); game.sound(true, 'clear');
  game.advance(320); game.sound(true, 'win');
  assert.equal(game.contexts[0].stops, 2);
  assert.equal(game.contexts[1].stops, 2);
  const win = game.contexts[2];
  const previousStops = win.stops;
  game.sound(false, 'mark');
  assert.equal(win.stops, previousStops + 1);
  assert.equal(game.contexts.length, 3);
  assert.equal(win.plays, 1);
});

test('an audio load failure can recover on a subsequent interaction', () => {
  const game = boot();
  game.sound(true, 'clear');
  game.contexts[0].error({ errMsg: 'simulated loading failure' });
  assert.equal(game.contexts[0].destroyed, true);
  game.advance(200); game.sound(true, 'clear');
  assert.equal(game.contexts.length, 2);
  assert.equal(game.contexts[1].plays, 1);
});

test('placement cue respects mute and rapid repeats rotate through bounded variants',()=>{
  const game=boot();game.sound(false,'place');assert.equal(game.contexts.length,0);
  game.sound(true,'place');game.sound(true,'place');assert.equal(game.contexts.length,1);
  game.advance(80);game.sound(true,'place');game.advance(80);game.sound(true,'place');
  assert.deepEqual(game.contexts.map(audio=>audio.src),['audio/place.wav','audio/place-2.wav','audio/place-3.wav']);
  game.advance(80);game.sound(true,'place');assert.equal(game.contexts.length,3);
  assert.equal(game.contexts[0].plays,2);
});
