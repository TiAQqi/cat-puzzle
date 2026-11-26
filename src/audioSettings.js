const { TRACK_NAMES } = require('./music');
function restoreAudio(save) {
  const volume = (value, fallback) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
  const mode=['list','single','shuffle'].includes(save.musicMode)?save.musicMode:save.musicSingle?'single':'list';
  return { musicEnabled: typeof save.musicEnabled === 'boolean' ? save.musicEnabled : save.sound !== false,
    musicVolume: volume(save.musicVolume, .24), soundVolume: volume(save.soundVolume, 1), musicSingle: mode==='single',musicMode:mode };
}
function settingsAction(x, y) {
  if (x < 42 || x > 348) return null;
  if (y >= 130 && y <= 180) return 'haptics';
  if (y >= 198 && y <= 248) return 'music';
  if (y >= 260 && y <= 310) return x < 100 ? 'musicDown' : x > 290 ? 'musicUp' : null;
  if (y >= 328 && y <= 378) return 'sound';
  if (y >= 390 && y <= 440) return x < 100 ? 'soundDown' : x > 290 ? 'soundUp' : null;
  if (y >= 458 && y <= 508) return 'mode';
  for (let i = 0; i < TRACK_NAMES.length; i++) if (y >= 542 + i * 54 && y <= 590 + i * 54) return i;
  return null;
}
function drawSettings(ctx, state, { round, label, button }) {
  round(ctx,26,104,338,620,25,'#fffdf8');
  button(ctx,42,130,306,50,`震动反馈  ${state.haptics?'开':'关'}`,'#d8efdd');
  button(ctx,42,198,306,50,`背景音乐  ${state.musicEnabled?'开':'关'}`,'#ffe4b8');
  button(ctx,42,328,306,50,`操作音效  ${state.sound?'开':'关'}`,'#d8efdd');
  for (const [y, value] of [[260,state.musicVolume],[390,state.soundVolume]]) {
    button(ctx,42,y,58,50,'−','#f1e9e0');
    label(ctx,`音量 ${Math.round(value*100)}%`,195,y+32,19,'#6c4c43','center');
    button(ctx,290,y,58,50,'+','#f1e9e0');
  }
  button(ctx,42,458,306,50,state.musicSingle?'播放模式 · 单曲循环':'播放模式 · 自动轮播','#e6dcfa');
  label(ctx,state.musicEnabled?'选择喜欢的曲子':'音乐已关闭 · 仍可选择曲子',195,532,15,'#9a8076','center');
  TRACK_NAMES.forEach((name,i)=>button(ctx,42,542+i*54,306,48,`${state.musicTrack===i?'当前 · ':''}${name}`,state.musicTrack===i?'#d8efdd':'#f3ece5'));
}
module.exports = { restoreAudio, settingsAction, drawSettings };
