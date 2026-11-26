const {SCALE,TRACK_ORDER,GRID,entries,collectionAction,settingsAction}=require('./layout');
const {pendingCat,selectCat}=require('../src/adoption');
const FILES=['collection-shell.png','collection-panel.png','settings-shell.png','screen-background.jpg','progress-fill.png','rules-v2.png',...Array.from({length:9},(_,i)=>`portrait-${i}.png`),...Array.from({length:8},(_,i)=>`locked-portrait-${i}.png`),...Array.from({length:3},(_,i)=>`selected-track-${i}.png`),
  ...Array.from({length:5},(_,i)=>`collection-card-${i}.png`),...Array.from({length:6},(_,i)=>`collection-tag-${i}.png`),
  ...Array.from({length:9},(_,i)=>`settings-control-${i}.png`),...Array.from({length:4},(_,i)=>`state-overlay-${i}.png`),
  ...Array.from({length:3},(_,i)=>`tutorial-step-${i}.png`)];
function load(done,progress=()=>{}){
  const art={};let remaining=FILES.length,settled=false;
  const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);done(ok,art);};
  const timer=setTimeout(()=>finish(false),20000);
  for(const file of FILES){try{const picture=wx.createImage();picture.onload=()=>{if(settled)return;art[file.split('.')[0]]=picture;remaining--;progress(1-remaining/FILES.length);if(remaining===0)finish(true);};picture.onerror=error=>{console.warn('设计素材加载失败',file,error);finish(false);};picture.src=`screen-art/${file}`;}catch(error){console.warn('设计素材加载失败',file,error);finish(false);}}
}
function sprite(ctx,picture,index,columns,rows,x,y,w,h){
  const sw=picture.width/columns,sh=picture.height/rows,scale=Math.min(w/sw,h/sh),dw=sw*scale,dh=sh*scale;
  ctx.drawImage(picture,index%columns*sw,Math.floor(index/columns)*sh,sw,sh,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function collection(ctx,state,assets,ui){
  const art=assets.art,adoption=state.adoption||{selected:-1,claimed:[],completed:0};
  ctx.save();ctx.scale(SCALE,SCALE);ui.image(ctx,art,'collection-panel',19,590,815,1012);
  const shell=art['collection-shell'];
  for(const [y,h] of [[0,600],[1590,254]])ctx.drawImage(shell,0,shell.height*y/1844,shell.width,shell.height*h/1844,0,y,853,h);
  const count=1+adoption.claimed.length,fraction=count/16;
  ui.text(ctx,`${count}/16`,390,431,38,'#845132',118);
  const fill=art['progress-fill'],scale=Math.min(305/fill.width,34/fill.height),w=fill.width*scale,h=fill.height*scale;
  ctx.drawImage(fill,0,0,fill.width*fraction,fill.height,463,429-h/2,w*fraction,h);
  ui.image(ctx,art,'state-overlay-1',463+w*fraction-24.5,404.5,49,49);
  ui.image(ctx,art,`collection-tag-${state.collectionFilter||0}`,77+(state.collectionFilter||0)*235,501,240,94);
  entries(state).forEach((entry,i)=>{
    const x=GRID.x+i%4*GRID.dx,y=GRID.y+Math.floor(i/4)*GRID.dy;
    const trial=state.catTrial,isTrial=Boolean(trial&&trial.id===entry.id&&trial.remaining>0&&!entry.claimed);
    ui.image(ctx,art,`collection-card-${entry.ready?i%4:4}`,x,y,GRID.w,GRID.h);
    // Keep portraits inside the inset above the nameplate; the image plates have fixed centers.
    if(entry.ready)ui.image(ctx,art,`portrait-${entry.portrait}`,x+22.5,y+12,140,135);
    else ui.image(ctx,art,`locked-portrait-${entry.portrait%8}`,x+29.5,y+18,126,127);
    ui.text(ctx,entry.ready?entry.name:'???',x+GRID.w/2,y+161,27,'#784323',148);
    ui.text(ctx,entry.ready?(entry.claimed?'已解锁':'待领取'):(isTrial?`试用剩${trial.remaining}局`:'未解锁'),x+GRID.w/2,y+199,22,'#fff4df',124);
    if(entry.id===adoption.selected||isTrial)ui.image(ctx,art,'check',x+130,y+12,44,44);
  });
  if(state.collectionMessage)ui.text(ctx,state.collectionMessage,426,1590,22,'#845132',690);
  ctx.restore();
}
function settings(ctx,state,art,ui){
  ctx.save();ctx.scale(SCALE,SCALE);ui.image(ctx,art,'settings-shell',0,0,853,1844);
  for(const [y,enabled] of [[459,state.musicEnabled],[561,state.sound],[662,state.haptics]])ui.image(ctx,art,`settings-control-${enabled?0:1}`,577,y,148,65);
  const fill=art['settings-control-3'];
  for(const [y,value] of [[815,state.musicVolume],[890,state.soundVolume]]){
    const count=Math.max(0,Math.min(10,Math.round(value*10))),sw=fill.width/10,scale=Math.min(25/sw,33/fill.height),w=sw*scale,h=fill.height*scale;
    for(let i=0;i<count;i++)ctx.drawImage(fill,i*sw,0,sw,fill.height,412+i*27.1+(25-w)/2,y+(33-h)/2,w,h);
  }
  const row=TRACK_ORDER.indexOf(state.musicTrack);
  if(row>=0)ui.image(ctx,art,`selected-track-${row}`,76,1057+row*111,701,100);
  const mode=state.musicMode||(state.musicSingle?'single':'list'),index=['list','single','shuffle'].indexOf(mode);
  ui.image(ctx,art,`settings-control-${6+Math.max(0,index)}`,81+Math.max(0,index)*232,1517,235,124);
  ctx.restore();
}
function tutorial(ctx,state,art,ui){ui.image(ctx,art,`tutorial-step-${Math.max(0,Math.min(2,state.tutorialStep))}`,27,515,336,220);}
function rules(ctx,art,ui){ui.image(ctx,art,'rules-v2',20,183,350,110);}
function collectionTap(x,y,state,{persist,receiveCat,tryCat}){
  const action=collectionAction(x,y,state);if(!action)return;
  state.collectionMessage='';
  if(action.type==='filter'){state.trialCandidate=-1;state.collectionFilter=action.value;return;}
  if(action.type==='home'){state.trialCandidate=-1;state.screen='home';state.homeStartedAt=Date.now();return;}
  if(action.type==='levels'){state.trialCandidate=-1;state.levelPage=Math.floor(state.unlocked/20);state.screen='levels';return;}
  if(action.type==='rewards'){state.trialCandidate=-1;const index=pendingCat(state.adoption);if(index>=0)receiveCat(index);else state.collectionMessage='暂时没有可领取的伙伴，继续闯关吧';return;}
  const entry=action.entry;
  if(entry.future){state.trialCandidate=-1;state.collectionMessage='神秘伙伴尚未开放，敬请期待';return;}
  if(!entry.ready){
    if(typeof tryCat==='function'){
      if(state.catTrial?.id===entry.id&&state.catTrial.remaining>0){
        state.collectionMessage=`正在试用${entry.name}（剩余 ${state.catTrial.remaining} 局）`;
      }else if(state.trialCandidate===entry.id){
        state.trialCandidate=-1;tryCat(entry.id);
      }else{
        state.trialCandidate=entry.id;
        state.collectionMessage=`完成第 ${entry.level} 关解锁 · 再点可看广告试用 3 局`;
      }
    }else state.collectionMessage=`完成第 ${entry.level} 关即可解锁`;
    return;
  }
  state.trialCandidate=-1;
  if(entry.claimed){state.catTrial=null;selectCat(state.adoption,entry.id);persist();state.screen='home';state.homeStartedAt=Date.now();}
  else{state.catTrial=null;receiveCat(entry.id);}
}
module.exports={FILES,load,collection,settings,tutorial,rules,collectionTap,settingsAction};
