const TRACKS = ['audio/sunny-paws.mp3', 'audio/afternoon-nap.mp3', 'audio/moonlit-window.mp3'];
const TRACK_NAMES = ['晴天猫步', '午后小憩', '月下窗台'];

function createMusic(api, initialTrack, onTrackChange = () => {}) {
  let audio = null, enabled = false, active = true, started = false, playing = false;
  let volume = .24, single = false, mode='list', fade = null;
  let index = Number.isInteger(initialTrack) && initialTrack >= 0 && initialTrack < TRACKS.length
    ? initialTrack : Math.floor(Math.random() * TRACKS.length);
  function dispose() {
    fade = null;
    const previous = audio;
    audio = null; playing = false;
    try { if (previous) previous.destroy(); } catch (_) {}
  }
  function resume() {
    if (!enabled || !active || !started || playing || !api.createInnerAudioContext) return;
    try {
      if (!audio) {
        const current = api.createInnerAudioContext();
        audio = current;
        current.volume = 0;
        current.loop = single;
        if (current.onEnded) current.onEnded(() => {
          if (audio !== current) return;
          playing = false;
          if (!single) index = (index + 1 + (mode==='shuffle'?Math.floor(Math.random()*(TRACKS.length-1)):0)) % TRACKS.length;
          onTrackChange(index);
          current.src = TRACKS[index];
          resume();
        });
        if (current.onError) current.onError(error => {
          if (audio !== current) return;
          console.warn('背景音乐播放失败', error);
          dispose(); // Retry on the next interaction, never spin on a missing file.
          index = (index + 1) % TRACKS.length;
          onTrackChange(index);
        });
        current.src = TRACKS[index];
      }
      playing = true;
      audio.play();
      fade = { at: Date.now(), from: audio.volume, to: volume };
    } catch (error) { dispose(); console.warn('背景音乐播放失败', error); }
  }
  function pause() {
    if (fade?.switchTrack) { dispose(); return; }
    fade = null;
    playing = false;
    try { if (audio) audio.pause(); } catch (_) { dispose(); }
  }
  if (api.onHide) api.onHide(() => { active = false; pause(); });
  if (api.onShow) api.onShow(() => { active = true; resume(); });
  return {
    getTrack() { return index; },
    select(value) {
      if (!Number.isInteger(value) || value < 0 || value >= TRACKS.length || value === index) return;
      index = value; onTrackChange(index);
      if (audio && playing) fade = { at: Date.now(), from: audio.volume, to: 0, switchTrack: true };
      else { dispose(); resume(); }
    },
    setVolume(value) {
      if (!Number.isFinite(value)) return;
      volume = Math.max(0, Math.min(1, value));
      if (audio && !fade?.switchTrack) fade = { at: Date.now(), from: audio.volume, to: volume };
    },
    setSingle(value) { single = Boolean(value);mode=single?'single':'list';if (audio) audio.loop = single; },
    setMode(value) {if(!['list','single','shuffle'].includes(value))return;mode=value;single=mode==='single';if(audio)audio.loop=single;},
    getMode() {return mode;},
    update(now = Date.now()) {
      if (!fade || !audio) return;
      try {
        const progress = Math.max(0, Math.min(1, (now - fade.at) / 220));
        audio.volume = fade.from + (fade.to - fade.from) * progress;
        if (progress === 1) {
          const switchTrack = fade.switchTrack; fade = null;
          if (switchTrack) { dispose(); resume(); }
        }
      } catch (error) { dispose(); console.warn('背景音乐渐变失败', error); }
    },
    next() {
      dispose();
      index = (index + 1 + (mode==='shuffle'?Math.floor(Math.random()*(TRACKS.length-1)):0)) % TRACKS.length;
      onTrackChange(index);
      resume();
    },
    setEnabled(value) { enabled = Boolean(value); if (enabled) resume(); else pause(); },
    start() { started = true; resume(); }
  };
}
module.exports = { createMusic, TRACKS, TRACK_NAMES };
