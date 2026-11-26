const puzzles = require('./src/puzzles.js');
const { completed } = require('./src/logic');
const { completedLines } = require('./src/lineClear');
const { explainHint } = require('./src/deduction');
const { render } = require('./src/render');
const { loadOpeningAssets } = require('./src/opening');
const platform = require('./src/platform');
const { createMusic } = require('./src/music');
const { restoreAudio, settingsAction } = require('./src/audioSettings');
const { migrateSave } = require('./src/saveMigration');
const { CATS, restoreAdoption, restoreTrial, pendingCat, claimCat, selectCat } = require('./src/adoption');
const { sharePayload, setupSharing, shareGame, shareImage } = require('./src/sharing');
const { createLandingLoader } = require('./src/landingLoader');
const { homeAction } = require('./src/home');
const { petCompanion } = require('./src/catCompanion');
const { REWARDS, dailyRecords, shiftMonth, calendarPlayMode, calendarAction } = require('./src/dailyCalendar');
const { AD_POLICY } = require('./src/adConfig');
const { createAdManager } = require('./src/adManager');

const canvas = wx.createCanvas();
const context = canvas.getContext('2d');
const assets = {};
loadOpeningAssets(wx,assets);
assets.materialRequired=typeof wx.loadSubpackage==='function';
let themeLoading=false;
function loadUiTheme(){
  if(!assets.materialRequired||themeLoading)return;
  themeLoading=true;assets.uiError=false;assets.uiProgress=0;assets.uiStage='正在打包小屋的温暖';
  let expired=false;
  const timer=setTimeout(()=>{expired=true;themeLoading=false;assets.uiError=true;},30000);
  const finish=ok=>{clearTimeout(timer);if(!expired){themeLoading=false;assets.uiError=!ok;if(ok){assets.uiProgress=1;assets.uiStage='小屋准备好了';}}};
  try{const task=wx.loadSubpackage({name:'ui-art',success:()=>{
    if(expired)return;
    clearTimeout(timer);
    try{require('./ui-art/skin').load(assets,finish,(progress,stage)=>{if(!expired){assets.uiProgress=progress;assets.uiStage=stage;}});}catch(error){console.warn('界面素材初始化失败',error);finish(false);}
  },fail:error=>{console.warn('界面素材分包暂不可用',error);finish(false);}});
    if(task&&task.onProgressUpdate)task.onProgressUpdate(({progress})=>{if(!expired&&themeLoading)assets.uiProgress=Math.max(assets.uiProgress,.3*progress/100);});
  }catch(error){console.warn('界面素材分包暂不可用',error);finish(false);}
}
loadUiTheme();
const loadLanding = createLandingLoader(assets);
for (const [name, file] of [['adoptionIdle','adoption-idle.png'],['adoptionHappy','adoption-happy.png'],['catIdle','cat-idle.png'],['catHappy','cat-happy.png'],['catFace','cat-face.png'],['catFaceHappy','cat-face-happy.png'],['catIdleSheet','cat-idle-sheet.png'],['catHappySheet','cat-happy-sheet.png'],['catFaceSheet','cat-face-sheet.png']]) {
  try {
    const asset = wx.createImage();
    asset.onload = () => { assets[name] = asset; };
    asset.onerror = error => console.warn('插画加载失败', file, error);
    asset.src = `assets/${file}`;
  } catch (error) { console.warn('插画加载失败', file, error); }
}
const info = wx.getSystemInfoSync();
const width = info.windowWidth, height = info.windowHeight;
const safeTop = Math.min(height / 4, Math.max(0, info.safeArea?.top ?? info.statusBarHeight ?? 0));
const safeBottom = Math.min(height / 4, Math.max(0, height - (info.safeArea?.bottom ?? height)));
const homeHeight = (height-safeTop-safeBottom)/(width/390);
const dpr = info.pixelRatio || 1;
canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
context.scale(dpr, dpr);
const adManager = createAdManager(wx, { layout: { width, height, safeBottom } });
if (wx.onWindowResize) {
  wx.onWindowResize(res => adManager.resize({ width: res?.windowWidth || width, height: res?.windowHeight || height, safeBottom }));
}
const save = platform.readSave();
if(migrateSave(save))platform.writeSave(save);
const state = {
  screen: 'opening', unlocked: Math.min(puzzles.length - 1, save.unlocked || 0),
  levelPage: 0, totalLevels: puzzles.length,
  adoption: restoreAdoption(save), catTrial: restoreTrial(save), trialCandidate: -1, collectionMessage: '',
  rewardPending: -1, rewardCat: -1, rewardStartedAt: 0,
  dailyRecords: dailyRecords(save.dailyTimeV4,dateKey()), dailyDecoration: null,
  haptics: save.haptics !== false, sound: save.sound !== false, settingsOpen: false,
  ...restoreAudio(save),
  daily: false, level: 0, board: puzzles[0], cats: new Set(), marks: new Set(),
  markAnimations: new Map(), eraseAnimations: new Map(),
  placeAnimations: new Map(), hintPreview: null,
  hintsEnabled: true, adPending: false, hintAdPending: false,
  maxRevives: 1, reviveCount: 0, reviveUsed: false, reviveAdPending: false,
  dailyAdPending: false,
  clearedRows: new Set(), clearedCols: new Set(), clearFx: null, pendingFinish: false,
  history: [], elapsed: 0, startedAt: 0, errors: 0, error: -1,
  tutorialStep: -1, tutorialMark: -1, tutorialPlace: -1,
  toast: '', rankTime: 0, bestTime: 0, rankReady: false, rankStatus: 'idle', fx: null,
  homeStartedAt: Date.now(), openingStartedAt: Date.now()
};
setupSharing(() => sharePayload(state, shareImage(state, assets)));
if(Number.isInteger(save.dailyDecoration)&&REWARDS[save.dailyDecoration]?.days<=Object.keys(state.dailyRecords).length)state.dailyDecoration=save.dailyDecoration;
const music = createMusic(wx, save.musicTrack, index => { state.musicTrack = index; });
state.musicTrack = music.getTrack();
music.setVolume(state.musicVolume);
music.setMode(state.musicMode);
platform.setSoundVolume(state.soundVolume);
music.setEnabled(state.musicEnabled);
music.start();
function adjustSettings(x,y) {
  const action = assets.art?.['settings-shell']?assets.skin.settingsAction(x,y):settingsAction(x,y);
  if (typeof action === 'number') { music.select(action); save.musicTrack = music.getTrack(); }
  else if(action==='haptics')state.haptics=!state.haptics;
  else if(action==='music'){state.musicEnabled=!state.musicEnabled;music.setEnabled(state.musicEnabled);}
  else if(action==='sound'){state.sound=!state.sound;platform.sound(state.sound,'mark');}
  else if(action==='mode'){state.musicSingle=!state.musicSingle;state.musicMode=state.musicSingle?'single':'list';music.setMode(state.musicMode);}
  else if(typeof action==='string'&&action.startsWith('mode:')){state.musicMode=action.slice(5);state.musicSingle=state.musicMode==='single';music.setMode(state.musicMode);}
  else if(action==='musicDown'||action==='musicUp'){
    state.musicVolume=Math.max(0,Math.min(1,Math.round((state.musicVolume+(action==='musicUp'?.1:-.1))*100)/100));
    music.setVolume(state.musicVolume);
  }else if(action==='soundDown'||action==='soundUp'){
    state.soundVolume=Math.max(0,Math.min(1,Math.round((state.soundVolume+(action==='soundUp'?.1:-.1))*100)/100));
    platform.setSoundVolume(state.soundVolume);platform.sound(state.sound,'mark');
  }
  persist();
}
function share() {
  if (!shareGame(sharePayload(state, shareImage(state, assets)))) {
    try { if (wx.showToast) wx.showToast({ title: '请在微信中使用分享', icon: 'none' }); } catch (_) {}
  }
}
function receiveCat(index) {
  if (!claimCat(state.adoption, index)) return;
  state.rewardCat = index; state.rewardPending = pendingCat(state.adoption);
  state.rewardStartedAt = Date.now(); state.screen = 'adoptionReward';
  persist();playReward(index);
}
function playReward(index){
  state.rewardLoading=true;state.rewardLoadFailed=false;
  loadLanding(index,ok=>{
    if(state.screen!=='adoptionReward'||state.rewardCat!==index)return;
    state.rewardLoading=false;state.rewardLoadFailed=!ok;state.rewardStartedAt=Date.now();
    platform.sound(state.sound,'win');platform.vibrate(state.haptics,'medium');
  });
}
function openCollection(){
  state.screen='collection';
  state.collectionMessage='';state.trialCandidate=-1;
  const index=pendingCat(state.adoption);
  if(index>=0)loadLanding(index);
}
let lastTap = { index: -1, at: 0 }, pendingTap = null;
function dateKey() { return new Date(Date.now() + 8*3600000).toISOString().slice(0,10); }
function dailyIndex(key = dateKey()) { return Math.floor(Date.parse(`${key}T00:00:00Z`) / 86400000) % puzzles.length; }
function recordedDailyTime(key) { return save.dailyTimeV4?.[key] || 0; }
function openDailyCalendar() {
  state.dailyRecords=dailyRecords(save.dailyTimeV4,dateKey());
  state.calendarToday=dateKey();state.calendarDate=state.calendarToday;
  state.calendarMonth=state.calendarToday.slice(0,7);
  state.toast='';
  const earliest=Object.keys(state.dailyRecords).sort()[0]?.slice(0,7);
  state.calendarMin=earliest&&earliest<state.calendarMonth?earliest:shiftMonth(state.calendarMonth,-11);
  state.screen='dailyCalendar';
}
function persist() {
  save.unlocked = state.unlocked; save.haptics = state.haptics; save.sound = state.sound;
  for(const key of ['musicEnabled','musicVolume','soundVolume','musicSingle','musicMode'])save[key]=state[key];
  save.adoption = state.adoption;
  save.catTrial = state.catTrial;
  save.dailyDecoration=state.dailyDecoration;
  if (state.screen === 'play') {
    const progress = { level: state.level, cats: [...state.cats], marks: [...state.marks],
      elapsed: state.pendingFinish ? state.elapsed : Date.now() - state.startedAt, errors: state.errors,
      reviveUsed: state.reviveUsed, reviveCount: state.reviveCount, forceDaily: state.forceDaily === true };
    if (state.daily) save.dailyProgress = { ...progress, date: state.dailyDate };
    else save.progress = progress;
  }
  platform.writeSave(save);
}
function start(level, daily = false, options = {}) {
  const targetDate = options.dailyDate || dateKey();
  const forceDaily = options.forceDaily === true;
  state.dailyDate=daily?targetDate:null;
  state.forceDaily=daily?forceDaily:false;
  if (daily && !forceDaily && recordedDailyTime(targetDate)) {
    state.daily = true; state.elapsed = recordedDailyTime(targetDate);
    state.rankTime = state.elapsed; state.bestTime=state.elapsed; state.errors = 0;
    state.rewardPending = -1;
    state.screen = 'result'; return;
  }
  state.daily = daily; state.level = level; state.board = puzzles[level]; state.screen = 'play';
  state.bestTime=daily?0:save.levelTimesV2?.[level]||0;
  const progress = daily
    ? save.dailyProgress?.date === targetDate ? save.dailyProgress : null
    : save.progress?.level === level ? save.progress : null;
  state.cats = new Set([...(state.board.givens || []), ...(progress?.cats || [])]);
  state.marks = new Set(progress?.marks || []); state.history = [];
  state.markAnimations = new Map();state.eraseAnimations = new Map();
  state.placeAnimations=new Map();state.hintPreview=null;
  state.boardStartedAt=Date.now();
  const cleared=completedLines(state.board,state.cats,state.marks);
  state.clearedRows=new Set(cleared.rows);state.clearedCols=new Set(cleared.cols);state.clearFx=null;
  state.pendingFinish=false;
  state.elapsed = progress?.elapsed || 0; state.startedAt = Date.now() - state.elapsed;
  state.errors = progress?.errors || 0;
  const maxRevives = !daily && level >= AD_POLICY.highDiffReviveStartLevel ? AD_POLICY.highDiffMaxRevives : AD_POLICY.normalMaxRevives;
  state.maxRevives = maxRevives;
  state.reviveCount = Number.isInteger(progress?.reviveCount) ? progress.reviveCount : (progress?.reviveUsed ? maxRevives : 0);
  state.reviveUsed = state.reviveCount >= maxRevives;
  state.error = -1; state.toast = ''; state.settingsOpen = false;
  state.fx = null;
  state.tutorialStep = !daily && level === 0 && !save.tutorialDone && !progress ? 0 : -1;
  state.tutorialPlace = state.board.solution.map((col,row)=>row*state.board.size+col).find(index=>!state.board.givens.includes(index));
  state.tutorialMark = state.board.regions.findIndex((_,index)=>!state.board.givens.includes(index)&&index!==state.tutorialPlace&&index%state.board.size!==state.board.solution[Math.floor(index/state.board.size)]);
  adManager.onRunStart();
  platform.vibrate(state.haptics);
  if(completed(state.board,state.cats))completeIfSolved();
  else if(state.errors>=3)lose();
}
function snapshot() { state.hintPreview=null;state.history.push({ cats: [...state.cats], marks: [...state.marks] }); if(state.history.length>50) state.history.shift(); }
function checkLineClear(){
  const lines=completedLines(state.board,state.cats,state.marks);
  const rows=lines.rows.filter(row=>!state.clearedRows.has(row));
  const cols=lines.cols.filter(col=>!state.clearedCols.has(col));
  if(!rows.length&&!cols.length)return false;
  rows.forEach(row=>state.clearedRows.add(row));cols.forEach(col=>state.clearedCols.add(col));
  const previous=state.clearFx&&Date.now()-state.clearFx.at<650?state.clearFx:null;
  state.clearFx={rows:[...new Set([...(previous?.rows||[]),...rows])],cols:[...new Set([...(previous?.cols||[]),...cols])],at:Date.now()};
  platform.sound(state.sound,'clear');platform.vibrate(state.haptics,'medium');
  return true;
}
function completeIfSolved(){
  if(!completed(state.board,state.cats))return;
  state.elapsed=Date.now()-state.startedAt;
  state.pendingFinish=true;state.finishedAt=Date.now();
}
function finish() {
  if(!state.pendingFinish)state.elapsed=Date.now()-state.startedAt;
  state.pendingFinish=false;
  state.rankTime=state.elapsed;
  state.screen = 'result'; platform.vibrate(state.haptics, 'medium');
  platform.sound(state.sound, 'win'); state.fx = { type:'win', at:Date.now() };
  if (state.daily) {
    const key = state.dailyDate || dateKey();
    save.dailyTimeV4 ||= {};
    const previous = save.dailyTimeV4[key];
    if (!previous || state.elapsed < previous) {
      save.dailyTimeV4[key] = state.elapsed;
      if (key === dateKey()) platform.publishTime(key, state.elapsed);
    }
    state.dailyRecords=dailyRecords(save.dailyTimeV4,dateKey());
    save.dailyProgress = null;
  } else {
    save.levelTimesV2 ||= {};
    if(!save.levelTimesV2[state.level]||state.elapsed<save.levelTimesV2[state.level])save.levelTimesV2[state.level]=state.elapsed;
    state.bestTime=save.levelTimesV2[state.level];
    state.unlocked = Math.max(state.unlocked, Math.min(puzzles.length - 1, state.level + 1));
    state.adoption.completed = Math.max(state.adoption.completed, state.level + 1);
    save.progress = null;
  }
  if (state.catTrial && state.catTrial.remaining > 0) {
    state.catTrial = state.catTrial.remaining > 1 ? { id: state.catTrial.id, remaining: state.catTrial.remaining - 1 } : null;
  }
  adManager.onLevelWin({ daily: state.daily });
  state.rewardPending = state.daily ? -1 : pendingCat(state.adoption);
  persist();
}
function place(index) {
  if(state.pendingFinish)return;
  if(state.errors>=3)return;
  if (state.board.givens.includes(index)) return;
  state.hintPreview=null;
  if (state.cats.has(index)) {
    snapshot();state.cats.delete(index);state.placeAnimations.delete(index);
    platform.sound(state.sound,'mark');persist();return;
  }
  const row=Math.floor(index/state.board.size);
  const correct=state.board.solution[row]===index%state.board.size;
  if (!correct) {
    state.errors++;state.error=index;
    state.fx={type:'wrong',index,at:Date.now()};
    state.toast='哎呀，小鱼干少了一条！';
    platform.vibrate(state.haptics,'medium');platform.sound(state.sound,'wrong');
    persist();
    if(state.errors>=3){setTimeout(()=>{if(state.screen==='play')lose();},700);}
    else setTimeout(()=>{state.error=-1;state.toast='';},900);
    return;
  }
  snapshot();
  state.cats.add(index); state.marks.delete(index); state.markAnimations.delete(index);
  state.placeAnimations.set(index,Date.now());
  platform.vibrate(state.haptics);
  state.fx = { type:'place', index, at:Date.now() };
  // A completed line gets the stronger CLEAR cue instead of stacking two melodies.
  if(!checkLineClear())platform.sound(state.sound, 'place');
  persist();
  completeIfSolved();
}
function mark(index) {
  if(state.pendingFinish)return;
  if(state.errors>=3)return;
  if (state.board.givens.includes(index) || state.cats.has(index)) return;
  snapshot(); if (state.marks.has(index)){state.marks.delete(index);state.markAnimations.delete(index);state.eraseAnimations.set(index,Date.now());}
  else{state.marks.add(index);state.markAnimations.set(index,Date.now());state.eraseAnimations.delete(index);}
  platform.sound(state.sound, 'mark');
  state.fx={type:'mark',index,at:Date.now()};
  checkLineClear();
  persist();
}
function hint() {
  if(!state.hintsEnabled||state.hintAdPending||state.adPending)return;
  if(state.pendingFinish||state.errors>=3)return;
  clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;
  if(!state.hintPreview){
    state.hintAdPending=true;state.adPending=true;state.toast='广告加载中，请稍候';
    adManager.showRewarded('hint',result=>{
      state.hintAdPending=false;state.adPending=false;
      if(result==='completed'){
        const step=explainHint(state.board,state.cats,state.marks);
        const missing=state.board.solution.map((col,row)=>row*state.board.size+col).find(index=>!state.cats.has(index));
        state.hintPreview=step||(missing===undefined?null:{type:'place',cells:[missing],evidence:[],title:'找到一只猫的位置',lines:['高亮格是本关答案中的猫咪位置。','点击“放在这里”确认。']});
        state.toast='';platform.vibrate(state.haptics);
      }else state.toast=result==='cancelled'?'完整看完广告才能获得提示':'广告暂时无法播放，请稍后重试';
    });
    return;
  }
  const step=state.hintPreview;
  if(step.type==='place'){place(step.cells[0]);return;}
  snapshot();
  step.cells.forEach((index,order)=>{
    if(state.marks.has(index))return;
    state.marks.add(index);state.eraseAnimations.delete(index);
    state.markAnimations.set(index,Date.now()+Math.min(order*12,60));
  });
  platform.vibrate(state.haptics);platform.sound(state.sound,'mark');
  checkLineClear();persist();
}
function undo() { if(state.pendingFinish)return;clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;state.hintPreview=null;const previous=state.history.pop(); if(!previous)return; state.cats=new Set(previous.cats);state.marks=new Set(previous.marks);state.placeAnimations.clear();state.markAnimations.clear();state.eraseAnimations.clear();persist(); }
function lose() {
  state.elapsed=Date.now()-state.startedAt;state.screen='fail';state.fx={type:'fail',at:Date.now()};
  clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;state.hintPreview=null;state.toast='';
  if(state.daily)save.dailyProgress=null;else save.progress=null;platform.writeSave(save);platform.sound(state.sound,'lose');platform.vibrate(state.haptics,'heavy');
}
function revive() {
  if(state.screen!=='fail'||state.reviveUsed||state.reviveAdPending||state.adPending)return;
  state.reviveAdPending=true;state.adPending=true;state.toast='广告加载中，请稍候';
  adManager.showRewarded('revive',result=>{
    state.reviveAdPending=false;state.adPending=false;
    if(result!=='completed'){
      state.toast=result==='cancelled'?'完整看完广告才能继续挑战':'广告暂时无法播放，请稍后重试';
      return;
    }
    state.reviveCount=(state.reviveCount||0)+1;
    state.reviveUsed=state.reviveCount>=(state.maxRevives||1);
    state.errors=2;state.error=-1;state.fx=null;state.toast='已恢复 1 条小鱼干';
    state.screen='play';state.startedAt=Date.now()-state.elapsed;
    platform.vibrate(state.haptics);persist();
  });
}
function dailyMakeup(dateStr) {
  if(!dateStr||state.dailyAdPending||state.adPending)return;
  state.dailyAdPending=true;state.adPending=true;state.toast='广告加载中，请稍候';
  adManager.showRewarded('dailyMakeup',result=>{
    state.dailyAdPending=false;state.adPending=false;
    if(result!=='completed'){
      state.toast=result==='cancelled'?'完整看完广告才能补打这一天':'广告暂时无法播放，请稍后重试';
      return;
    }
    state.toast='';start(dailyIndex(dateStr),true,{dailyDate:dateStr});
  });
}
function dailyRetry() {
  if(state.dailyAdPending||state.adPending)return;
  const today=dateKey();
  state.dailyAdPending=true;state.adPending=true;state.toast='广告加载中，请稍候';
  adManager.showRewarded('dailyRetry',result=>{
    state.dailyAdPending=false;state.adPending=false;
    if(result!=='completed'){
      state.toast=result==='cancelled'?'完整看完广告才能重刷今日用时':'广告暂时无法播放，请稍后重试';
      return;
    }
    state.toast='';save.dailyProgress=null;
    start(dailyIndex(today),true,{dailyDate:today,forceDaily:true});
  });
}
function tryCat(index) {
  if(!CATS[index]||state.adPending)return;
  state.adPending=true;state.collectionMessage='广告加载中，请稍候';
  adManager.showRewarded('catTrial',result=>{
    state.adPending=false;
    if(result!=='completed'){
      state.collectionMessage=result==='cancelled'?'完整看完广告才能试用新伙伴':'广告暂时无法播放，请稍后重试';
      return;
    }
    state.catTrial={id:index,remaining:AD_POLICY.trialGames};
    state.collectionMessage=`已开启 ${CATS[index].name} 试用（${AD_POLICY.trialGames} 局）`;
    platform.vibrate(state.haptics);persist();
  });
}
function showRank() {
  state.screen='rank';
  state.rankReady=platform.showFriendRank(dateKey(),recordedDailyTime(dateKey()),(status,message)=>{state.rankStatus=status;state.rankMessage=message;});
  if(!state.rankReady){state.rankStatus='unsupported';state.rankMessage='好友榜暂不可用，请在微信中重试';}
}
function tap(x,y) {
  if(assets.materialRequired&&!assets.skin){if(assets.uiError)loadUiTheme();return;}
  if(state.adPending||state.hintAdPending||state.reviveAdPending||state.dailyAdPending)return;
  if(state.screen==='opening') {
    state.screen='home';state.homeStartedAt=Date.now();return;
  } else if(state.screen==='home') {
    const action=homeAction(x,y,homeHeight,state.homeMenuOpen);
    state.homeMenuOpen=action==='more';
    if(action==='settings')state.screen='settings';
    else if(action==='hero'){if(petCompanion(state,Date.now()))platform.vibrate(state.haptics);}
    else if(action==='share')share();
    else if(action==='collection'||action==='goal')openCollection();
    else if(action==='primary')start(Math.min(state.unlocked,save.progress?.level??state.unlocked));
    else if(action==='daily')openDailyCalendar();
    else if(action==='levels'){state.levelPage=Math.floor(state.unlocked/20);state.screen='levels';}
    else if(action==='rank')showRank();
  } else if(state.screen==='dailyCalendar') {
    const action=calendarAction(x,y,state);
    if(action==='back'){state.screen='home';state.homeStartedAt=Date.now();}
    else if(action==='makeup')dailyMakeup(state.calendarDate);
    else if(action==='retryToday')dailyRetry();
    else if(action==='play')start(dailyIndex(),true);
    else if(action==='previous'||action==='next'){
      const month=shiftMonth(state.calendarMonth,action==='previous'?-1:1);
      if(month>=state.calendarMin&&month<=state.calendarToday.slice(0,7)){
        state.calendarMonth=month;state.calendarDate=month===state.calendarToday.slice(0,7)?state.calendarToday:`${month}-01`;
        state.toast='';
      }
    }else if(typeof action==='object'&&action&&Object.keys(state.dailyRecords).length>=REWARDS[action.reward].days){
      state.dailyDecoration=state.dailyDecoration===action.reward?null:action.reward;persist();
    }else if(typeof action==='string'&&/^\d{4}-/.test(action)){state.calendarDate=action;state.toast='';}
  } else if(state.screen==='collection') {
    if(assets.art?.['collection-shell']){assets.skin.collectionTap(x,y,state,{persist,receiveCat,tryCat});return;}
    if(y<90&&x<75){state.screen='home';state.homeStartedAt=Date.now();return;}
    if(y>735&&y<784&&x>45&&x<345){state.catTrial=null;state.trialCandidate=-1;selectCat(state.adoption,-1);persist();state.screen='home';state.homeStartedAt=Date.now();return;}
    const col=Math.floor((x-24)/176),row=Math.floor((y-132)/145),index=row*2+col;
    if(col<0||col>1||row<0||row>3||x>24+col*176+166||y>132+row*145+132)return;
    if(state.adoption.claimed.includes(index)){
      state.catTrial=null;state.trialCandidate=-1;
      selectCat(state.adoption,index);persist();state.screen='home';state.homeStartedAt=Date.now();
    }else if(state.adoption.completed>=CATS[index].level){
      state.catTrial=null;state.trialCandidate=-1;receiveCat(index);
    }else{
      if(state.trialCandidate===index){state.trialCandidate=-1;tryCat(index);}
      else{state.trialCandidate=index;state.collectionMessage=`完成第 ${CATS[index].level} 关解锁 · 再点可看广告试用 3 局`;}
    }
  } else if(state.screen==='adoptionReward') {
    if(y>625&&y<687&&x>48&&x<342){state.screen='home';state.homeStartedAt=Date.now();}
    else if(y>710&&y<763&&x>48&&x<342)share();
    else if(y>778&&y<827&&x>48&&x<342&&!state.rewardLoading)playReward(state.rewardCat);
  } else if(state.screen==='settings') {
    if(assets.art?.['settings-shell']?x<80&&y<165:y<100){state.screen='home';return;}
    adjustSettings(x,y);
  } else if(state.screen==='levels') {
    if(y<90){state.screen='home';return;}
    if(y>625&&y<690){
      if(x<195)state.levelPage=Math.max(0,state.levelPage-1);
      else state.levelPage=Math.min(Math.ceil(puzzles.length/20)-1,state.levelPage+1);
      return;
    }
    const col=Math.floor((x-33)/67),row=Math.floor((y-153)/83),index=state.levelPage*20+row*5+col;
    if(col>=0&&col<5&&row>=0&&row<4&&x>=33+col*67&&x<89+col*67&&y>=153+row*83&&y<211+row*83&&index<puzzles.length&&index<=state.unlocked)start(index);
  } else if(state.screen==='play') {
    if(state.pendingFinish){finish();return;}
    if(state.tutorialStep===0){
      if(y>625&&y<710){state.tutorialStep=1;platform.vibrate(state.haptics);}
      return;
    }
    if(state.tutorialStep>0&&assets.art?.['tutorial-step-0']&&x>85&&x<305&&y>=650&&y<715){
      if(state.tutorialStep===1){if(!state.marks.has(state.tutorialMark))mark(state.tutorialMark);state.tutorialStep=2;}
      else{if(!state.cats.has(state.tutorialPlace))place(state.tutorialPlace);state.tutorialStep=-1;save.tutorialDone=true;persist();}
      return;
    }
    if(state.settingsOpen){
      if(assets.art?.['settings-shell']?(y<165||y>810||x<14||x>376):(y<104||y>724||x<26||x>364))state.settingsOpen=false;
      else adjustSettings(x,y);
      return;
    }
    if(y<85&&x<75){state.elapsed=Date.now()-state.startedAt;persist();state.screen='home';return;}
    if(state.hintPreview&&x>320&&y>=175&&y<219){state.hintPreview=null;return;}
    const {left,top,cell,size}=state.boardRect||{};
    if(x>=left&&x<left+size&&y>=top&&y<top+size){
      const index=cellIndexAt({x,y});if(index<0)return;
      if(state.tutorialStep===1){if(index===state.tutorialMark){mark(index);state.tutorialStep=2;}return;}
      if(state.tutorialStep===2){if(index===state.tutorialPlace){place(index);state.tutorialStep=-1;save.tutorialDone=true;persist();}return;}
      const now=Date.now();
      if(lastTap.index===index&&now-lastTap.at<320){clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;place(index);}
      else {lastTap={index,at:now};pendingTap=setTimeout(()=>{mark(index);pendingTap=null;},320);}
      return;
    }
    if(state.tutorialStep>0)return;
    const controlsY=top+size+45;
    if(y>controlsY&&y<controlsY+92){if(x<130)undo();else if(x<250){if(state.hintsEnabled)hint();}else state.settingsOpen=true;}
  } else if(state.screen==='result') {
    if(state.daily&&y>=738&&y<=794&&x>=48&&x<=342){openDailyCalendar();return;}
    if(y>=548&&y<618&&x>=48&&x<342){
      if(state.daily)showRank();
      else if(state.rewardPending>=0)receiveCat(state.rewardPending);
      else if(state.level+1<puzzles.length){
        start(state.level+1);
        adManager.maybeShowInterstitial({completedLevels:state.unlocked,hasPendingReward:false,daily:false});
      }else{
        state.screen='home';state.homeStartedAt=Date.now();
        adManager.maybeShowInterstitial({completedLevels:state.unlocked,hasPendingReward:false,daily:false});
      }
    }
    else if(y>=638&&y<708&&x>=48&&x<188){
      state.screen='home';state.homeStartedAt=Date.now();
      adManager.maybeShowInterstitial({completedLevels:state.unlocked,hasPendingReward:state.rewardPending>=0,daily:state.daily});
    }
    else if(y>=638&&y<708&&x>=202&&x<342)share();
  } else if(state.screen==='fail') {
    if(x<48||x>342)return;
    if(y>=548&&y<613){if(!state.reviveUsed)revive();else start(state.daily?dailyIndex(state.dailyDate||dateKey()):state.level,state.daily,{dailyDate:state.dailyDate||undefined,forceDaily:state.forceDaily});}
    else if(!state.reviveUsed&&y>=635&&y<693){
      if(x<188)start(state.daily?dailyIndex(state.dailyDate||dateKey()):state.level,state.daily,{dailyDate:state.dailyDate||undefined,forceDaily:state.forceDaily});
      else if(x>=202)state.screen='home';
    }
    else if(state.reviveUsed&&y>=640&&y<698)state.screen='home';
  } else if(state.screen==='rank') {
    if(y<145&&x<75){state.screen='home';return;}
    if(y>715&&y<790){
      if(x<195){
        if(state.rankStatus==='denied')platform.openFriendSettings(granted=>{if(granted)showRank();});
        else showRank();
      }else state.screen='home';
    }
  }
}
function touchPoint(touch){
  if(!touch||touch.clientY<safeTop)return null;
  if(state.screen==='home'){
    if(touch.clientY>=height-safeBottom)return null;
    return{x:touch.clientX/width*390,y:(touch.clientY-safeTop)/(width/390)};
  }
  if(assets.skin)return assets.skin.pointer(touch,width,height,safeTop,safeBottom);
  return{x:touch.clientX/width*390,y:(touch.clientY-safeTop)/(height-safeTop)*844};
}
function cellIndexAt(point){
  const {left,top,cell,size}=state.boardRect||{};
  if(!point||!cell||point.x<left||point.x>=left+size||point.y<top||point.y>=top+size)return -1;
  const gap=Math.max(4,Math.round(cell*.085));
  const dx=(point.x-left)%cell,dy=(point.y-top)%cell;
  if(dx<gap/2||dx>=cell-gap/2||dy<gap/2||dy>=cell-gap/2)return -1;
  return Math.floor((point.y-top)/cell)*state.board.size+Math.floor((point.x-left)/cell);
}
function boardIndexAt(point){
  if(state.hintAdPending)return -1;
  if(!point||state.screen!=='play'||state.settingsOpen||state.pendingFinish||state.tutorialStep>=0||(state.errors>=3))return -1;
  return cellIndexAt(point);
}
let drag=null;
function traceDrag(from,to){
  const steps=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/(state.boardRect.cell*.35)));
  let changed=0;
  for(let step=0;step<=steps;step++){
    const point={x:from.x+(to.x-from.x)*step/steps,y:from.y+(to.y-from.y)*step/steps};
    const index=boardIndexAt(point);
    if(index<0||drag.visited.has(index))continue;
    drag.visited.add(index);
    if(state.board.givens.includes(index)||state.cats.has(index))continue;
    if(drag.mode==='erase'?!state.marks.has(index):state.marks.has(index))continue;
    if(!drag.changed){snapshot();platform.sound(state.sound,'mark');platform.vibrate(state.haptics);}
    drag.changed=true;
    if(drag.mode==='erase'){
      state.marks.delete(index);state.markAnimations.delete(index);
      state.eraseAnimations.set(index,Date.now());
    }else{
      state.marks.add(index);state.eraseAnimations.delete(index);
      state.markAnimations.set(index,Date.now());
    }
    changed++;
  }
}
if(wx.onTouchStart)wx.onTouchStart(event=>{
  const point=touchPoint(event.touches?.[0]||event.changedTouches?.[0]);
  const index=boardIndexAt(point);
  drag=index>=0?{start:point,previous:point,active:false,visited:new Set(),changed:false,mode:state.marks.has(index)?'erase':'paint'}:null;
});
if(wx.onTouchMove)wx.onTouchMove(event=>{
  if(!drag)return;
  const point=touchPoint(event.touches?.[0]||event.changedTouches?.[0]);if(!point)return;
  if(!drag.active&&Math.hypot(point.x-drag.start.x,point.y-drag.start.y)<Math.min(12,state.boardRect.cell*.25))return;
  if(!drag.active){drag.active=true;clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;}
  traceDrag(drag.previous,point);checkLineClear();drag.previous=point;
});
if(wx.onTouchCancel)wx.onTouchCancel(()=>{if(drag?.changed)persist();drag=null;});
wx.onTouchEnd(event=>{
  music.start();
  const point=touchPoint(event.changedTouches?.[0]);
  if(drag?.active){if(point)traceDrag(drag.previous,point);if(drag.changed){checkLineClear();persist();}drag=null;return;}
  drag=null;if(point)tap(point.x,point.y);
});
function frame(){
  music.update();
  if(state.screen==='dailyCalendar'&&state.calendarToday!==dateKey())openDailyCalendar();
  if(state.screen==='opening'){
    const ready=!assets.materialRequired||assets.skin,target=ready?1:Math.min(.99,assets.uiProgress||0);
    state.openingProgress=(state.openingProgress||0)+(target-(state.openingProgress||0))*.12;
    if(ready&&state.openingProgress>.995)state.openingProgress=1;
    if(ready&&state.openingProgress===1&&Date.now()-state.openingStartedAt>=900){state.screen='home';state.homeStartedAt=Date.now();}
  }
  if(state.screen==='play'&&!state.pendingFinish)state.elapsed=Date.now()-state.startedAt;
  if(state.screen==='play'&&state.pendingFinish&&Date.now()-state.finishedAt>=320)finish();
  let shared=null;
  if(state.screen==='rank'&&state.rankReady&&wx.getOpenDataContext){try{shared=wx.getOpenDataContext().canvas;}catch(_){}}
  adManager.syncScreen({screen:state.screen,daily:state.daily,settingsOpen:state.settingsOpen,adPending:state.adPending||state.hintAdPending||state.reviveAdPending||state.dailyAdPending});
  render(context,state,width,height,shared,assets,safeTop,safeBottom);
  requestAnimationFrame(frame);
}
frame();
