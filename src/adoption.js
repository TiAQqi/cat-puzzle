const CATS = [
  { name: '橘子', color: '#ffe0c4' }, { name: '银豆', color: '#dcebdc' },
  { name: '奶油', color: '#eee2f6' }, { name: '花卷', color: '#ffe9bc' },
  { name: '蓝莓', color: '#d9eafa' }, { name: '可可', color: '#f6ddd7' },
  { name: '栗子', color: '#e3edcf' }, { name: '云朵', color: '#e1eff8' }
].map((cat, index) => ({ ...cat, level: (index + 1) * 20 }));

function restoreAdoption(save) {
  const records = Object.keys(save.levelTimesV2 || {}).filter(key => Number.isInteger(Number(key)) && Number(key) >= 0 && Number(key) < 160 && save.levelTimesV2[key] > 0);
  const completed = Math.min(160, Math.max(0, Number(save.unlocked) || 0, Number(save.adoption?.completed) || 0, ...records.map(key => Number(key) + 1)));
  const claimed = [...new Set((Array.isArray(save.adoption?.claimed) ? save.adoption.claimed : [])
    .filter(index => Number.isInteger(index) && CATS[index] && CATS[index].level <= completed))];
  return { completed, claimed, selected: claimed.includes(save.adoption?.selected) ? save.adoption.selected : -1 };
}
function restoreTrial(save) {
  const trial = save?.catTrial;
  if (!trial || !Number.isInteger(trial.id) || !CATS[trial.id] || !Number.isFinite(trial.remaining) || trial.remaining <= 0) return null;
  return { id: trial.id, remaining: Math.floor(trial.remaining) };
}
function activeCat(state) {
  const trial = state?.catTrial;
  if (trial && Number.isInteger(trial.id) && CATS[trial.id] && trial.remaining > 0) return trial.id;
  return state?.adoption?.selected ?? -1;
}
function pendingCat(adoption) {
  return CATS.findIndex((cat, index) => cat.level <= adoption.completed && !adoption.claimed.includes(index));
}
function claimCat(adoption, index) {
  if (!Number.isInteger(index) || !CATS[index] || CATS[index].level > adoption.completed || adoption.claimed.includes(index)) return false;
  adoption.claimed.push(index); adoption.selected = index;
  return true;
}
function selectCat(adoption, index) {
  if (index !== -1 && !adoption.claimed.includes(index)) return false;
  adoption.selected = index;
  return true;
}
module.exports = { CATS, restoreAdoption, restoreTrial, activeCat, pendingCat, claimCat, selectCat };
