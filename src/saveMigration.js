function migrateSave(save) {
  if (save.puzzleSet === 4) return false;
  if (save.puzzleSet !== 3) {
    save.previousPuzzleSet = { version: save.puzzleSet, progress: save.progress, dailyProgress: save.dailyProgress, levelTimes: save.levelTimesV2 };
    if (save.puzzleSet !== 2 || save.progress?.level >= 20) save.progress = null;
    save.levelTimesV2 = Object.fromEntries(Object.entries(save.levelTimesV2 || {}).filter(([level]) => Number(level) < 20));
    save.dailyProgress = null;
  }
  // Only levels 11–20 changed; keep records and unfinished play everywhere else.
  save.previousPuzzleSetV3 = { version: 3, progress: save.progress, dailyProgress: save.dailyProgress, levelTimes: save.levelTimesV2 };
  const changed = level => Number(level) >= 10 && Number(level) < 20;
  if (save.progress && changed(save.progress.level)) save.progress = null;
  if (save.levelTimesV2) save.levelTimesV2 = Object.fromEntries(Object.entries(save.levelTimesV2).filter(([level]) => !changed(level)));
  save.dailyProgress = null;
  if (save.unlocked === 99 && save.levelTimesV2?.[99] > 0) save.unlocked = 100;
  save.puzzleSet = 4;
  return true;
}
module.exports = { migrateSave };
