const { pendingCat, activeCat } = require('./adoption');
const { drawAdoptedCat } = require('./adoptionRender');
const { companionPose } = require('./catCompanion');
const { drawDailyDecoration } = require('./dailyCalendar');
const {icon,wordmark,homeScene}=require('./uiDecor');

function homeLayout(height = 844) {
  const primary = { x: 42, y: height - 246, w: 306, h: 64 };
  return {
    primary,
    daily: { x: 42, y: height - 151, w: 147, h: 54 },
    collection: { x: 201, y: height - 151, w: 147, h: 54 },
    levels: { x: 30, y: height - 76, w: 102, h: 54 },
    rank: { x: 144, y: height - 76, w: 102, h: 54 },
    more: { x: 258, y: height - 76, w: 102, h: 54 },
    goal: { x: 42, y: primary.y - 51, w: 306, h: 44 },
    share: { x: 214, y: height - 207, w: 142, h: 50 },
    settings: { x: 214, y: height - 151, w: 142, h: 50 },
    hero: { x: 72, y: 150, w: 246, h: Math.max(140, primary.y - 70 - 150) },
    nameY: primary.y - 61
  };
}
function homeAction(x,y,height,menuOpen) {
  const layout=homeLayout(height);
  const contains=r=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
  if(menuOpen)return ['share','settings'].find(key=>contains(layout[key])) || 'dismiss';
  // The illustrated primary button extends slightly below its original rectangle.
  if(contains({...layout.primary,h:layout.primary.h+12}))return 'primary';
  return ['daily','collection','levels','rank','more','hero'].find(key=>contains(layout[key])) || null;
}
function fitHomeCat(index,box) {
  const ratio=index<0?2/3:3/4;
  const height=Math.min(box.h,360,box.w/ratio),width=height*ratio;
  return {x:box.x+(box.w-width)/2,y:box.y+box.h-height,w:width,h:height};
}
function buttonEars(ctx,x,y,w,outer,inner) {
  for(const side of [-1,1]){
    const cx=x+w/2+side*w*.29;
    ctx.fillStyle=outer;ctx.beginPath();ctx.moveTo(cx-side*15,y+8);
    ctx.quadraticCurveTo(cx-side*10,y-15,cx-side*3,y-12);
    ctx.quadraticCurveTo(cx+side*7,y-9,cx+side*16,y+8);ctx.closePath();ctx.fill();
    ctx.fillStyle=inner;ctx.beginPath();ctx.moveTo(cx-side*8,y+5);
    ctx.quadraticCurveTo(cx-side*4,y-7,cx,y-6);
    ctx.quadraticCurveTo(cx+side*5,y-4,cx+side*9,y+5);ctx.closePath();ctx.fill();
  }
}
function renderHome(ctx,state,assets,ui,height) {
  const {label,round,heroCat}=ui,layout=homeLayout(height);
  const adoption=state.adoption||{selected:-1,claimed:[],completed:0};
  const selectedCat=activeCat(state);
  const pending=pendingCat(adoption);
  const pose=companionPose(state,Date.now());
  const box=fitHomeCat(selectedCat,layout.hero);
  if(assets.homeScene){
    // Align the cushion to the companion's feet across different screen heights.
    const sceneHeight=Math.max(height,(box.y+box.h+80)/.56);
    ctx.drawImage(assets.homeScene,0,box.y+box.h-sceneHeight*.56,390,sceneHeight);
    const fadeEnd=box.y+box.h+sceneHeight*.44,fadeStart=fadeEnd-90;
    const fade=ctx.createLinearGradient(0,fadeStart,0,fadeEnd);
    fade.addColorStop(0,'rgba(250,245,238,0)');fade.addColorStop(1,'#faf5ee');
    ctx.fillStyle=fade;ctx.fillRect(0,fadeStart,390,Math.max(90,height-fadeStart));
    ctx.fillStyle='rgba(103,68,40,.12)';ctx.beginPath();ctx.ellipse(195,box.y+box.h-2,box.w*.29,6,0,0,Math.PI*2);ctx.fill();
  }
  if(assets.homeLogo)ctx.drawImage(assets.homeLogo,35,0,320,160);
  else wordmark(ctx,label);
  if(pose.text){
    if(assets.skin){assets.skin.image(ctx,assets.art,'button-cream',67,106,256,34);assets.skin.text(ctx,pose.text,195,123,15);}else{round(ctx,67,106,256,34,15,'#fffdf8');label(ctx,pose.text,195,129,15,'#80513f','center');}
  }
  if(!assets.homeScene)homeScene(ctx,box,round);
  ctx.save();ctx.translate(195,box.y+box.h);ctx.rotate(pose.rotation);ctx.scale(pose.scaleX,pose.scaleY);ctx.translate(-195,-box.y-box.h);
  if(!drawAdoptedCat(ctx,assets,selectedCat,box.x,box.y,box.w,box.h,pose.active?pose.age:Date.now()-(state.homeStartedAt||0),pose.active))heroCat(ctx,195,box.y+box.h*.5,box.w/200,pose.active);
  ctx.restore();
  if(assets.skin)assets.skin.decoration(ctx,assets.art,state.dailyDecoration,306,layout.nameY-35,32);
  else drawDailyDecoration(ctx,state.dailyDecoration,306,layout.nameY-35,32);
  const p=layout.primary;
  if(assets.homeButtons){
    // Draw each strip separately so artwork and the existing touch targets stay aligned.
    const image=assets.homeButtons,w=image.width,h=image.height;
    const strips=[[0,385/887,p.y-14],[385/887,670/887,layout.daily.y-12],[670/887,1,height-83]];
    for(const [start,end,y] of strips){
      const sourceHeight=h*(end-start);
      ctx.drawImage(image,0,h*start,w,sourceHeight,0,y,390,390*sourceHeight/w);
    }
  }else{
  buttonEars(ctx,p.x,p.y,p.w,'#fff1d7','#e99a80');
  round(ctx,p.x-2,p.y+3,p.w+4,p.h+2,31,'#e4b391');
  round(ctx,p.x-2,p.y-2,p.w+4,p.h+2,31,'#fff1d7');
  round(ctx,p.x,p.y,p.w,p.h-2,29,'#d77e65');
  ctx.fillStyle='#fff1d7';ctx.beginPath();ctx.ellipse(104,p.y+31,6,5,0,0,Math.PI*2);for(const [dx,dy] of [[-7,-8],[-2,-11],[3,-11],[8,-8]]){ctx.moveTo(104+dx+2,p.y+31+dy);ctx.arc(104+dx,p.y+31+dy,2,0,Math.PI*2);}ctx.fill();
  label(ctx,'继续闯关',195,p.y+29,23,'#fff6e5','center','bold');
  label(ctx,`第 ${Math.min(state.unlocked+1,state.totalLevels)} 关`,195,p.y+51,13,'#fff6e5','center');
  for(const [key,text] of [['daily','今日挑战'],['collection','猫咪图鉴']]){
    const r=layout[key];buttonEars(ctx,r.x,r.y,r.w,'#fff2d9',key==='daily'?'#b8c994':'#eaa68e');
    round(ctx,r.x,r.y+3,r.w,r.h,22,'#c6b796');round(ctx,r.x,r.y,r.w,r.h,22,'#fff3dc');
    round(ctx,r.x+2,r.y+2,r.w-4,r.h-4,20,'#ced8b1');round(ctx,r.x+4,r.y+3,r.w-8,r.h-8,18,'#fff0d7');
    icon(ctx,key,r.x+25,r.y+27,20,'#79503b');label(ctx,text,r.x+88,r.y+33,17,'#79503b','center','bold');
  }
  round(ctx,24,height-83,342,65,24,'#fffaf3');
  for(const [key,text] of [['levels','选关'],['rank','好友榜'],['more','更多']]){
    const r=layout[key];icon(ctx,key,r.x+24,r.y+27,20);label(ctx,text,r.x+67,r.y+33,14,'#765d50','center');
  }
  }
  if(pending>=0){ctx.fillStyle='#da8267';ctx.beginPath();ctx.arc(330,layout.collection.y+12,4,0,Math.PI*2);ctx.fill();}
  if(state.homeMenuOpen){
    ctx.fillStyle='rgba(64,44,34,.12)';ctx.fillRect(0,0,390,height);
    if(assets.skin)assets.skin.panel(ctx,assets.art,206,height-218,158,125);else round(ctx,206,height-218,158,125,20,'#fffdf8');
    for(const [key,text] of [['share','分享游戏'],['settings','设置']]){
      const r=layout[key];if(assets.skin)assets.skin.button(ctx,assets.art,r.x,r.y,r.w,r.h,text,'cream',16);else label(ctx,text,r.x+r.w/2,r.y+31,17,'#6c4c43','center');
    }
  }
}
module.exports={homeLayout,homeAction,fitHomeCat,renderHome};
