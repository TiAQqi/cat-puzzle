const test = require('node:test');
const assert = require('node:assert/strict');
const { createMusic, TRACKS } = require('../src/music');
function boot() {
  const contexts = [];
  const api = {
    onHide(fn) { this.hide = fn; }, onShow(fn) { this.show = fn; },
    createInnerAudioContext() {
      const audio = { plays: 0, pauses: 0, play() { this.plays++; }, pause() { this.pauses++; },
        destroy() { this.destroyed = true; }, onEnded(fn) { this.end = fn; }, onError(fn) { this.error = fn; } };
      contexts.push(audio); return audio;
    }
  };
  return { api, contexts, music: createMusic(api) };
}
test('music starts on explicit startup, cycles all tracks and reuses one context', () => {
  const { music, contexts } = boot();
  music.setEnabled(true); assert.equal(contexts.length, 0);
  music.start(); const audio = contexts[0], first = audio.src, seen = new Set([first]);
  music.start(); assert.equal(audio.plays, 1);
  audio.end(); seen.add(audio.src); audio.end(); seen.add(audio.src); audio.end();
  assert.equal(audio.src, first); assert.deepEqual([...seen].sort(), [...TRACKS].sort());
  assert.equal(contexts.length, 1);
});

test('manual selection fades out then in, single mode repeats and mute cancels a pending switch', () => {
  const { music, contexts, api } = boot();
  music.setVolume(.4);music.setSingle(true);music.setEnabled(true);music.start();
  const first=contexts[0], index=music.getTrack();
  music.update(Date.now()+250);assert.equal(first.volume,.4);assert.equal(first.loop,true);
  first.end();assert.equal(music.getTrack(),index);
  music.select((index+1)%3);assert.equal(contexts.length,1);
  music.update(Date.now()+250);assert.equal(first.destroyed,true);
  const second=contexts[1];assert.equal(second.volume,0);
  music.update(Date.now()+250);assert.equal(second.volume,.4);
  music.select((index+2)%3);api.hide();music.update(Date.now()+500);
  assert.equal(second.destroyed,true);assert.equal(contexts.length,2);
  music.setEnabled(false);api.show();assert.equal(contexts.length,2);
  music.setEnabled(true);assert.equal(contexts[2].src,TRACKS[(index+2)%3]);
});
test('mute and background suspend playback and foreground respects mute', () => {
  const { music, api, contexts } = boot();
  music.start(); assert.equal(contexts.length, 0);
  music.setEnabled(true); const audio = contexts[0];
  api.hide(); music.start(); assert.equal(audio.plays, 1);
  api.show(); assert.equal(audio.plays, 2);
  music.setEnabled(false); api.hide(); api.show(); assert.equal(audio.plays, 2);
  music.setEnabled(true); assert.equal(audio.plays, 3);
  assert.ok(audio.pauses >= 2);
});
test('failed music is disposed and retries on a later interaction', () => {
  const { music, contexts } = boot(); music.setEnabled(true); music.start();
  const old = contexts[0]; old.error('simulated'); assert.equal(old.destroyed, true);
  assert.equal(contexts.length, 1); music.start(); assert.equal(contexts.length, 2);
  const next = contexts[1]; old.end(); assert.equal(next.plays, 1);
  assert.notEqual(next.src, old.src);
});
