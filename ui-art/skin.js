// All static visual surfaces in this renderer come from generated image assets.
const {CATS,activeCat}=require('../src/adoption');
const {drawAdoptedCat}=require('../src/adoptionRender');
const {monthDays,REWARDS,calendarPlayMode}=require('../src/dailyCalendar');
const {TRACK_NAMES}=require('../src/music');
const {toolButton}=require('../src/uiDecor');
let fontFamily='sans-serif';
let screenRenderer=null;
function useScreens(value){screenRenderer=value;}
const BUTTON_LABELS=require('./button-labels');
const WIDE_BUTTONS=require('./button-wide');
function setFont(value){fontFamily=value||'sans-serif';}
const FILES=[...new Set(['background.jpg','logo.png','home-buttons.png','play-tools.png','play-tools-labeled.png','play-stats.png','button-coral.png','button-sage.png','button-cream.png','rules.png','play-label.png','board-frame.png','switches.png','celebration.png','reward-badges.png','panel-portrait.png','panel-tall.png','panel-card.png','panel-landscape.png','info-strip.png','rank-row.png','tile.png','tile-selected.png','tile-locked.png',
  'stamp.png','check.png','back.png',
  ...['levels','calendar','collection','result','fail','rank','settings','reward'].map(k=>`title-${k}.png`),...Object.values(BUTTON_LABELS).map(k=>`${k}.png`),...Object.values(WIDE_BUTTONS).map(k=>`${k}.png`)])];
