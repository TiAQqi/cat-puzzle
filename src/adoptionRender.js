const { CATS, pendingCat } = require('./adoption');
const { drawCatAnim } = require('./catAnim');
const { drawOrangeCelebration } = require('./orangeCelebration');
const { LANDINGS } = require('./landingCatalog');

function drawAdoptedCat(ctx, assets, index, x, y, w, h, age = 0, celebrating = false) {
  if (index < 0) return drawCatAnim(ctx, assets, celebrating ? 'happy' : 'idle', age, x, y, w, h, celebrating ? 'catHappy' : 'catIdle');
  if(celebrating&&assets[`landing${index}`]){
    drawOrangeCelebration(ctx,assets[`landing${index}`],x,y,w,h,age,LANDINGS[index]);return true;
  }
  const idle = assets.adoptionIdle, happy = assets.adoptionHappy;
  if (!idle && !happy) return false;
  const t = Math.max(0, age);
  const lift = celebrating && t > 180 && t < 950 ? Math.sin((t - 180) / 770 * Math.PI) * 27 : 0;
  const squash = celebrating && t < 180 ? Math.sin(t / 180 * Math.PI) * .055 : 0;
  const breath = celebrating ? 0 : Math.sin(t / 650) * .008;
  const cheer = celebrating ? Math.min(1, Math.max(0, (t - 140) / 150), Math.max(0, (1500 - t) / 200)) : 0;
  ctx.save(); ctx.translate(x + w / 2, y + h - lift);
  ctx.scale(1 + squash, 1 - squash + breath);
  const draw = (sheet, opacity) => {
    if (!sheet || opacity <= 0) return;
    ctx.save(); ctx.globalAlpha *= opacity;
    const tw = (sheet.width || 1536) / 4, th = (sheet.height || 1024) / 2;
    ctx.drawImage(sheet, index % 4 * tw, Math.floor(index / 4) * th, tw, th, -w / 2, -h, w, h);
    ctx.restore();
  };
  draw(idle || happy, happy && idle ? 1 - cheer : 1);
  if (idle && happy) draw(happy, cheer);
  ctx.restore(); return true;
}

