const KEY = 'cat-puzzle-save-v1';
function readSave() {
  try { return wx.getStorageSync(KEY) || {}; } catch (_) { return {}; }
}
function writeSave(value) {
  try { wx.setStorageSync(KEY, value); } catch (_) { /* storage can be unavailable */ }
}
function vibrate(enabled, strength = 'light') {
  if (!enabled || !wx.vibrateShort) return;
  try { wx.vibrateShort({ type: strength }); } catch (_) { /* device may not support haptics */ }
}
const sounds = {};
let soundVolume = 1;
function setSoundVolume(value) {
  if (!Number.isFinite(value)) return;
  soundVolume = Math.max(0, Math.min(1, value));
  for (const [key, audio] of Object.entries(sounds)) {
    try { audio.volume = soundProfiles[key.replace(/-\d+$/, '')].volume * soundVolume; } catch (_) {}
  }
}
const soundProfiles = {
  mark: { volume: .55, interval: 55, variants: 3 },
  tap: { volume: .7, interval: 65, variants: 3 },
  place: { volume: .68, interval: 75, variants: 3 },
  clear: { volume: .72, interval: 180, variants: 1 },
  wrong: { volume: .65, interval: 150, variants: 1 },
  win: { volume: .78, interval: 500, variants: 1 },
  lose: { volume: .7, interval: 500, variants: 1 }
};
const lastSoundAt = {};
const nextVariant = {};
function stopSounds() {
  for (const audio of Object.values(sounds)) {
    try { audio.stop(); } catch (_) { /* A failed context must not block the others. */ }
  }
}
function sound(enabled, name) {
  if (!enabled) { stopSounds(); return; }
  const profile = soundProfiles[name];
  if (!profile || !wx.createInnerAudioContext) return;
  const now = Date.now();
  if (now - (lastSoundAt[name] ?? -Infinity) < profile.interval) return;
  try {
    const variant = nextVariant[name] || 0;
    const key = `${name}${variant ? `-${variant + 1}` : ''}`;
    if (!sounds[key]) {
      const audio = wx.createInnerAudioContext();
      audio.src = `audio/${key}.wav`; audio.volume = profile.volume * soundVolume;
      if (audio.onError) audio.onError(error => {
        console.warn('音效播放失败', key, error);
        if (sounds[key] === audio) delete sounds[key];
        try { if (audio.destroy) audio.destroy(); } catch (_) {}
      });
      sounds[key] = audio;
    }
    // Let alternating short notes ring out; result cues take over the whole mix.
    if (name === 'win' || name === 'lose') stopSounds();
    sounds[key].stop(); sounds[key].play();
    lastSoundAt[name] = now;
    nextVariant[name] = (variant + 1) % profile.variants;
  } catch (error) { console.warn('音效播放失败', error); }
}
const DAILY_TIME_KEY = 'daily_time_v4';
function publishTime(date, elapsed, complete) {
  if (!wx.setUserCloudStorage) { if (complete) complete(false); return; }
  try {
    wx.setUserCloudStorage({
      KVDataList: [{ key: DAILY_TIME_KEY, value: `${date}|${elapsed}` }],
      success: () => { if (complete) complete(true); },
      fail: error => { console.warn('好友用时上传失败', error); if (complete) complete(false); }
    });
  } catch (error) { console.warn('好友用时上传失败', error); if (complete) complete(false); }
}
let rankRequest = 0;
function showFriendRank(date, ownTime, onStatus) {
  const id = ++rankRequest;
  if (!wx.getOpenDataContext) return false;
  try {
    const context = wx.getOpenDataContext();
    let finished = false, watchdog;
    const status = (message, kind) => {
      if (id !== rankRequest || finished) return;
      if(kind !== 'loading'){finished=true;clearTimeout(watchdog);}
      try { context.postMessage({ type: 'status', message }); }
      catch(error){console.warn('好友榜状态发送失败',error);}
      if (onStatus) onStatus(kind,message);
    };
    watchdog=setTimeout(()=>status('好友榜准备超时，请检查网络后重试。','timeout'),30000);
    if(watchdog?.unref)watchdog.unref();
    status('正在准备好友榜…', 'loading');
    const read = () => {
      if(id!==rankRequest||finished)return;
      let uploadTimer;
      const load = () => {
        clearTimeout(uploadTimer);
        if(id!==rankRequest||finished)return;
        try {
          context.postMessage({ type: 'rank', key: DAILY_TIME_KEY, date });
          finished=true;clearTimeout(watchdog);
          if (onStatus) onStatus('reading','正在读取好友用时…');
        }catch(error){console.warn('好友榜请求发送失败',error);status('好友榜暂不可用，请重试。','unsupported');}
      };
      if (ownTime) {
        uploadTimer=setTimeout(load,5000);
        if(uploadTimer?.unref)uploadTimer.unref();
        publishTime(date, ownTime, load);
      }
      else load();
    };
    const authorizeFriend = () => {
      if(id!==rankRequest||finished)return;
      if (!wx.authorize) {
        status('当前环境无法申请微信朋友信息权限，请用微信真机预览。', 'unsupported');
        return;
      }
      try { wx.authorize({
        scope: 'scope.WxFriendInteraction',
        success: read,
        fail: error => {
          console.warn('微信朋友信息授权失败', error);
          const code = error?.errCode ?? error?.errno ?? '无错误码';
          const detail = String(error?.errMsg || '');
          const privacy = Number(code) === 1026 || /privacy|隐私|please go to mp|announce.*usage/i.test(detail);
          if (privacy) {
            status(`好友榜暂不可用（${code}）\n请核对“用户隐私保护指引”中的\n“微信朋友关系”和“隐私授权弹窗”，\n保存后重新预览小游戏。`, 'configuration');
            return;
          }
          let devtools = false;
          try { devtools = wx.getSystemInfoSync?.().platform === 'devtools'; } catch (_) {}
          const instruction = devtools
            ? '开发者工具可能无法模拟好友关系，请用微信真机预览。'
            : '请在微信设置中允许使用朋友信息，然后重试。';
          status(`好友授权失败（${code}）\n${instruction}`, devtools ? 'simulator' : 'denied');
        }
      }); } catch(error){console.warn('好友授权调用失败',error);status('好友授权暂不可用，请重试。','unsupported');}
    };
    if (wx.requirePrivacyAuthorize) {
      status('正在确认隐私授权…', 'loading');
      wx.requirePrivacyAuthorize({
        success: authorizeFriend,
        fail: error => {
          console.warn('小游戏隐私授权失败', error);
          const code = error?.errCode ?? error?.errno;
          if (Number(code) === 1026 || /open official popup|onNeedPrivacyAuthorization/i.test(String(error?.errMsg || ''))) {
            status('隐私授权弹窗尚未启用（1026）\n请在微信公众平台的“服务内容声明”\n中开启“隐私授权弹窗”，然后重试。', 'configuration');
          } else status('请先同意小游戏隐私保护指引，\n再查看今日好友榜。', 'privacy');
        }
      });
    } else authorizeFriend();
    return true;
  }
  catch (error) { console.warn('好友榜暂不可用', error); return false; }
}
function openFriendSettings(onDone) {
  if (!wx.openSetting) { if (onDone) onDone(false); return; }
  try {
    wx.openSetting({
      success: result => { if (onDone) onDone(Boolean(result.authSetting?.['scope.WxFriendInteraction'])); },
      fail: error => { console.warn('微信设置打开失败', error); if (onDone) onDone(false); }
    });
  } catch (error) { console.warn('微信设置打开失败', error); if (onDone) onDone(false); }
}
module.exports = { readSave, writeSave, vibrate, sound, setSoundVolume, publishTime, showFriendRank, openFriendSettings };
