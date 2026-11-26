const { createRewardedHint } = require('./rewardedHint');
const { AD_UNITS, AD_POLICY, resolveRewardedUnit } = require('./adConfig');

function customAdStyle(layout = {}) {
  const width = Math.max(280, Math.min(360, Math.round((layout.width || 390) - 24)));
  const left = Math.max(0, Math.round(((layout.width || 390) - width) / 2));
  const top = Math.max(0, Math.round((layout.height || 844) - (layout.safeBottom || 0) - 106));
  return { left, top, width };
}

function shouldShowCustomAd({ screen, daily = false, settingsOpen = false, adPending = false } = {}) {
  if (settingsOpen || adPending) return false;
  if (screen === 'levels') return true;
  return screen === 'result' && !daily;
}

function createAdManager(wx, options = {}) {
  const units = { ...AD_UNITS, ...(options.units || {}) };
  const policy = { ...AD_POLICY, ...(options.policy || {}) };
  const now = typeof options.now === 'function' ? options.now : () => Date.now();
  let layout = { width: 390, height: 844, safeBottom: 0, ...(options.layout || {}) };

  const rewardedAds = new Map();
  let rewardedPending = false;
  let rewardedUsedThisRun = false;
  let lastAdAt = -Infinity;

  let winsSinceInterstitial = 0;
  let interstitialAd = null;
  let interstitialShowing = false;

  let customAd = null;
  let customVisible = false;
  let customFailed = false;

  function getRewarded(slot) {
    const adUnitId = resolveRewardedUnit(slot, units);
    if (!adUnitId) return null;
    if (!rewardedAds.has(adUnitId)) {
      rewardedAds.set(adUnitId, createRewardedHint(wx, adUnitId));
    }
    return rewardedAds.get(adUnitId);
  }

  function ensureInterstitial() {
    if (interstitialAd || !units.interstitial || typeof wx?.createInterstitialAd !== 'function') return interstitialAd;
    try {
      interstitialAd = wx.createInterstitialAd({ adUnitId: units.interstitial });
      interstitialAd.onError?.(error => {
        console.warn('插屏广告加载或展示失败', error);
      });
      interstitialAd.onClose?.(() => {
        interstitialShowing = false;
        try { interstitialAd.load?.(); } catch (_) {}
      });
      interstitialAd.load?.();
    } catch (error) {
      console.warn('插屏广告初始化失败', error);
      interstitialAd = null;
    }
    return interstitialAd;
  }

  function ensureCustomAd() {
    if (customAd || customFailed || !units.customBottom || typeof wx?.createCustomAd !== 'function') return customAd;
    try {
      customAd = wx.createCustomAd({
        adUnitId: units.customBottom,
        adIntervals: 30,
        style: customAdStyle(layout)
      });
      customAd.onLoad?.(() => { customFailed = false; });
      customAd.onError?.(error => {
        console.warn('原生模板广告加载失败', error);
        customFailed = true;
        customVisible = false;
      });
    } catch (error) {
      console.warn('原生模板广告初始化失败', error);
      customFailed = true;
      customAd = null;
    }
    return customAd;
  }

  function showRewarded(slot, callback) {
    if (rewardedPending) return false;
    const ad = getRewarded(slot);
    if (!ad) {
      callback('unavailable');
      return false;
    }
    rewardedPending = true;
    ad.show(result => {
      rewardedPending = false;
      if (result === 'completed') {
        rewardedUsedThisRun = true;
        lastAdAt = now();
      }
      callback(result);
    });
    return true;
  }

  function onRunStart() {
    rewardedUsedThisRun = false;
  }

  function onLevelWin({ daily = false } = {}) {
    if (!daily) winsSinceInterstitial += 1;
  }

  function maybeShowInterstitial({ completedLevels = 0, hasPendingReward = false, daily = false } = {}) {
    if (!units.interstitial || typeof wx?.createInterstitialAd !== 'function') return false;
    if (daily || hasPendingReward || rewardedUsedThisRun || rewardedPending || interstitialShowing) return false;
    if (completedLevels < policy.interstitialMinLevel) return false;
    if (winsSinceInterstitial < policy.interstitialWinInterval) return false;
    if (now() - lastAdAt < policy.interstitialCooldownMs) return false;
    const ad = ensureInterstitial();
    if (!ad) return false;
    interstitialShowing = true;
    try {
      const maybePromise = ad.show();
      winsSinceInterstitial = 0;
      lastAdAt = now();
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.catch(error => {
          console.warn('插屏广告展示失败', error);
          interstitialShowing = false;
        });
      }
      return true;
    } catch (error) {
      console.warn('插屏广告展示失败', error);
      interstitialShowing = false;
      return false;
    }
  }

  function hideCustomAd() {
    if (!customAd || !customVisible) return;
    customVisible = false;
    try { customAd.hide?.(); } catch (_) {}
  }

  function syncScreen(screenState = {}) {
    if (!units.customBottom || typeof wx?.createCustomAd !== 'function') return;
    const visible = !interstitialShowing && !rewardedPending && shouldShowCustomAd(screenState);
    if (!visible) {
      hideCustomAd();
      return;
    }
    const ad = ensureCustomAd();
    if (!ad || customFailed || customVisible) return;
    try {
      const result = ad.show?.();
      customVisible = true;
      if (result && typeof result.then === 'function') {
        result.catch(error => {
          console.warn('原生模板广告展示失败', error);
          customVisible = false;
        });
      }
    } catch (error) {
      console.warn('原生模板广告展示失败', error);
      customVisible = false;
    }
  }

  function resize(nextLayout = {}) {
    layout = { ...layout, ...nextLayout };
    if (!customAd || !customAd.style) return;
    const next = customAdStyle(layout);
    customAd.style.left = next.left;
    customAd.style.top = next.top;
    customAd.style.width = next.width;
  }

  function destroy() {
    hideCustomAd();
    try { customAd?.destroy?.(); } catch (_) {}
    try { interstitialAd?.destroy?.(); } catch (_) {}
    customAd = null;
    interstitialAd = null;
  }

  return {
    showRewarded,
    onRunStart,
    onLevelWin,
    maybeShowInterstitial,
    syncScreen,
    resize,
    destroy,
    getState: () => ({
      rewardedPending,
      rewardedUsedThisRun,
      winsSinceInterstitial,
      lastAdAt,
      customVisible,
      interstitialShowing
    })
  };
}

module.exports = { createAdManager, customAdStyle, shouldShowCustomAd };
