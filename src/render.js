const { renderOpening } = require('./opening');
const COLORS = ['#ffd6d9','#d8efdd','#e6dcfa','#ffe4b8','#d7e9fa','#f8dbe9','#e9efc9','#f7d2b4','#b9e4e9','#dcc8b9'];
const BOARD_COLORS = ['#f29ca5','#8ed3ad','#b4a0e2','#f3cf70','#86bce8','#e9a4cf','#c2d877','#eead76','#71c9cc','#bc9e8a'];
const {toolButton}=require('./uiDecor');
const {drawCatAnim,drawBoardCatIdle}=require('./catAnim');
const { renderAdoption, drawAdoptedCat } = require('./adoptionRender');
const { companionName } = require('./catCompanion');
const { CATS, activeCat } = require('./adoption');
const { drawPlaceFeedback } = require('./placeFeedback');
const { renderHome } = require('./home');
const { drawSettings } = require('./audioSettings');
const { renderDailyCalendar } = require('./dailyCalendar');
let renderFont='sans-serif';
function round(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
}
function label(ctx, text, x, y, size = 18, color = '#5b4741', align = 'left', weight = 'normal') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${renderFont}`; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = 'left';
}
function cat(ctx, x, y, scale = 1, color = '#f4ad79') {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(-19, -8); ctx.lineTo(-17, -25); ctx.lineTo(-5, -17);
  ctx.quadraticCurveTo(0, -19, 5, -17); ctx.lineTo(17, -25); ctx.lineTo(19, -8);
  ctx.quadraticCurveTo(25, 18, 0, 19); ctx.quadraticCurveTo(-25, 18, -19, -8); ctx.fill();
  ctx.fillStyle = '#f8c7bd'; ctx.beginPath(); ctx.moveTo(-15,-17);ctx.lineTo(-14,-10);ctx.lineTo(-8,-14);ctx.fill();
  ctx.beginPath();ctx.moveTo(15,-17);ctx.lineTo(14,-10);ctx.lineTo(8,-14);ctx.fill();
  ctx.fillStyle = '#523d3b'; ctx.beginPath(); ctx.arc(-7,1,1.6,0,7);ctx.arc(7,1,1.6,0,7);ctx.fill();
  ctx.strokeStyle = '#523d3b';ctx.lineWidth = 1.6;ctx.beginPath();ctx.moveTo(-3,8);ctx.quadraticCurveTo(0,11,3,8);ctx.stroke();
  ctx.fillStyle = '#ee938e';ctx.beginPath();ctx.arc(-13,7,3,0,7);ctx.arc(13,7,3,0,7);ctx.fill();
  ctx.restore();
}
function ellipse(ctx,x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function heroCat(ctx,x,y,scale=1){cat(ctx,x,y,scale*3.5);}
function homeBackdrop(ctx) {
  ctx.fillStyle='#faf5ee';ctx.fillRect(0,0,390,844);
  ctx.fillStyle='rgba(255,223,190,.32)';ctx.beginPath();ctx.arc(25,820,130,0,7);ctx.fill();
  ctx.fillStyle='rgba(218,235,216,.42)';ctx.beginPath();ctx.arc(375,70,120,0,7);ctx.fill();
}
function button(ctx, x, y, w, h, text, color, ink = '#5b4741') {
  round(ctx, x, y + 4, w, h, 21, '#e8d5c9'); round(ctx, x, y, w, h, 21, color);
  label(ctx, text, x + w / 2, y + h / 2 + 7, 20, ink, 'center', 'bold');
}
function formatTime(ms) { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`; }
function fish(ctx,x,y,alive=true){
  ctx.save();ctx.translate(x,y);ctx.fillStyle=alive?'#eead68':'#d7d1c9';
  ctx.beginPath();ctx.ellipse(0,0,12,8,0,0,7);ctx.fill();
  ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(21,-9);ctx.lineTo(21,9);ctx.closePath();ctx.fill();
  ellipse(ctx,-6,-2,1.5,1.5,'#6c4c43');ctx.restore();
}
function ruleDiagram(ctx,x,y,type){
  const tile=8,gap=2;
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const px=x+col*(tile+gap),py=y+row*(tile+gap),center=row===1&&col===1;
    const crossed=!center&&(type!==1||row===1||col===1);
    round(ctx,px,py,tile,tile,2,center?'#9f7868':type===2&&((row+col)%2)?'#d5bda9':'#bd917b');
    if(center){
      ctx.fillStyle='#fffdf8';ctx.beginPath();ctx.arc(px+4,py+4.6,2.4,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(px+1.8,py+3);ctx.lineTo(px+2.2,py+1);ctx.lineTo(px+3.6,py+2.7);
      ctx.moveTo(px+4.4,py+2.7);ctx.lineTo(px+5.8,py+1);ctx.lineTo(px+6.2,py+3);ctx.fill();
    }else if(crossed){
      ctx.strokeStyle='#fffdf8';ctx.lineWidth=1.5;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(px+2,py+2);ctx.lineTo(px+6,py+6);ctx.moveTo(px+6,py+2);ctx.lineTo(px+2,py+6);ctx.stroke();
    }
  }
}
function ruleHints(ctx,assets){
  if(assets?.skin){assets.skin.rules(ctx,assets.art);return;}
  round(ctx,13,175,364,76,20,'#fffdf8');
  const cards=[['同色只放','一只猫'],['每行每列','各一只'],['猫咪之间','不相邻']];
  for(let i=0;i<3;i++){
    const x=20+i*117;
    round(ctx,x,181,111,64,12,i===1?'#f8f4f0':'#fff6ef');
    ruleDiagram(ctx,x+8,198,i);
    label(ctx,cards[i][0],x+43,210,11,'#805951','left','bold');
    label(ctx,cards[i][1],x+43,227,11,'#805951','left','bold');
  }
}
function deductionCard(ctx,step,assets){
  if(assets?.skin){assets.skin.hint(ctx,step,assets);return;}
  round(ctx,13,175,364,76,20,'#fffdf8');
  round(ctx,20,181,350,64,13,'#fff0dd');
  label(ctx,step.title,31,198,14,'#805951','left','bold');
  label(ctx,'收起',347,198,12,'#805951','center');
  step.lines.forEach((line,i)=>label(ctx,line,31,218+i*17,12,'#805951'));
}
function hintOutline(ctx,x,y,tile,radius,color){
  ctx.save();
  round(ctx,x+1.5,y+1.5,tile-3,tile-3,Math.max(2,radius-1),'rgba(255,255,255,0)');
  ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
}
function sparkles(ctx,age,count=22){
  for(let i=0;i<count;i++){
    const x=(i*137+39)%390,y=((age*.07+i*73)%790)-70;
    ctx.save();ctx.translate(x,y);ctx.rotate(i*.7+age*.002);ctx.fillStyle=COLORS[i%COLORS.length];ctx.fillRect(-4,-7,8,14);ctx.restore();
  }
}
function render(ctx, state, width, height, sharedCanvas, assets = {}, safeTop = 0, safeBottom = 0) {
  renderFont=assets.skin?assets.skin.font():'sans-serif';
  const sx = width / 390, sy = (height-safeTop) / 844;
  ctx.save();
  ctx.fillStyle = '#faf5ee'; ctx.fillRect(0, 0, width, height);
  if(state.screen==='opening'||(assets.materialRequired&&!assets.skin)){
    renderOpening(ctx,state,assets,width,height,safeTop,safeBottom,{round,label,cat});
    ctx.restore();return;
  }
  if(assets.skin&&state.screen!=='home')assets.skin.backdrop(ctx,assets.art,width,height,state.screen==='play'&&!state.settingsOpen ? .28 : 1,state);
  if(state.screen==='home'){
    if(assets.homeScene){ctx.fillStyle='#f9d7c1';ctx.fillRect(0,0,width,height);}
    else{ctx.save();ctx.scale(sx,height/844);homeBackdrop(ctx);ctx.restore();}
  }
  if(state.screen==='play'&&assets.homeScene&&!assets.skin){
    ctx.save();ctx.globalAlpha=.28;ctx.drawImage(assets.homeScene,0,0,width,height);ctx.restore();
    ctx.fillStyle='rgba(255,241,219,.35)';ctx.fillRect(0,0,width,height);
  }
  if(assets.skin&&state.screen!=='home'){const view=assets.skin.viewport(width,height,safeTop,safeBottom);ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);}else{ctx.translate(0,safeTop);ctx.scale(sx,state.screen==='home'?sx:sy);}
  if(state.screen==='home'){
    renderHome(ctx,state,assets,{label,round,button,heroCat},(height-safeTop-safeBottom)/sx);
    ctx.restore();return;
  }
  if(assets.skin&&assets.skin.render(ctx,state,assets,sharedCanvas,formatTime)){ctx.restore();return;}
  if(renderAdoption(ctx,state,assets,{label,round,button,heroCat})){ctx.restore();return;}
  if (state.screen === 'dailyCalendar') {
    renderDailyCalendar(ctx,state,{round,label,button,formatTime});
  } else if (state.screen === 'settings') {
    label(ctx,'‹',28,70,36);label(ctx,'游戏设置',195,70,30,'#6c4c43','center','bold');
    drawSettings(ctx,state,{round,label,button});
  } else if (state.screen === 'levels') {
    label(ctx,'‹',28,70,36);label(ctx,'选择关卡',195,70,30,'#6c4c43','center','bold');
    const pageCount = Math.ceil(state.totalLevels / 20);
    for (let slot = 0; slot < 20; slot++) {
      const i = state.levelPage * 20 + slot;
      if (i >= state.totalLevels) break;
      const x = 33 + (slot % 5) * 67, y = 153 + Math.floor(slot / 5) * 83;
      const unlocked = i <= state.unlocked;
      round(ctx,x,y,56,58,16,unlocked ? COLORS[Math.floor(i / 10) % COLORS.length] : '#e8e3dc');
      label(ctx,unlocked ? String(i + 1) : '🔒',x+28,y+38,21,unlocked?'#6c4c43':'#aaa','center','bold');
    }
    label(ctx,`第 ${state.levelPage + 1} / ${pageCount} 页`,195,566,19,'#9a8076','center');
    button(ctx,33,625,145,65,'上一页','#f8e2bd');
    button(ctx,212,625,145,65,'下一页','#bde5d3');
    label(ctx,'5×5 → 10×10  ·  越往后越难',195,745,17,'#9a8076','center');
  } else if (state.screen === 'play') {
    const board = state.board, n = board.size, cell = Math.min(62, (n>=8?350:332)/n), size = cell*n;
    if(assets.skin)assets.skin.playHeader(ctx,state,assets,formatTime);else{
    round(ctx,10,31,43,43,21,'#e3c9aa');round(ctx,10,28,43,43,21,'#fff1d9');
    label(ctx,'‹',31,60,32,'#89553b','center','bold');
    if(assets.homeLogo)ctx.drawImage(assets.homeLogo,105,-2,180,90);
    else label(ctx,'喵了个占',195,59,30,'#80513f','center','bold');
    round(ctx,113,84,164,36,18,'#d99370');round(ctx,115,82,160,34,17,'#c97a5b');
    ctx.save();ctx.textBaseline='middle';
    label(ctx,state.daily?'今日挑战':`第 ${state.level+1} 关`,195,99,19,'#fff3df','center','bold');
    ctx.restore();
    round(ctx,20,127,350,38,19,'#e4c9a6');round(ctx,20,124,350,38,19,'#fff1dc');
    round(ctx,25,128,126,30,15,'#e5eacb');round(ctx,156,128,94,30,15,'#fae4c7');round(ctx,255,128,110,30,15,'#fae4c7');
    ctx.save();ctx.textBaseline='middle';
    label(ctx,`用时 ${formatTime(state.elapsed)}`,88,143,16,'#80513f','center','bold');
    const fishCount=`${Math.max(0,3-state.errors)}/3`,catCount=`${state.cats.size}/${n}`;
    if(assets.playStats){
      const art=assets.playStats;
      for(const [index,text,center] of [[0,fishCount,203],[1,catCount,310]]){
        ctx.font='bold 18px sans-serif';
        const textWidth=ctx.measureText(text)?.width||text.length*10;
        const left=center-(26+7+textWidth)/2;
        ctx.drawImage(art,index*art.width/2,0,art.width/2,art.height,left,130,26,26);
        label(ctx,text,left+33+textWidth/2,143,18,'#80513f','center','bold');
      }
    }else{
      fish(ctx,177,143,true);label(ctx,fishCount,220,143,18,'#80513f','center','bold');
      cat(ctx,278,143,.38);label(ctx,catCount,323,143,18,'#80513f','center','bold');
    }
    ctx.restore();
    }
    if(state.hintPreview)deductionCard(ctx,state.hintPreview,assets);else ruleHints(ctx,assets);
    const left = (390-size)/2, top = assets.skin?320:260 + Math.max(0,7-n)*14;
    const gap=Math.max(4,Math.round(cell*.085)),tile=cell-gap,radius=Math.min(9,tile*.16);
    state.boardRect = {left,top,cell,size};
    if(assets.skin)assets.skin.boardFrame(ctx,assets.art,left,top,size);else{
    round(ctx,left-10,top-6,size+20,size+20,21,'#dfc09e');
    round(ctx,left-10,top-10,size+20,size+20,21,'#fff2db');
    round(ctx,left-5,top-5,size+10,size+10,15,'#e7c9a5');
    }
    const evidence=new Set(state.hintPreview?.evidence||[]),targets=new Set(state.hintPreview?.cells||[]);
    for (let r=0;r<n;r++) for(let c=0;c<n;c++) {
      const index=r*n+c, x=left+c*cell, y=top+r*cell;
      round(ctx,x+gap/2,y+gap/2,tile,tile,radius,BOARD_COLORS[board.regions[index]%BOARD_COLORS.length]);
      if(state.hintPreview&&!evidence.has(index)&&!targets.has(index))round(ctx,x+gap/2,y+gap/2,tile,tile,radius,'rgba(255,253,248,.48)');
      const marked=state.marks.has(index),eraseAt=state.eraseAnimations?.get(index);
      if (marked||eraseAt!==undefined&&Date.now()-eraseAt<220) {
        const started=marked?state.markAnimations?.get(index):eraseAt;
        const age=started===undefined?999:Date.now()-started;
        if(!marked||age>=0){
        const t=Math.min(1,Math.max(0,age)/220);
        const pop=marked?(age<260 ? .62+.38*(1-(1-t)**3)+.1*Math.sin(t*Math.PI) : 1):Math.max(.05,1-Math.max(0,age)/220);
        ctx.save();ctx.globalAlpha=marked?(age<220 ? .35+.65*t : 1):Math.max(0,1-Math.max(0,age)/220);
        ctx.translate(x+cell/2,y+cell/2);ctx.scale(pop,pop);ctx.translate(-x-cell/2,-y-cell/2);
        ctx.strokeStyle='#fffdf8';ctx.lineWidth=Math.max(5,cell*.12);ctx.lineCap='round';
        ctx.shadowColor='rgba(74,54,50,.3)';ctx.shadowBlur=3;
        const pad=cell*.27;
        ctx.beginPath();ctx.moveTo(x+pad,y+pad);ctx.lineTo(x+cell-pad,y+cell-pad);
        ctx.moveTo(x+cell-pad,y+pad);ctx.lineTo(x+pad,y+cell-pad);ctx.stroke();ctx.restore();
        }
      }
      if (state.cats.has(index)) {
        const placedAt=state.placeAnimations?.get(index);
        const age=placedAt!==undefined?Date.now()-placedAt:state.fx?.type==='place'&&state.fx.index===index?Date.now()-state.fx.at:Infinity;
        const pop=age<260 ? 0.72+0.28*Math.min(1,age/180)+0.10*Math.sin(Math.min(1,age/260)*Math.PI) : 1;
        if(assets.catFace){
          const icon=tile*.94*pop;
          const ix=x+(cell-icon)/2,iy=y+(cell-icon)/2-1;
          if(age<1000){
            if(!drawCatAnim(ctx,assets,'faceHappy',age,ix,iy,icon,icon*.91,'catFaceHappy'))ctx.drawImage(assets.catFace,ix,iy,icon,icon*.91);
          }else{
            const clock=Date.now()-(state.boardStartedAt||0);
            const strength=state.hintPreview||state.settingsOpen?0:Math.min(1,(Number.isFinite(age)?age-1000:clock)/450);
            drawBoardCatIdle(ctx,assets,clock,index,ix,iy,icon,icon*.91,strength);
          }
        }else cat(ctx,x+cell/2,y+cell*.56,cell/44*pop,board.givens.includes(index)?'#e8a27d':'#f4ad79');
        if(!board.givens.includes(index))drawPlaceFeedback(ctx,x,y,cell,age);
      }
      if (state.error===index) round(ctx,x+gap/2,y+gap/2,tile,tile,radius,'rgba(238,92,105,.36)');
      if(evidence.has(index))hintOutline(ctx,x+gap/2,y+gap/2,tile,radius,'#9a786d');
      if(targets.has(index)){
        hintOutline(ctx,x+gap/2,y+gap/2,tile,radius,'#c76c32');
        if(state.hintPreview.type==='place'){
          ctx.save();ctx.globalAlpha=.55;
          if(assets.catFace)ctx.drawImage(assets.catFace,x+cell*.15,y+cell*.15,cell*.7,cell*.64);
          else cat(ctx,x+cell/2,y+cell*.54,cell/58);
          ctx.restore();
        }else if(!marked){
          ctx.save();ctx.strokeStyle='#c76c32';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
          ctx.moveTo(x+cell*.35,y+cell*.35);ctx.lineTo(x+cell*.65,y+cell*.65);
          ctx.moveTo(x+cell*.65,y+cell*.35);ctx.lineTo(x+cell*.35,y+cell*.65);ctx.stroke();ctx.restore();
        }
      }
    }
    if(state.clearFx){
      const age=Date.now()-state.clearFx.at;
      if(age>=0&&age<650){
        const fade=Math.min(1,age/90,Math.max(0,(650-age)/210));
        ctx.save();
        const lit=new Set();
        for(const row of state.clearFx.rows)for(let col=0;col<n;col++)lit.add(row*n+col);
        for(const col of state.clearFx.cols)for(let row=0;row<n;row++)lit.add(row*n+col);
        for(const index of lit){
          const row=Math.floor(index/n),col=index%n;
          const position=state.clearFx.rows.includes(row)?col:row;
          const distance=Math.abs(position/(n-1)-age/430);
          ctx.globalAlpha=fade*Math.max(0,.48-distance*1.5);
          round(ctx,left+col*cell+gap/2,top+row*cell+gap/2,tile,tile,radius,'#fff2b2');
        }
        ctx.restore();
        const pop=Math.min(1,.85+age/600),bannerY=top+size+22;
        ctx.save();ctx.globalAlpha=fade;ctx.translate(195,bannerY);ctx.scale(pop,pop);
        if(assets.skin)assets.skin.image(ctx,assets.art,'button-coral',-93,-15,186,30);else round(ctx,-93,-15,186,30,15,'#ef9e65');
        label(ctx,state.clearFx.rows.length+state.clearFx.cols.length>1?'DOUBLE CLEAR!':'CLEAR!',0,6,18,'#fffdf8','center','bold');
        ctx.restore();
      }
    }
    const y=top+size+45;
    const hintLabel=state.hintAdPending?'加载中…':state.hintPreview?(state.hintPreview.type==='place'?'放在这里':'标记排除'):'提示';
    if(assets.skin)assets.skin.tools(ctx,state,assets,y,hintLabel);else{
    const font='sans-serif';
    toolButton(ctx,round,label,24,y,'undo','撤销',false,assets.playTools,font);
    if(state.hintsEnabled)toolButton(ctx,round,label,142,y,'hint',hintLabel,true,assets.playTools,font);
    toolButton(ctx,round,label,260,y,'settings','设置',false,assets.playTools,font);
    }
    label(ctx,state.hintPreview?'先看看线索，再点灯泡按钮确认':'轻点标记  ·  双击放猫',195,y+105,state.hintPreview?14:16,'#9a8076','center');
    if (state.toast) label(ctx,state.toast,195,814,15,'#d8756b','center');
    if(state.tutorialStep>=0){
      const step=state.tutorialStep;
      if(assets.skin)assets.skin.scrim(ctx,width,height,safeTop,safeBottom);else{ctx.fillStyle='rgba(57,42,39,.58)';ctx.fillRect(0,0,390,844);}
      if(step>0){
        const i=step===1?state.tutorialMark:state.tutorialPlace,c=i%n,r=Math.floor(i/n),tx=left+c*cell,ty=top+r*cell;
        round(ctx,tx+gap/2,ty+gap/2,tile,tile,radius,BOARD_COLORS[board.regions[i]%BOARD_COLORS.length]);
        ctx.strokeStyle='#fff5cc';ctx.lineWidth=4+Math.sin(Date.now()/200)*1.5;ctx.strokeRect(tx+2,ty+2,cell-4,cell-4);
        label(ctx,'☝',tx+cell*.83,ty+cell*.9+Math.sin(Date.now()/250)*5,28,'#fff','center');
      }
      if(assets.skin)assets.skin.tutorial(ctx,state,assets.art);else{
      round(ctx,27,565,336,165,27,'#fff9ed');
      label(ctx,step===0?'欢迎来到喵了个占':step===1?'先做一个排除标记':'再放进一只猫',195,608,23,'#6c4c43','center','bold');
      label(ctx,step===0?'每行、每列、每个颜色都只能有一只猫':step===1?'轻点发光的格子，画上 ×':'点发光的格子放猫（正式游戏双击）',195,641,15,'#8a7168','center');
      if(step===0){if(assets.skin)assets.skin.button(ctx,assets.art,91,659,208,50,'开始练习','sage');else button(ctx,91,659,208,50,'开始练习','#bde5d3');}
      }
    }
    if (state.settingsOpen) {
      round(ctx,0,0,390,844,0,'rgba(80,60,50,.32)');
      if(assets.skin){if(!assets.art['settings-shell']){assets.skin.backdrop(ctx,assets.art,390,844,1,state);assets.skin.image(ctx,assets.art,'title-settings',75,30,210,70);assets.skin.button(ctx,assets.art,290,40,70,50,'完成','cream',16);}assets.skin.settings(ctx,state,assets.art);}else{
      label(ctx,'游戏设置',195,72,26,'#fffdf8','center','bold');
      button(ctx,290,40,70,50,'完成','#fffdf8');
      drawSettings(ctx,state,{round,label,button});
      }
    }
  } else if (state.screen === 'result') {
    const age=Date.now()-(state.fx?.at||0);
    round(ctx,33,80,324,445,30,'#fffdf8');
    const reveal=Math.min(1,age/350),bounce=Math.sin(age/260)*3;
    ctx.save();ctx.globalAlpha=reveal;
    const selected=activeCat(state),catHeight=selected<0?312:277;
    if(!drawAdoptedCat(ctx,assets,selected,91,410-catHeight+bounce,208,catHeight,age,true))heroCat(ctx,195,230,1.15,true);
    ctx.restore();
    if(age<6000)sparkles(ctx,age,27);
    label(ctx,`${companionName(state)}陪你过关啦`,195,428,28,'#6c4c43','center','bold');
    label(ctx,`用时 ${formatTime(state.elapsed)}`,195,468,25,'#de8a6d','center','bold');
    label(ctx,state.daily?`${state.dailyDate||''} 挑战已完成`:`本关最快 ${formatTime(state.bestTime||state.elapsed)}`,195,502,16,'#9a8076','center');
    if (state.daily) {
      button(ctx,48,548,294,70,'查看好友榜','#bde5d3');
    } else button(ctx,48,548,294,70,state.rewardPending>=0?`领取新伙伴 · ${CATS[state.rewardPending].name}`:state.level + 1 < state.totalLevels ? '下一关' : '全部通关', '#ffa68f','#fff');
    round(ctx,48,638,140,70,20,'#fffdf8');
    round(ctx,202,638,140,70,20,'#f4e6d4');
    label(ctx,'返回首页',118,680,18,'#6c4c43','center','bold');
    label(ctx,'分享挑战',272,680,18,'#6c4c43','center','bold');
    if(state.daily)button(ctx,48,738,294,56,'查看猫爪日历','#d8efdd');
  } else if(state.screen==='fail'){
    round(ctx,33,80,324,445,30,'#fffdf8');
    const age=Date.now()-(state.fx?.at||0),selected=activeCat(state);
    if(selected>=0){if(!drawAdoptedCat(ctx,assets,selected,91,410-277+Math.sin(age/500)*2,208,277,age,false))heroCat(ctx,195,230,1.15);}
    else if(assets.catIdle)ctx.drawImage(assets.catIdle,91,98+Math.sin(age/500)*2,208,312);
    else heroCat(ctx,195,230,1.15);
    const maxRevives=state.maxRevives||1,reviveCount=state.reviveCount||0;
    label(ctx,'小鱼干用完啦',195,428,30,'#6c4c43','center','bold');
    label(ctx,state.reviveUsed?'再试一次，猫咪等着你':'看完广告恢复 1 条小鱼干',195,474,18,'#9a8076','center');
    if(!state.reviveUsed){
      label(ctx,maxRevives>1?`保留当前棋盘 · 本关还可复活 ${maxRevives-reviveCount} 次`:'保留当前棋盘 · 每局限一次',195,505,14,'#9a8076','center');
      button(ctx,48,548,294,65,state.reviveAdPending?'广告加载中…':'看广告继续',state.reviveAdPending?'#e5d6f6':'#bde5d3');
      button(ctx,48,635,140,58,'重试本关','#fffdf8');
      button(ctx,202,635,140,58,'返回首页','#fffdf8');
    }else{
      button(ctx,48,548,294,65,'重试本关','#ffa68f','#fff');
      button(ctx,48,640,294,58,'返回首页','#fffdf8');
    }
    if(state.toast)label(ctx,state.toast,195,814,15,'#d8756b','center');
  } else if (state.screen === 'rank') {
    label(ctx,'‹',28,70,36);label(ctx,'今日好友榜',195,70,30,'#6c4c43','center','bold');
    if(state.rankTime)label(ctx,`我的今日用时  ${formatTime(state.rankTime)}`,195,106,17,'#9a8076','center');
    round(ctx,20,135,350,555,24,'#fffdf8');
    if (state.rankReady && sharedCanvas && state.rankStatus==='reading') ctx.drawImage(sharedCanvas,0,0,sharedCanvas.width||720,sharedCanvas.height||850,29,151,332,523);
    else {
      const message=state.rankStatus==='reading'?'好友榜画面暂不可用，请重试':state.rankMessage||'好友榜暂不可用，请稍后重试';
      const lines=message.match(/[^\n]{1,18}/g)||[];
      lines.forEach((line,i)=>label(ctx,line,195,250+i*30,17,'#9a8076','center'));
    }
    button(ctx,25,730,160,62,state.rankStatus==='denied'?'打开设置':'重试','#ffe4b8');
    button(ctx,205,730,160,62,'返回首页','#bde5d3');
  }
  ctx.restore();
}
module.exports = { render, formatTime };
