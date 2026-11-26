const fs=require('node:fs'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process'),{once}=require('node:events');
const {createCanvas,loadImage,GlobalFonts}=require('C:/Users/TianXuFeng/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const {render}=require('../src/render'),skin=require('../ui-art/skin'),screens=require('../screen-art/screens');
const puzzles=require('../src/puzzles');
const root=path.resolve(__dirname,'..'),out=path.join(root,'work/宣传视频/20261105'),temp=path.join(root,'work/宣传视频/.render-20261105');
const W=1080,H=1920,FPS=30,DURATION=25,BASE=1793836800000;
const starts=[0,3,6,12,16,20],names=['小墨搬新家','界面焕新','逻辑解谜','伙伴到家','每日挑战','一起开玩'];
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-clamp(x))**3;
const frame=createCanvas(W,H),ctx=frame.getContext('2d'),game=createCanvas(780,1688),gc=game.getContext('2d');
const proofTimes=[.7,2,4.25,5.3,7.5,10.5,13.8,18.7,22.5];
let assets,clock=BASE;
function cover(image,x,y,w,h,zoom=1){
  const s=Math.max(w/image.width,h/image.height)*zoom,dw=image.width*s,dh=image.height*s;
  ctx.drawImage(image,x+(w-dw)/2,y+(h-dh)/2,dw,dh);
}
function picture(key,x,y,w,h,alpha=1){skin.image(ctx,assets.art,key,x,y,w,h,alpha);}
function type(value,x,y,size=64,color='#805039',width=920){
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${size}px RoundedUI, PromoCJK`;
  const m=ctx.measureText(value);if(m.width>width)ctx.font=`bold ${size*width/m.width}px RoundedUI, PromoCJK`;
  ctx.fillStyle=color;ctx.fillText(value,x,y);ctx.restore();
}
function headline(value,y,size=94,alpha=1){
  ctx.save();ctx.globalAlpha*=alpha;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.font=`bold ${size}px PromoCJK`;const m=ctx.measureText(value);
  if(m.width>900)ctx.font=`bold ${size*900/m.width}px PromoCJK`;
  ctx.strokeStyle='#fff3db';ctx.lineWidth=9;ctx.shadowColor='rgba(103,53,28,.20)';ctx.shadowBlur=12;ctx.shadowOffsetY=6;
  ctx.strokeText(value,510,y);ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  const ink=ctx.createLinearGradient(0,y-size/2,0,y+size/2);ink.addColorStop(0,'#a15d3c');ink.addColorStop(1,'#743f29');
  ctx.fillStyle=ink;ctx.fillText(value,510,y);ctx.restore();
}
function badge(value,y,width=800,size=36){picture('button-cream',510-width/2,y-44,width,88);type(value,510,y,size,'#825239',width*.86);}
function background(t){
  ctx.fillStyle='#fae6d0';ctx.fillRect(0,0,W,H);cover(assets.art['screen-background'],0,0,W,H,1.04+Math.sin(t*.12)*.018);
  ctx.fillStyle='rgba(255,240,217,.36)';ctx.fillRect(0,0,W,H);
  const g=ctx.createLinearGradient(0,0,0,650);g.addColorStop(0,'rgba(255,241,219,.92)');g.addColorStop(1,'rgba(255,241,219,0)');ctx.fillStyle=g;ctx.fillRect(0,0,W,650);
  const bottom=ctx.createLinearGradient(0,1470,0,H);bottom.addColorStop(0,'rgba(255,239,213,0)');bottom.addColorStop(1,'rgba(255,239,213,.92)');ctx.fillStyle=bottom;ctx.fillRect(0,1470,W,450);
}
function state(screen,t,extra={}){
  return {screen,unlocked:25,totalLevels:160,level:0,levelPage:1,homeStartedAt:BASE,adoption:{selected:-1,claimed:[0,1,2,3],completed:80},musicEnabled:true,musicVolume:.4,sound:true,soundVolume:.7,haptics:true,musicMode:'list',musicTrack:1,elapsed:Math.floor(t*1000),errors:0,error:-1,tutorialStep:-1,hintsEnabled:true,calendarMonth:'2026-11',calendarToday:'2026-11-05',calendarMin:'2026-01',calendarDate:'2026-11-05',dailyRecords:{'2026-11-02':42000,'2026-11-03':57000,'2026-11-04':39000},dailyDecoration:0,...extra};
}
function gameImage(screen,t,extra={}){
  render(gc,state(screen,t,extra),780,1688,null,assets,0,0);return game;
}
function crop(image,sx,sy,sw,sh,x,y,w,h){ctx.drawImage(image,sx*2,sy*2,sw*2,sh*2,x,y,w,h);}
function fullPage(screen,t,x=200,y=390,w=620,extra={}){
  const image=gameImage(screen,t,extra);ctx.save();ctx.shadowColor='rgba(98,56,29,.16)';ctx.shadowBlur=30;ctx.shadowOffsetY=18;
  ctx.drawImage(image,x,y,w,w*844/390);ctx.restore();
}
function sparkle(t,x=510,y=1100){
  for(let i=0;i<20;i++){
    const phase=(t*.25+i*.618)%1,a=i*2.399,r=140+phase*440;
    ctx.save();ctx.globalAlpha*=Math.sin(phase*Math.PI)*.65;ctx.translate(x+Math.cos(a)*r,y+Math.sin(a)*r*.65);ctx.rotate(a+t*.1);
    ctx.fillStyle=['#f3c46f','#fff7d8','#d79070','#a8ba6b'][i%4];const size=5+i%3*3;
    ctx.beginPath();ctx.moveTo(0,-size);ctx.quadraticCurveTo(size*.2,-size*.2,size,0);ctx.quadraticCurveTo(size*.2,size*.2,0,size);ctx.quadraticCurveTo(-size*.2,size*.2,-size,0);ctx.quadraticCurveTo(-size*.2,-size*.2,0,-size);ctx.fill();ctx.restore();
  }
}
function tap(t,at,x,y){
  const age=t-at;if(age<-.18||age>.6)return;const p=clamp((age+.18)/.78);
  ctx.save();ctx.globalAlpha*=Math.sin(Math.PI*p);ctx.strokeStyle='#fff5cd';ctx.lineWidth=7*(1-p)+2;
  ctx.beginPath();ctx.arc(x,y,30+p*65,0,Math.PI*2);ctx.stroke();picture('stamp',x-27,y-27,54,54);ctx.restore();
}
function opening(t){
  const local=t;badge('喵了个占 · 奶油风大更新',140,820,35);
  const pop=ease(local/.55);ctx.save();ctx.translate(0,(1-pop)*30);headline('小墨，',260,104,pop);headline('搬新家啦！',375,112,pop);ctx.restore();
  const image=gameImage('home',t,{homePet:{index:-1,at:BASE+750,count:1,text:''}});
  const zoom=1+ease(local/3)*.035;ctx.save();ctx.translate(510,1030);ctx.scale(zoom,zoom);ctx.translate(-510,-1030);
  crop(image,0,162,390,416,35,480,960,1024);ctx.restore();
  badge('圆润奶油字 · 暖阳猫屋',1590,850,36);sparkle(t,510,1040);
}
function upgrade(t){
  const local=t-3;badge('从首页，到每个细节',115,760,35);headline('可爱，全面升级',245,90);
  const pages=['home','collection','settings'],labels=['首页焕新','图鉴焕新','设置焕新'];
  const phase=Math.min(2,Math.floor(local)),p=local-phase;
  const entrance=phase?ease(p/.23):1,x=200+(1-entrance)*680;
  if(phase&&p<.23)fullPage(pages[phase-1],t,200-entrance*680,390,620);
  fullPage(pages[phase],t,x,390,620);badge(labels[phase],1710,550,38);
}
const playEvents=[{at:6.5,type:'mark',index:0},{at:7,type:'mark',index:3},{at:7.6,type:'cat',index:1},{at:9,type:'cat',index:15},{at:10.4,type:'cat',index:23}];
function gameplay(t){
  badge('160关逻辑挑战',115,660,40);headline('把猫咪',235,104);headline('放对位置',350,104);
  const board=puzzles[0],cats=new Set(board.givens),marks=new Set(),placeAnimations=new Map(),markAnimations=new Map();
  for(const event of playEvents)if(t>=event.at){if(event.type==='cat'){cats.add(event.index);placeAnimations.set(event.index,BASE+event.at*1000);}else{marks.add(event.index);markAnimations.set(event.index,BASE+event.at*1000);}}
  const image=gameImage('play',t,{board,cats,marks,placeAnimations,markAnimations,boardStartedAt:BASE+6000,elapsed:42000+(t-6)*1000});
  crop(image,20,122,350,54,55,430,900,139);crop(image,24,302,342,342,55,608,900,900);
  for(const event of playEvents){const col=event.index%5,row=Math.floor(event.index/5);tap(t,event.at,55+(40+col*62+31-24)*900/342,608+(320+row*62+31-302)*900/342);}
  if(t<10.8){type('同色一只 · 行列各一只 · 猫咪不相邻',510,1600,36,'#805039',900);}
  else{badge('解开了！喵～',1600,660,50);sparkle((t-10.8)*3,510,1080);}
}
function adoption(t){
  badge('每完成20关',115,650,42);headline('接一位新伙伴回家',250,82);
  fullPage('adoptionReward',t,200,380,620,{rewardCat:0,rewardStartedAt:BASE+12000,rewardLoading:false,adoption:{selected:0,claimed:[0],completed:20}});
  sparkle(t-12,510,960);
}
function daily(t){
  badge('猫爪日历 · 每日同题',115,770,36);headline('每天一道题',235,102);headline('攒一点小成就',347,82);
  const records={'2026-11-02':42000,'2026-11-03':57000,'2026-11-04':39000};if(t>=18.2)records['2026-11-05']=42000;
  const image=gameImage('dailyCalendar',t,{dailyRecords:records});crop(image,0,138,390,640,105,445,810,1329);
  const day=require('../src/dailyCalendar').monthDays('2026-11').find(d=>d.day===5);
  tap(t,18.2,105+(day.x+22)*810/390,445+(day.y+27-138)*810/390);
}
function ending(t){
  const local=t-20;picture('logo',120,125,780,375);
  const image=gameImage('home',t,{homePet:{index:-1,at:BASE+21200,count:1,text:''}});
  crop(image,0,162,390,416,35,480,960,1024);sparkle(local,510,1080);
  headline('新家已备好',1505,94);headline('就差你来啦',1610,94);
  type('一只猫，一格好心情',510,1740,40,'#85533b',840);
}
const scenes=[opening,upgrade,gameplay,adoption,daily,ending];
function draw(t){
  clock=BASE+t*1000;let index=starts.findLastIndex(start=>t>=start);if(index<0)index=0;
  background(t);const age=t-starts[index];
  if(index>0&&age<.3){ctx.save();ctx.globalAlpha=1-ease(age/.3);scenes[index-1](starts[index]-.001);ctx.restore();}
  ctx.save();ctx.globalAlpha=index>0&&age<.3?ease(age/.3):1;scenes[index](t);ctx.restore();
  if(t>24.65){ctx.save();ctx.globalAlpha=clamp((t-24.65)/.35)*.1;ctx.fillStyle='#fff0d8';ctx.fillRect(0,0,W,H);ctx.restore();}
}
async function load(){
  GlobalFonts.registerFromPath('C:/Windows/Fonts/msyhbd.ttc','PromoCJK');GlobalFonts.registerFromPath(path.join(root,'ui-art/rounded.ttf'),'RoundedUI');skin.setFont('RoundedUI, PromoCJK');
  assets={art:{},skin};
  for(const file of skin.FILES)assets.art[file.split('.')[0]]=await loadImage(path.join(root,'ui-art',file));
  for(const file of screens.FILES)assets.art[file.split('.')[0]]=await loadImage(path.join(root,'screen-art',file));
  skin.useScreens(screens);
  for(const [key,file] of Object.entries({catIdle:'cat-idle.png',catHappy:'cat-happy.png',catIdleSheet:'cat-idle-sheet.png',catHappySheet:'cat-happy-sheet.png',catFace:'cat-face.png',catFaceHappy:'cat-face-happy.png',catFaceSheet:'cat-face-sheet.png',adoptionIdle:'adoption-idle.png',adoptionHappy:'adoption-happy.png'}))assets[key]=await loadImage(path.join(root,'assets',file));
  assets.landing0=await loadImage(path.join(root,'cat-motion/orange.png'));
  Object.assign(assets,{homeScene:assets.art.background,homeLogo:assets.art.logo,homeButtons:assets.art['home-buttons'],playTools:assets.art['play-tools'],playStats:assets.art['play-stats']});
}
function encodeAudio(video,target){
  const sources=[path.join(root,'audio/sunny-paws.mp3')],tracks=[];
  const cues=[['tap.wav',3],['tap-2.wav',4],['tap-3.wav',5],...playEvents.map((e,i)=>[e.type==='cat'?`place${i%3?'-'+(i%3+1):''}.wav`:'mark.wav',e.at]),['win.wav',11.05],['tap.wav',12],['clear.wav',18.2],['tap.wav',20]];
  for(const [file,time] of cues)sources.push(path.join(root,'audio',file));
  const args=['-y','-loglevel','error','-i',video];for(const source of sources)args.push('-i',source);
  const filters=['[1:a]atrim=0:25,asetpts=PTS-STARTPTS,volume=0.72,afade=t=in:d=0.35,afade=t=out:st=23.9:d=1.1[music]'];tracks.push('[music]');
  for(let i=0;i<cues.length;i++){const delay=Math.round(cues[i][1]*1000);filters.push(`[${i+2}:a]adelay=${delay}:all=1,volume=0.8[cue${i}]`);tracks.push(`[cue${i}]`);}
  filters.push(`${tracks.join('')}amix=inputs=${tracks.length}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=9,aresample=48000[a]`);
  args.push('-filter_complex',filters.join(';'),'-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-ar','48000','-t','25','-movflags','+faststart','-metadata','title=喵了个占 · 奶油风焕新',target);
  execFileSync('ffmpeg',args,{stdio:'inherit'});
}
async function main(){try{
  fs.mkdirSync(out,{recursive:true});fs.mkdirSync(temp,{recursive:true});await load();
  const realNow=Date.now;Date.now=()=>clock;
  for(let i=0;i<proofTimes.length;i++){draw(proofTimes[i]);fs.writeFileSync(path.join(temp,`proof-${i}.jpg`),frame.toBuffer('image/jpeg',90));}
  draw(22.5);fs.writeFileSync(path.join(out,'喵了个占-焕新宣传-抖音封面.jpg'),frame.toBuffer('image/jpeg',96));
  const proof=createCanvas(1080,1920),pc=proof.getContext('2d');
  for(let i=0;i<proofTimes.length;i++)pc.drawImage(await loadImage(path.join(temp,`proof-${i}.jpg`)),i%3*360,Math.floor(i/3)*640,360,640);
  fs.writeFileSync(path.join(temp,'storyboard.jpg'),proof.toBuffer('image/jpeg',90));
  if(process.argv.includes('--preview')){Date.now=realNow;console.log(path.join(temp,'storyboard.jpg'));return;}
  const silent=path.join(temp,'silent.mp4'),child=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',String(FPS),'-i','pipe:0','-an','-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-threads','4','-movflags','+faststart',silent],{stdio:['pipe','inherit','inherit']});
  child.stdin.on('error',()=>{});const ended=once(child,'close');let nextReport=0;
  for(let f=0;f<DURATION*FPS;f++){
    draw(f/FPS);if(!child.stdin.write(frame.data()))await once(child.stdin,'drain');
    if(f>=nextReport){console.log(`render ${(f/FPS).toFixed(1)}/${DURATION}s · ${names[starts.findLastIndex(start=>f/FPS>=start)]}`);nextReport+=90;}
  }
  child.stdin.end();const [code]=await ended;Date.now=realNow;if(code!==0)throw Error('Video encoding failed: '+code);
  const target=path.join(out,'喵了个占-奶油风焕新-抖音竖版-1080x1920.mp4');encodeAudio(silent,target);
  fs.writeFileSync(path.join(out,'抖音发布文案.txt'),'标题：小墨搬新家啦！这次的奶油风更新，你打几分？\n\n这次给《喵了个占》认真换了个新家🐾\n圆润奶油字、暖阳猫屋，还有会陪你闯关的小猫咪。\n把猫咪放对位置，每完成20关，接一位新伙伴回家。\n每天一道题，给自己一点小成就。\n\n你最喜欢这次更新的哪个细节？\n\n#喵了个占 #独立游戏 #游戏开发日常 #休闲益智 #治愈系游戏\n\n成片：25秒，1080×1920，30fps；字幕已入画。\n配乐：项目自制 sunny-paws；音效：项目自制 tap/mark/place/win/clear。\n界面与猫咪动画：来自当前项目实际渲染。棋盘为实际题库第1关，演示落点与正确解一致。\n视频采用配乐、音效与字卡，无旁白。\n');
  console.log(target);
}catch(error){console.error(error);process.exitCode=1;}}
main();
