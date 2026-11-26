const AD_UNITS = {
  hint: 'adunit-d6bdee27716662a0',
  revive: 'adunit-162899a1bc5c8faa',
  dailyMakeup: 'adunit-03d7f7ade0189981',
  dailyRetry: 'adunit-e8b65ab530da7b20',
  catTrial: 'adunit-7cf859ee83683d10',
  interstitial: 'adunit-d4f7f6c2a5bff931',
  customBottom: 'adunit-5f8ec4d4d5302375'
};

const AD_POLICY = {
  interstitialMinLevel: 5,
  interstitialWinInterval: 3,
  interstitialCooldownMs: 150000,
  highDiffReviveStartLevel: 40,
  highDiffMaxRevives: 2,
  normalMaxRevives: 1,
  trialGames: 3
};

function resolveRewardedUnit(slot, units = AD_UNITS) {
  return units[slot] || units.hint || '';
}

module.exports = { AD_UNITS, AD_POLICY, resolveRewardedUnit };