function rewardEffects(ctx, age) {
  const t = Math.max(0, age), entrance = Math.min(1, t / 350);
  const glow = ctx.createRadialGradient(195, 330, 30, 195, 330, 190);
  glow.addColorStop(0, 'rgba(255,222,145,.65)'); glow.addColorStop(1, 'rgba(255,232,182,0)');
  ctx.fillStyle = glow; ctx.fillRect(5, 140, 380, 390);
  ctx.save(); ctx.globalAlpha = entrance;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(232,178,84,${.25 - i * .06})`; ctx.lineWidth = 2 - i * .3;
    ctx.beginPath(); ctx.ellipse(195, 510, 70 + i * 28 + Math.min(t, 1800) / 100, 10 + i * 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 22; i++) {
    const phase = i * 2.399, radius = 88 + (i % 4) * 18 + Math.min(t, 1800) * .014;
    const x = 195 + Math.cos(phase) * radius, y = 330 + Math.sin(phase) * radius * 1.18;
    const fade = t < 1800 ? 1 : Math.max(0, 1 - (t - 1800) / 600);
    ctx.save(); ctx.translate(x, y); ctx.rotate(phase + Math.min(t, 1800) * .0006);
    ctx.globalAlpha *= fade * (.55 + .35 * Math.sin(t / 230 + i) ** 2);
    ctx.fillStyle = ['#efba62', '#f5aa9b', '#abd9bf'][i % 3];
    if (i % 3) ctx.fillRect(-3, -6, 6, 12);
    else {
      ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(2, -2, 8, 0); ctx.quadraticCurveTo(2, 2, 0, 9);
      ctx.quadraticCurveTo(-2, 2, -8, 0); ctx.quadraticCurveTo(-2, -2, 0, -9); ctx.fill();
    }
    ctx.restore();
  }
  // Small paw glints stay outside the face and fade with the celebration.
  for (const [x,y,rotation] of [[65,300,-.3],[325,270,.3],[299,440,-.2]]) {
    ctx.save(); ctx.translate(x,y); ctx.rotate(rotation);
    ctx.globalAlpha *= Math.max(0,1-t/2400)*.7; ctx.fillStyle='#efbf7a';
    ctx.beginPath(); ctx.ellipse(0,4,7,6,0,0,Math.PI*2); ctx.fill();
    for (const [px,py] of [[-8,-4],[-3,-9],[3,-9],[8,-4]]) {
      ctx.beginPath();ctx.ellipse(px,py,2.8,3.6,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function renderAdoption(ctx, state, assets, ui) {
  const { label, round, button, heroCat } = ui;
  const adoption = state.adoption || { selected: -1, claimed: [], completed: 0 };
  const age = Date.now() - (state.homeStartedAt || 0), selected = CATS[adoption.selected];
  const draw = (index, x, y, w, h, clock = age, celebrate = false) => {
    if (!drawAdoptedCat(ctx, assets, index, x, y, w, h, clock, celebrate)) {
      if (index === -1) heroCat(ctx, x + w / 2, y + h * .5, w / 200);
      else { round(ctx, x + w * .15, y + h * .25, w * .7, h * .5, 20, CATS[index].color); label(ctx, CATS[index].name, x + w / 2, y + h * .55, 17, '#6c4c43', 'center'); }
    }
  };
  if (state.screen === 'collection') {
    label(ctx, '‹', 28, 70, 36); label(ctx, '猫咪图鉴', 195, 70, 28, '#6c4c43', 'center', 'bold');
    label(ctx, '每完成 20 关，迎接一位新伙伴', 195, 107, 15, '#8b6e60', 'center');
    CATS.forEach((cat, index) => {
      const x = 24 + index % 2 * 176, y = 132 + Math.floor(index / 2) * 145;
      const claimed = adoption.claimed.includes(index), ready = adoption.completed >= cat.level;
      const isTrial = Boolean(state.catTrial?.id === index && state.catTrial.remaining > 0 && !claimed);
      round(ctx, x, y, 166, 132, 19, claimed || ready || isTrial ? cat.color : '#ece7df');
      ctx.save(); ctx.globalAlpha = ready || isTrial ? 1 : .3; draw(index, x + 3, y + 6, 83, 111, 0); ctx.restore();
      label(ctx, cat.name, x + 124, y + 34, 20, '#6c4c43', 'center', 'bold');
      label(ctx, `${cat.level}关`, x + 124, y + 58, 13, '#80685e', 'center');
      round(ctx, x + 86, y + 77, 72, 33, 13, ready && !claimed ? '#ffa68f' : '#fffaf3');
      label(ctx, claimed ? adoption.selected === index ? '陪伴中' : '换上它' : ready ? '领取' : (isTrial ? `试用${state.catTrial.remaining}局` : '未解锁'), x + 122, y + 99, 14, ready && !claimed ? '#fff' : '#80513f', 'center', 'bold');
    });
    button(ctx, 45, 735, 300, 49, '让小墨陪伴','#fffdf8');
    label(ctx, state.collectionMessage || '轻点已领养的猫咪，切换首页伙伴', 195, 816, 14, '#8b6e60', 'center');
    return true;
  }
  if (state.screen === 'adoptionReward') {
    const cat = CATS[state.rewardCat];
    const elapsed = state.rewardLoading ? 0 : Date.now() - state.rewardStartedAt;
    label(ctx, '新伙伴到家啦', 195, 100, 31, '#80513f', 'center', 'bold');
    label(ctx, `第 ${cat.level} 关 · 章节奖励`, 195, 136, 17, '#9a7359', 'center');
    rewardEffects(ctx, elapsed);
    draw(state.rewardCat, 82, 200, 226, 302, elapsed, !state.rewardLoading);
    label(ctx, cat.name, 195, 553, 30, '#80513f', 'center', 'bold');
    label(ctx, '以后一起闯关吧', 195, 587, 18, '#9a7359', 'center');
    button(ctx, 48, 625, 294, 62, '带它回首页','#ffa68f','#fff');
    button(ctx, 48, 710, 294, 53, '分享新伙伴','#fffdf8');
    label(ctx,state.rewardLoading?'伙伴正在准备登场…':state.rewardLoadFailed?'动作加载未完成 · 点此重试':'重播动作',195,805,14,'#8b6e60','center');
    return true;
  }
  return false;
}
module.exports = { renderAdoption, drawAdoptedCat, rewardEffects };