function load(assets,done=()=>{},progress=()=>{}){
  const images={};let remaining=FILES.length,settled=false;
  progress(.3,'正在布置猫咪小屋');
  try{if(wx.loadFont)setFont(wx.loadFont('ui-art/rounded.ttf'));}catch(error){console.warn('圆润字体加载失败，使用系统字体',error);}
  const finish=(ok,extra={},renderer=null)=>{
    if(settled)return;settled=true;clearTimeout(timer);
    if(ok){assets.art={...images,...extra};assets.homeScene=images.background;assets.homeLogo=images.logo;assets.homeButtons=images['home-buttons'];assets.playTools=images['play-tools'];assets.playStats=images['play-stats'];if(renderer)useScreens(renderer);assets.skin=module.exports;}
    done(ok);
  };
  const timer=setTimeout(()=>finish(false),40000);
  const loadScreens=()=>{
    if(settled)return;
    if(!wx.loadSubpackage){finish(true);return;}
    progress(.65,'正在准备游戏画面');
    try{wx.loadSubpackage({name:'screen-art',success:()=>{try{const renderer=require('../screen-art/screens');renderer.load((ok,extra)=>finish(ok,extra,renderer),fraction=>{if(!settled)progress(.8+.2*fraction,'正在整理猫咪收藏');});}catch(error){console.warn('设计页面初始化失败',error);finish(false);}},fail:error=>{console.warn('设计页面分包加载失败',error);finish(false);}});}catch(error){console.warn('设计页面分包加载失败',error);finish(false);}
  };
  for(const file of FILES){
    try{
      const image=wx.createImage();
      image.onload=()=>{if(settled)return;images[file.split('.')[0]]=image;remaining--;progress(.3+.35*(1-remaining/FILES.length),'正在布置猫咪小屋');if(remaining===0)loadScreens();};
      image.onerror=error=>{finish(false);console.warn('界面图片加载失败',file,error);};
      image.src=`ui-art/${file}`;
    }catch(error){finish(false);console.warn('界面图片加载失败',file,error);}
  }
}
function image(ctx,art,key,x,y,w,h,alpha=1){
  if(!art[key])return;
  const ratio=Math.min(w/art[key].width,h/art[key].height),dw=art[key].width*ratio,dh=art[key].height*ratio;
  x+=(w-dw)/2;y+=(h-dh)/2;w=dw;h=dh;
  ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(art[key],x,y,w,h);ctx.restore();
}
function viewport(width,height,safeTop=0,safeBottom=0){
  const available=height-safeTop-safeBottom,scale=Math.min(width/390,available/844);
  return {scale,x:Math.max(0,(width-390*scale)/2),y:safeTop+Math.max(0,(available-844*scale)/2)};
}
function pointer(touch,width,height,safeTop,safeBottom){
  const view=viewport(width,height,safeTop,safeBottom),x=(touch.clientX-view.x)/view.scale,y=(touch.clientY-view.y)/view.scale;
  return x>=0&&x<390&&y>=0&&y<844?{x,y}:null;
}
function backdrop(ctx,art,width,height,alpha=1,state=null){
  const picture=art['screen-background']&&(state?.screen==='collection'||state?.screen==='settings'||state?.settingsOpen)?art['screen-background']:art.background,scale=Math.max(width/picture.width,height/picture.height);
  ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(picture,(width-picture.width*scale)/2,(height-picture.height*scale)/2,picture.width*scale,picture.height*scale);ctx.restore();
}
function scrim(ctx,width,height,top,bottom){
  const view=viewport(width,height,top,bottom);
  ctx.fillStyle='rgba(57,42,39,.58)';ctx.fillRect(-view.x/view.scale,-view.y/view.scale,width/view.scale,height/view.scale);
}
function text(ctx,value,x,y,size=18,color='#794d35',width=340){
  ctx.save();ctx.font=`${size}px ${fontFamily}`;ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const valueText=String(value);let m=ctx.measureText(valueText);
  if(m.width>width){size*=width/m.width;ctx.font=`${size}px ${fontFamily}`;m=ctx.measureText(valueText);}
  const offset=m&&Number.isFinite(m.actualBoundingBoxAscent)&&Number.isFinite(m.actualBoundingBoxDescent)?(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2:size*.35;
  ctx.fillText(valueText,x,y+offset);ctx.restore();
}
function panel(ctx,art,x,y,w,h){image(ctx,art,w/h>1.7?'panel-landscape':w/h>1?'panel-card':w/h>.7?'panel-portrait':'panel-tall',x,y,w,h);}
function boardFrame(ctx,art,x,y,size){
  const w=size+30,h=w*art['board-frame'].height/art['board-frame'].width;
  image(ctx,art,'board-frame',x-15,y-(h-size)/2,w,h);
}
function decoration(ctx,art,index,x,y,size){
  if(index==null||index<0||index>2)return;
  const atlas=art['reward-badges'];ctx.drawImage(atlas,index*atlas.width/3,0,atlas.width/3,atlas.height,x-size/2,y-size/2,size,size);
}
function button(ctx,art,x,y,w,h,value,tone='coral',size=20){
  if(BUTTON_LABELS[value]&&art[BUTTON_LABELS[value]]){
    const key=w/h>3.1&&WIDE_BUTTONS[value]?WIDE_BUTTONS[value]:BUTTON_LABELS[value];
    // Preserve the entire generated button, including its baked lettering, ears and shadow.
    const picture=art[key],scale=Math.min(h/picture.height,w/picture.width),dw=picture.width*scale,dh=picture.height*scale;
    ctx.drawImage(picture,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
    return;
  }
  image(ctx,art,w/h<1.5?'tile':`button-${tone}`,x,y,w,h);
  text(ctx,value,x+w/2,y+h/2,size,tone==='cream'?'#794d35':'#fff4df',w*.86);
}
function header(ctx,art,key){
  image(ctx,art,'logo',110,-6,170,85);
  image(ctx,art,`title-${key}`,79,key==='settings'?64:72,232,key==='settings'?50:64);
  image(ctx,art,'back',12,34,46,46);
}
function background(ctx,art){backdrop(ctx,art,390,844);}
function cat(ctx,state,assets,index,x,y,w,h,age=0,celebrate=false){
  const ratio=index<0?2/3:3/4,dh=Math.min(h,w/ratio),dw=dh*ratio;
  drawAdoptedCat(ctx,assets,index,x+(w-dw)/2,y+h-dh,dw,dh,age,celebrate);
}
function wrap(ctx,value,x,y,maxWidth=294,size=17){
  let line='',rows=[];ctx.save();ctx.font=`${size}px ${fontFamily}`;
  for(const ch of String(value)){if(ch==='\n'){rows.push(line);line='';continue;}if(ctx.measureText(line+ch).width>maxWidth&&line){rows.push(line);line='';}line+=ch;}
  if(line)rows.push(line);ctx.restore();rows.forEach((row,i)=>text(ctx,row,x,y+i*(size+10),size,'#875f47',maxWidth));
}
function settings(ctx,state,art){
  if(screenRenderer&&art['settings-shell']){screenRenderer.settings(ctx,state,art,module.exports);return;}
  panel(ctx,art,26,104,338,620);
  for(const [y,name,enabled] of [[130,'震动反馈',state.haptics],[198,'背景音乐',state.musicEnabled],[328,'操作音效',state.sound]]){
    button(ctx,art,48,y,200,50,name,'cream');
    const toggle=art.switches,scale=Math.min(66/toggle.width,34/(toggle.height/2)),w=toggle.width*scale,h=toggle.height/2*scale;
    ctx.drawImage(toggle,0,enabled?0:toggle.height/2,toggle.width,toggle.height/2,300-w/2,y+25-h/2,w,h);
  }
  for(const [y,value] of [[260,state.musicVolume],[390,state.soundVolume]]){
    button(ctx,art,42,y,58,50,'−','cream',24);text(ctx,`音量 ${Math.round(value*100)}%`,195,y+25,18);
    button(ctx,art,290,y,58,50,'+','cream',24);
  }
  button(ctx,art,42,458,306,50,state.musicSingle?'单曲循环':'自动轮播','sage',18);
  text(ctx,state.musicEnabled?'选择喜欢的曲子':'音乐已关闭 · 仍可选择曲子',195,528,14);
  TRACK_NAMES.forEach((name,i)=>{button(ctx,art,42,542+i*54,306,48,name,'cream',17);if(state.musicTrack===i)image(ctx,art,'check',313,554+i*54,23,23);});
}
function render(ctx,state,assets,shared,formatTime){
  const art=assets.art,screen=state.screen;
  if(screenRenderer&&screen==='play'&&state.settingsOpen&&art?.['settings-shell']){screenRenderer.settings(ctx,state,art,module.exports);return true;}
  if(!art||!['opening','levels','dailyCalendar','collection','adoptionReward','result','fail','rank','settings'].includes(screen))return false;
  if(screenRenderer&&screen==='collection'&&art['collection-shell']){screenRenderer.collection(ctx,state,assets,module.exports);return true;}
  if(screenRenderer&&screen==='settings'&&art['settings-shell']){screenRenderer.settings(ctx,state,art,module.exports);return true;}
  const age=Date.now()-(state.homeStartedAt||0),adoption=state.adoption||{selected:-1,claimed:[],completed:0},currentCat=activeCat(state);
  if(screen==='opening'){
    image(ctx,art,'logo',35,100,320,160);
    cat(ctx,state,assets,currentCat,100,190,190,285,age);
    button(ctx,art,70,640,250,58,'轻点进入猫咪小屋','cream',18);
    return true;
  }
  if(screen==='settings'){settings(ctx,state,art);header(ctx,art,'settings');return true;}
  if(screen==='levels'){
    header(ctx,art,'levels');panel(ctx,art,20,136,350,433);
    for(let slot=0;slot<20;slot++){
      const index=state.levelPage*20+slot;if(index>=state.totalLevels)break;
      const x=33+slot%5*67,y=153+Math.floor(slot/5)*83,unlocked=index<=state.unlocked;
      image(ctx,art,unlocked?(index===state.unlocked?'tile-selected':'tile'):'tile-locked',x-2,y-2,60,60);
      text(ctx,index+1,x+28,y+(unlocked?28:9),unlocked?22:12,'#835136',50);
    }
    text(ctx,`第 ${state.levelPage+1} / ${Math.ceil(state.totalLevels/20)} 页`,195,587,17);
    button(ctx,art,33,625,145,65,'上一页','sage');button(ctx,art,212,625,145,65,'下一页');
    text(ctx,'5×5 → 10×10 · 慢慢解开每一格',195,746,15);return true;
  }
  if(screen==='dailyCalendar'){
    header(ctx,art,'calendar');const records=state.dailyRecords||{},count=Object.keys(records).length,today=state.calendarToday;
    panel(ctx,art,22,139,346,441);
    image(ctx,art,'back',34,150,50,44);
    ctx.save();ctx.translate(331,172);ctx.rotate(Math.PI);image(ctx,art,'back',-25,-22,50,44);ctx.restore();
    text(ctx,`${state.calendarMonth.slice(0,4)}年 ${Number(state.calendarMonth.slice(5))}月`,195,174,21);
    ['一','二','三','四','五','六','日'].forEach((day,i)=>text(ctx,day,56+i*46,217,15));
    for(const day of monthDays(state.calendarMonth)){
      image(ctx,art,day.key===state.calendarDate?'tile-selected':'tile',day.x,day.y,44,42,day.key>today?.45:1);
      if(records[day.key]){image(ctx,art,'stamp',day.x+12,day.y+17,20,20);text(ctx,day.day,day.x+22,day.y+11,12);}
      else text(ctx,day.day,day.x+22,day.y+23,15,day.key>today?'#b6a18a':'#794d35');
    }
    const selected=state.calendarDate,time=records[selected];
    text(ctx,`${selected.slice(5).replace('-','月')}日 · ${time?`完成用时 ${formatTime(time)}`:selected===today?'今天还没盖章':'当天未完成'}`,195,548,15);
    text(ctx,`累计完成 ${count} 天 · 点击奖励佩戴`,195,597,15);
    REWARDS.forEach((reward,i)=>{
      const unlocked=count>=reward.days,x=34+i*110;
      panel(ctx,art,x,612,102,64);
      decoration(ctx,art,i,x+22,633,18);text(ctx,reward.name,x+61,633,12,unlocked?'#794d35':'#ae9781',76);
      text(ctx,unlocked?(state.dailyDecoration===i?'已佩戴':'已解锁'):`${count}/${reward.days}天`,x+51,655,12,'#96755c',94);
    });
    const mode=calendarPlayMode(state);
    const ctaLabel=state.dailyAdPending?'广告加载中…':mode==='makeup'?'看广告补打这一天':records[today]?'查看今日成绩':'开始今日挑战';
    button(ctx,art,42,710,306,64,ctaLabel,mode==='makeup'?'sage':'coral',18);
    if(state.toast)text(ctx,state.toast,195,807,13,'#b55d45');
    else if(selected===today&&records[today])button(ctx,art,78,788,234,40,state.dailyAdPending?'广告加载中…':'看广告重刷今日用时','cream',14);
    else text(ctx,'漏一天也没关系，印章和奖励都会留下',195,807,13);
    return true;
  }
  if(screen==='collection'){
    header(ctx,art,'collection');
    CATS.forEach((entry,index)=>{
      const x=24+index%2*176,y=132+Math.floor(index/2)*145;
      const ready=adoption.completed>=entry.level,claimed=adoption.claimed.includes(index);
      const isTrial=Boolean(state.catTrial?.id===index&&state.catTrial.remaining>0&&!claimed);
      image(ctx,art,'panel-card',x,y,166,132,ready||isTrial?1:.72);
      if(adoption.selected===index||isTrial)image(ctx,art,'check',x+144,y+8,16,16);
      ctx.save();ctx.globalAlpha=ready||isTrial?1:.30;cat(ctx,state,assets,index,x+3,y+8,83,111,0);ctx.restore();
      text(ctx,entry.name,x+124,y+31,19);text(ctx,`${entry.level}关`,x+124,y+55,12);
      button(ctx,art,x+86,y+77,72,33,claimed?(adoption.selected===index?'陪伴中':'换上它'):ready?'领取':(isTrial?`试用${state.catTrial.remaining}局`:'未解锁'),ready&&!claimed?'coral':'cream',12);
    });
    button(ctx,art,45,735,300,49,'让小墨陪伴','cream',18);
    text(ctx,state.collectionMessage||'轻点已领养的猫咪，切换首页伙伴',195,816,13);return true;
  }
  if(screen==='adoptionReward'){
    image(ctx,art,'logo',110,-6,170,85);image(ctx,art,'title-reward',35,76,320,140);
    const entry=CATS[state.rewardCat],elapsed=state.rewardLoading?0:Date.now()-state.rewardStartedAt;
    image(ctx,art,'celebration',30,205,330,330,.65+.2*Math.sin(elapsed/300));
    cat(ctx,state,assets,state.rewardCat,82,200,226,302,elapsed,!state.rewardLoading);
    text(ctx,entry.name,195,552,28);text(ctx,`第 ${entry.level} 关 · 章节奖励`,195,586,17);
    button(ctx,art,48,625,294,62,'带它回首页');button(ctx,art,48,710,294,53,'分享新伙伴','cream',18);
    text(ctx,state.rewardLoading?'伙伴正在准备登场…':state.rewardLoadFailed?'动作加载未完成 · 点此重试':'重播动作',195,805,14);return true;
  }
  if(screen==='result'){
    panel(ctx,art,21,90,348,455);image(ctx,art,'logo',110,-6,170,85);image(ctx,art,'title-result',35,80,320,116);
    const elapsed=Date.now()-(state.fx?.at||0),index=currentCat;
    image(ctx,art,'celebration',55,189,280,240,.7+.2*Math.sin(elapsed/350));
    cat(ctx,state,assets,index,110,193,170,230,elapsed,true);
    text(ctx,`${index<0?'小墨':CATS[index].name}陪你过关啦`,195,448,23);
    text(ctx,`用时 ${formatTime(state.elapsed)}`,195,483,24);
    text(ctx,state.daily?`${state.dailyDate||''} 挑战已完成`:`本关最快 ${formatTime(state.bestTime||state.elapsed)}`,195,517,15);
    button(ctx,art,48,548,294,70,state.daily?'查看好友榜':state.rewardPending>=0?`领取新伙伴 · ${CATS[state.rewardPending].name}`:state.level+1<state.totalLevels?'下一关':'全部通关',state.daily?'sage':'coral',19);
    button(ctx,art,48,638,140,70,'返回首页','cream',17);button(ctx,art,202,638,140,70,'分享挑战','cream',17);
    if(state.daily)button(ctx,art,48,738,294,56,'查看猫爪日历','sage',18);return true;
  }
  if(screen==='fail'){
    panel(ctx,art,21,90,348,455);image(ctx,art,'logo',110,-6,170,85);image(ctx,art,'title-fail',35,80,320,116);
    cat(ctx,state,assets,currentCat,110,190,170,230,age);
    const maxRevives=state.maxRevives||1,reviveCount=state.reviveCount||0;
    text(ctx,'小鱼干用完啦',195,434,26);
    text(ctx,state.reviveUsed?'再试一次，猫咪等着你':'看完广告恢复 1 条小鱼干',195,474,17);
    if(!state.reviveUsed){
      text(ctx,maxRevives>1?`保留当前棋盘 · 本关还可复活 ${maxRevives-reviveCount} 次`:'保留当前棋盘 · 每局限一次',195,505,13);
      button(ctx,art,48,548,294,65,state.reviveAdPending?'广告加载中…':'看广告继续','sage');
      button(ctx,art,48,635,140,58,'重试本关','cream',17);button(ctx,art,202,635,140,58,'返回首页','cream',17);
    }else{button(ctx,art,48,548,294,65,'重试本关');button(ctx,art,48,640,294,58,'返回首页','cream');}
    if(state.toast)text(ctx,state.toast,195,814,14,'#b55d45');return true;
  }
  if(screen==='rank'){
    header(ctx,art,'rank');panel(ctx,art,20,135,350,555);
    if(state.rankTime)text(ctx,`我的今日用时 ${formatTime(state.rankTime)}`,195,702,14);
    if(state.rankReady&&shared&&state.rankStatus==='reading'){
      ctx.drawImage(shared,0,0,shared.width||720,shared.height||1120,55,163,280,280*1120/720);
    }else{image(ctx,art,'stamp',160,220,70,70);wrap(ctx,state.rankMessage||'好友榜暂不可用，请在微信中重试',195,330);}
    button(ctx,art,25,730,160,62,state.rankStatus==='denied'?'打开设置':'重试','cream',18);
    button(ctx,art,205,730,160,62,'返回首页','sage',18);return true;
  }
  return false;
}
function playHeader(ctx,state,assets,formatTime){
  const art=assets.art;
  image(ctx,art,'back',10,28,43,43);image(ctx,art,'logo',105,-2,180,90);
  image(ctx,art,'play-label',109,80,172,40);text(ctx,state.daily?'今日挑战':`第 ${state.level+1} 关`,195,100,18,'#fff3df');
  image(ctx,art,'info-strip',20,124,350,50);text(ctx,`用时 ${formatTime(state.elapsed)}`,98,149,16);
  for(const [index,value,center] of [[0,`${Math.max(0,3-state.errors)}/3`,195],[1,`${state.cats.size}/${state.board.size}`,292]]){
    const icon=assets.playStats;ctx.save();ctx.font=`18px ${fontFamily}`;const width=ctx.measureText(value).width;
    const left=center-(26+7+width)/2;
    ctx.drawImage(icon,index*icon.width/2,0,icon.width/2,icon.height,left,136,26,26);
    text(ctx,value,left+33+width/2,149,18);ctx.restore();
  }
}
function hint(ctx,step,assets){
  const art=assets.art;image(ctx,art,'button-cream',13,175,364,76);
  text(ctx,step.title,168,195,14,'#80513f',274);text(ctx,'收起',347,195,12);
  step.lines.forEach((line,i)=>text(ctx,line,195,217+i*17,12,'#80513f',330));
}
function tutorial(ctx,state,art){
  if(screenRenderer&&art['tutorial-step-0']){screenRenderer.tutorial(ctx,state,art,module.exports);return;}
  const step=state.tutorialStep;
  panel(ctx,art,27,565,336,165);
  text(ctx,step===0?'欢迎来到喵了个占':step===1?'先做一个排除标记':'再放进一只猫',195,620,21);
  text(ctx,step===0?'每行、每列、每个颜色都只能有一只猫':step===1?'轻点发光的格子，画上 ×':'点发光的格子放猫（正式游戏双击）',195,647,13,'#8a7168',306);
  if(step===0)button(ctx,art,91,655,208,40,'开始练习','sage');
}
function rules(ctx,art){if(screenRenderer&&art['rules-v2'])screenRenderer.rules(ctx,art,module.exports);else image(ctx,art,'rules',20,180,350,116);}
function settingsAction(x,y){return screenRenderer?screenRenderer.settingsAction(x,y):null;}
function collectionTap(x,y,state,actions){if(screenRenderer)screenRenderer.collectionTap(x,y,state,actions);}
function tools(ctx,state,assets,y,hintLabel){
  const art=assets.art['play-tools-labeled'];
  for(const [i,x] of [[0,24],[1,142],[2,260]]){
    if(i===1&&!state.hintsEnabled)continue;
    if(i===1&&hintLabel!=='提示'){toolButton(ctx,null,null,x,y,'hint',hintLabel,true,assets.playTools,fontFamily);continue;}
    const anchor=[79.5,72,63][i]/144;
    ctx.drawImage(art,i*art.width/3,0,art.width/3,art.height,x+53-102*anchor,y-6,102,102);
  }
}
module.exports={FILES,load,render,panel,button,image,text,settings,setFont,playHeader,hint,decoration,tools,tutorial,rules,viewport,pointer,backdrop,boardFrame,scrim,useScreens,settingsAction,collectionTap,font:()=>fontFamily};
