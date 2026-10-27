const puzzles = require('./src/puzzles.js');
const { completed } = require('./src/logic');
const { completedLines } = require('./src/lineClear');
const { explainHint } = require('./src/deduction');
const { render } = require('./src/render');
const platform = require('./src/platform');

const canvas = wx.createCanvas();
const context = canvas.getContext('2d');
const assets = {};
for (const [name, file] of [['catIdle','cat-idle.png'],['catHappy','cat-happy.png'],['catFace','cat-face.png'],['catFaceHappy','cat-face-happy.png'],['catIdleSheet','cat-idle-sheet.png'],['catHappySheet','cat-happy-sheet.png'],['catFaceSheet','cat-face-sheet.png']]) {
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
const dpr = info.pixelRatio || 1;
canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
context.scale(dpr, dpr);
const save = platform.readSave();
if(save.puzzleSet!==3){
  // Preserve unlocked levels, settings and unchanged introductory boards.
  // Old times/unfinished boards must not be compared with the new puzzle set.
  save.previousPuzzleSet = { version: save.puzzleSet, progress: save.progress, dailyProgress: save.dailyProgress, levelTimes: save.levelTimesV2 };
  if(save.puzzleSet!==2 || save.progress?.level>=20)save.progress=null;
  save.levelTimesV2=Object.fromEntries(Object.entries(save.levelTimesV2||{}).filter(([level])=>Number(level)<20));
  save.dailyProgress=null;save.puzzleSet=3;platform.writeSave(save);
}
const state = {
  screen: 'opening', unlocked: Math.min(puzzles.length - 1, save.unlocked || 0),
  levelPage: 0, totalLevels: puzzles.length,
  haptics: save.haptics !== false, sound: save.sound !== false, settingsOpen: false,
  daily: false, level: 0, board: puzzles[0], cats: new Set(), marks: new Set(),
  markAnimations: new Map(), eraseAnimations: new Map(),
  placeAnimations: new Map(), hintPreview: null,
  clearedRows: new Set(), clearedCols: new Set(), clearFx: null, pendingFinish: false,
  history: [], elapsed: 0, startedAt: 0, errors: 0, error: -1,
  tutorialStep: -1, tutorialMark: -1, tutorialPlace: -1,
  toast: '', rankTime: 0, bestTime: 0, rankReady: false, rankStatus: 'idle', fx: null,
  homeStartedAt: Date.now(), openingStartedAt: Date.now()
};
let lastTap = { index: -1, at: 0 }, pendingTap = null;
function dateKey() { return new Date(Date.now() + 8*3600000).toISOString().slice(0,10); }
function dailyIndex() { return Math.floor(Date.parse(`${dateKey()}T00:00:00Z`) / 86400000) % puzzles.length; }
function recordedDailyTime(key) { return save.dailyTimeV3?.[key] || 0; }
function persist() {
  save.unlocked = state.unlocked; save.haptics = state.haptics; save.sound = state.sound;
  if (state.screen === 'play') {
    const progress = { level: state.level, cats: [...state.cats], marks: [...state.marks],
      elapsed: state.pendingFinish ? state.elapsed : Date.now() - state.startedAt, errors: state.errors };
    if (state.daily) save.dailyProgress = { ...progress, date: dateKey() };
    else save.progress = progress;
  }
  platform.writeSave(save);
}
function start(level, daily = false) {
  if (daily && recordedDailyTime(dateKey())) {
    state.daily = true; state.elapsed = recordedDailyTime(dateKey());
    state.rankTime = state.elapsed; state.bestTime=state.elapsed; state.errors = 0;
    state.screen = 'result'; return;
  }
  state.daily = daily; state.level = level; state.board = puzzles[level]; state.screen = 'play';
  state.bestTime=daily?0:save.levelTimesV2?.[level]||0;
  const progress = daily
    ? save.dailyProgress?.date === dateKey() ? save.dailyProgress : null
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
  state.error = -1; state.toast = ''; state.settingsOpen = false;
  state.fx = null;
  state.tutorialStep = !daily && level === 0 && !save.tutorialDone && !progress ? 0 : -1;
  state.tutorialPlace = state.board.solution.map((col,row)=>row*state.board.size+col).find(index=>!state.board.givens.includes(index));
  state.tutorialMark = state.board.regions.findIndex((_,index)=>!state.board.givens.includes(index)&&index!==state.tutorialPlace&&index%state.board.size!==state.board.solution[Math.floor(index/state.board.size)]);
  platform.vibrate(state.haptics);
  if(completed(state.board,state.cats))completeIfSolved();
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
    const key = dateKey();
    save.dailyTimeV3 ||= {};
    if (!save.dailyTimeV3[key]) { save.dailyTimeV3[key] = state.elapsed; platform.publishTime(key, state.elapsed); }
    save.dailyProgress = null;
  } else {
    save.levelTimesV2 ||= {};
    if(!save.levelTimesV2[state.level]||state.elapsed<save.levelTimesV2[state.level])save.levelTimesV2[state.level]=state.elapsed;
    state.bestTime=save.levelTimesV2[state.level];
    state.unlocked = Math.max(state.unlocked, Math.min(puzzles.length - 1, state.level + 1));
    save.progress = null;
  }
  persist();
}
function place(index) {
  if(state.pendingFinish)return;
  if(!state.daily&&state.errors>=3)return;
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
    state.toast=state.daily?'放错位置，再试试吧':'哎呀，小鱼干少了一条！';
    platform.vibrate(state.haptics,'medium');platform.sound(state.sound,'wrong');
    persist();
    if(!state.daily&&state.errors>=3){setTimeout(()=>{if(state.screen==='play')lose();},700);}
    else setTimeout(()=>{state.error=-1;state.toast='';},900);
    return;
  }
  snapshot();
  state.cats.add(index); state.marks.delete(index); state.markAnimations.delete(index);
  state.placeAnimations.set(index,Date.now());
  platform.vibrate(state.haptics); platform.sound(state.sound, 'tap');
  state.fx = { type:'place', index, at:Date.now() }; checkLineClear();persist();
  completeIfSolved();
}
function mark(index) {
  if(state.pendingFinish)return;
  if(!state.daily&&state.errors>=3)return;
  if (state.board.givens.includes(index) || state.cats.has(index)) return;
  snapshot(); if (state.marks.has(index)){state.marks.delete(index);state.markAnimations.delete(index);state.eraseAnimations.set(index,Date.now());}
  else{state.marks.add(index);state.markAnimations.set(index,Date.now());state.eraseAnimations.delete(index);}
  platform.sound(state.sound, 'mark');
  state.fx={type:'mark',index,at:Date.now()};
  checkLineClear();
  persist();
}
function hint() {
  if(state.pendingFinish||!state.daily&&state.errors>=3)return;
  clearTimeout(pendingTap);pendingTap=null;lastTap.index=-1;
  if(!state.hintPreview){
    state.hintPreview=explainHint(state.board,state.cats,state.marks);
    state.toast=state.hintPreview?'':'暂时没有找到可解释的下一步';
    platform.vibrate(state.haptics);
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
  save.progress=null;platform.writeSave(save);platform.sound(state.sound,'lose');platform.vibrate(state.haptics,'heavy');
}
function showRank() {
  state.screen='rank';
  state.rankReady=platform.showFriendRank(dateKey(),recordedDailyTime(dateKey()),status=>{state.rankStatus=status;});
  if(!state.rankReady)state.rankStatus='unsupported';
}
function tap(x,y) {
  if(state.screen==='opening') {
    state.screen='home';state.homeStartedAt=Date.now();return;
  } else if(state.screen==='home') {
    if(x>305&&y>55&&y<127)state.screen='settings';
    else if(y>557&&y<623)start(Math.min(state.unlocked,save.progress?.level??state.unlocked));
    else if(y>638&&y<704)start(dailyIndex(),true);
    else if(y>719&&y<777){if(x<195){state.levelPage=Math.floor(state.unlocked/20);state.screen='levels';}else showRank();}
  } else if(state.screen==='settings') {
    if(y<100){state.screen='home';return;}
    if(y>240&&y<315)state.haptics=!state.haptics;
    if(y>335&&y<410){state.sound=!state.sound;platform.sound(state.sound,'mark');}
    persist();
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
    if(state.settingsOpen){
      if(y>405&&y<455)state.haptics=!state.haptics;
      else if(y>465&&y<515){state.sound=!state.sound;platform.sound(state.sound,'mark');}
      else state.settingsOpen=false;
      persist();return;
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
    if(y>controlsY&&y<controlsY+70){if(x<130)undo();else if(x<250)hint();else state.settingsOpen=true;}
  } else if(state.screen==='result') {
    if(y>548&&y<617){if(state.daily)showRank();else if(state.level+1<puzzles.length)start(state.level+1);else state.screen='home';}
    else if(y>640&&y<702)state.screen='home';
  } else if(state.screen==='fail') {
    if(y>548&&y<617)start(state.level,false);
    else if(y>640&&y<702)state.screen='home';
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
  if(!point||state.screen!=='play'||state.settingsOpen||state.pendingFinish||state.tutorialStep>=0||(!state.daily&&state.errors>=3))return -1;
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
  const point=touchPoint(event.changedTouches?.[0]);
  if(drag?.active){if(point)traceDrag(drag.previous,point);if(drag.changed){checkLineClear();persist();}drag=null;return;}
  drag=null;if(point)tap(point.x,point.y);
});
function frame(){
  if(state.screen==='opening'&&Date.now()-state.openingStartedAt>=2800){state.screen='home';state.homeStartedAt=Date.now();}
  if(state.screen==='play'&&!state.pendingFinish)state.elapsed=Date.now()-state.startedAt;
  if(state.screen==='play'&&state.pendingFinish&&Date.now()-state.finishedAt>=320)finish();
  let shared=null;
  if(state.screen==='rank'&&state.rankReady&&wx.getOpenDataContext){try{shared=wx.getOpenDataContext().canvas;}catch(_){}}
  render(context,state,width,height,shared,assets,safeTop);
  requestAnimationFrame(frame);
}
frame();
