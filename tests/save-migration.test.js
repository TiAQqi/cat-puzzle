const test = require('node:test');
const assert = require('node:assert/strict');
const { migrateSave } = require('../src/saveMigration');

test('v4 archives replaced boards and daily progress without losing unlocks or old results', () => {
  const progress = { level: 12, cats: [1], elapsed: 5000 };
  const dailyProgress = { level: 30, date: '2026-10-29' };
  const save = { puzzleSet: 3, unlocked: 99, sound: false, progress, dailyProgress,
    levelTimesV2: { 0: 100, 10: 200, 19: 300, 20: 400, 99: 500 }, dailyTimeV3: { '2026-10-28': 600 } };
  assert.equal(migrateSave(save), true);
  assert.equal(save.puzzleSet, 4);
  assert.equal(save.progress, null);
  assert.equal(save.dailyProgress, null);
  assert.deepEqual(save.levelTimesV2, { 0: 100, 20: 400, 99: 500 });
  assert.equal(save.previousPuzzleSetV3.progress, progress);
  assert.equal(save.previousPuzzleSetV3.dailyProgress, dailyProgress);
  assert.equal(save.previousPuzzleSetV3.levelTimes[10], 200);
  assert.equal(save.dailyTimeV3['2026-10-28'], 600);
  assert.equal(save.unlocked, 100);
  assert.equal(save.sound, false);
  const archived = save.previousPuzzleSetV3;
  assert.equal(migrateSave(save), false);
  assert.equal(save.previousPuzzleSetV3, archived);
});

test('reaching level 100 without completing it does not unlock level 101', () => {
  const save = { puzzleSet: 3, unlocked: 99 };
  migrateSave(save);
  assert.equal(save.unlocked, 99);
});

test('v4 preserves unfinished unchanged levels at both chapter boundaries', () => {
  for (const level of [0, 9, 20, 99]) {
    const progress = { level, cats: [1], marks: [2], elapsed: 3000 };
    const save = { puzzleSet: 3, progress };
    migrateSave(save);
    assert.equal(save.progress, progress);
  }
});
