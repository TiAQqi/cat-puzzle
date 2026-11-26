const test = require('node:test');
const assert = require('node:assert/strict');
const { createRewardedHint, AD_UNIT_ID } = require('../src/rewardedHint');

function setup(show, load = async () => {}) {
  let close, error, options;
  const ad = createRewardedHint({ createRewardedVideoAd(value) {
    options = value;
    return { show, load, onClose(fn) { close = fn; }, onError(fn) { error = fn; } };
  } });
  assert.equal(options.adUnitId, AD_UNIT_ID);
  return { ad, close: value => close(value), error: () => error(new Error('ad error')) };
}

test('show retries through load and grants exactly once only after completion', async () => {
  let shows = 0, loads = 0;
  const results = [];
  const game = setup(async () => { if (++shows === 1) throw new Error('not loaded'); }, async () => { loads++; });
  await game.ad.show(value => results.push(value));
  assert.equal(shows, 2); assert.equal(loads, 1);
  assert.deepEqual(results, []);
  game.close({ isEnded: true }); game.close({ isEnded: true });
  assert.deepEqual(results, ['completed']);
});

test('load failure releases the request without granting a hint and allows another attempt', async () => {
  const results = [];
  const game = setup(async () => { throw new Error('show failed'); }, async () => { throw new Error('load failed'); });
  await game.ad.show(value => results.push(value));
  game.close({ isEnded: true });
  await game.ad.show(value => results.push(value));
  assert.deepEqual(results, ['failed', 'failed']);
});

test('playback error never grants a reward even if a close event follows', async () => {
  const results = [];
  const game = setup(async () => {});
  await game.ad.show(value => results.push(value));
  game.error(); game.close({ isEnded: true });
  assert.deepEqual(results, ['failed']);
});
