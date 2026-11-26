const AD_UNIT_ID = 'adunit-d6bdee27716662a0';

function createRewardedHint(wx, adUnitId = AD_UNIT_ID) {
  let videoAd = null, pending = null, showing = false;
  function finish(result) {
    const callback = pending;
    pending = null; showing = false;
    if (callback) callback(result);
  }
  try {
    if (typeof wx.createRewardedVideoAd === 'function') {
      videoAd = wx.createRewardedVideoAd({ adUnitId });
      videoAd.onClose(result => finish(result?.isEnded === true ? 'completed' : 'cancelled'));
      videoAd.onError(error => {
        console.warn('激励视频广告错误', error);
        // During show/load, the rejected promise drives the retry.
        if (showing) finish('failed');
      });
    }
  } catch (error) {
    console.warn('激励视频广告初始化失败', error);
    videoAd = null;
  }
  return {
    async show(callback) {
      if (pending) return;
      if (!videoAd) { callback('unavailable'); return; }
      pending = callback;
      try {
        try { await videoAd.show(); }
        catch (_) {
          if (pending !== callback) return;
          await videoAd.load();
          if (pending !== callback) return;
          await videoAd.show();
        }
        if (pending === callback) showing = true;
      } catch (error) {
        console.warn('激励视频广告显示失败', error);
        if (pending === callback) finish('failed');
      }
    }
  };
}

module.exports = { createRewardedHint, AD_UNIT_ID };
