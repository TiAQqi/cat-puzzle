const { CATS } = require('./adoption');
const MESSAGES = ['摸摸收到啦，喵。', '慢慢想，我陪着你。', '伸个懒腰，再出发！', '今天也一起找猫吧。'];
function petCompanion(state, now) {
  const index = state.adoption?.selected ?? -1;
  const previous = state.homePet;
  if (previous?.index === index && now - previous.at < 900) return false;
  const count = previous?.index === index ? previous.count + 1 : 0;
  state.homePet = { index, count, at: now, text: MESSAGES[count % MESSAGES.length] };
  return true;
}
function companionPose(state, now) {
  const pet = state.homePet, index = state.adoption?.selected ?? -1;
  const age = pet && pet.index === index ? now - pet.at : -1;
  const active = age >= 0 && age < 1400;
  const wave = active ? Math.sin(Math.PI * age / 1400) ** 2 : 0;
  return { active, age, scaleX: 1 - wave * .035, scaleY: 1 + wave * .045,
    rotation: wave * (pet?.count % 2 ? -.045 : .045),
    text: age >= 0 && age < 2800 && pet.count % 2 === 0 ? pet.text : '' };
}
function companionName(state) { return CATS[state.adoption?.selected]?.name || '小墨'; }
module.exports = { petCompanion, companionPose, companionName };
