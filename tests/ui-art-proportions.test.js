const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const skin=require('../ui-art/skin'),{render}=require('../src/render'),puzzles=require('../src/puzzles');

function artwork(){
  return Object.fromEntries(skin.FILES.map(file=>{
    const data=fs.readFileSync(path.join(__dirname,'../ui-art',file));
    const [width,height]=file.endsWith('.png')?[data.readUInt32BE(16),data.readUInt32BE(20)]:[600,1297];
    return[file.split('.')[0],{width,height,file}];
  }));
}
function drawing(){
  const images=[],scales=[];
  const ctx=new Proxy({globalAlpha:1,drawImage:(...args)=>images.push(args),scale:(x,y)=>scales.push([x,y]),measureText:value=>({width:String(value).length*12}),createLinearGradient:()=>({addColorStop(){}})},
    {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  return{ctx,images,scales};
}
function checkRatio(args){
  const picture=args[0];if(!picture.file)return;
  const [sw,sh,dw,dh]=args.length===9?[args[3],args[4],args[7],args[8]]:[picture.width,picture.height,args[3],args[4]];
  assert.ok(Math.abs(dw/sw-dh/sh)<1e-9,`${picture.file} was stretched: ${sw}×${sh} → ${dw}×${dh}`);
}

test('secondary page scaling and touch coordinates use the same uniform viewport',()=>{
  for(const [width,height,top,bottom] of [[320,568,20,0],[390,844,59,34],[430,932,59,34],[768,1024,24,20]]){
    const view=skin.viewport(width,height,top,bottom);
    assert.ok(view.x>=0&&view.y>=top);assert.ok(view.y+844*view.scale<=height-bottom+1e-9);
    for(const [x,y] of [[28,55],[195,155],[33,320],[195,580],[118,670],[300,790]]){
      const actual=skin.pointer({clientX:view.x+x*view.scale,clientY:view.y+y*view.scale},width,height,top,bottom);
      assert.ok(Math.abs(actual.x-x)<1e-9&&Math.abs(actual.y-y)<1e-9);
    }
    assert.equal(skin.pointer({clientX:width/2,clientY:top-1},width,height,top,bottom),null);
  }
});

test('every static asset keeps its source aspect ratio on actual page renders',()=>{
  const art=artwork(),assets={skin,art,homeScene:art.background,playStats:art['play-stats'],playTools:art['play-tools'],catIdle:{width:500,height:750},catHappy:{width:500,height:750},adoptionIdle:{width:1536,height:1024},adoptionHappy:{width:1536,height:1024}};
  const board=puzzles[0],basic={adoption:{selected:0,claimed:[0,1],completed:40},totalLevels:160,unlocked:25,levelPage:1,level:19,elapsed:42000,rewardCat:0,rewardPending:-1,rewardStartedAt:Date.now()-1000,calendarMonth:'2026-11',calendarToday:'2026-11-04',calendarDate:'2026-11-04',dailyRecords:{},musicEnabled:true,musicVolume:.4,sound:true,soundVolume:.7,musicTrack:1,board,cats:new Set(board.givens),marks:new Set(),errors:0,tutorialStep:-1,hintsEnabled:true};
  for(const [screen,extra] of [['opening',{}],['levels',{}],['dailyCalendar',{}],['collection',{}],['adoptionReward',{}],['result',{}],['fail',{}],['rank',{}],['settings',{}],['play',{}],['play',{settingsOpen:true}],['play',{tutorialStep:0}],['play',{board:puzzles[159],cats:new Set()}]]){
    const {ctx,images,scales}=drawing();render(ctx,{...basic,screen,...extra},390,844,null,assets,59,34);
    images.forEach(checkRatio);
    const expected=skin.viewport(390,844,59,34).scale;
    assert.ok(scales.some(([x,y])=>x===expected&&y===expected),screen);
  }
});

test('ordinary image buttons keep proportions and remain inside their touch boxes',()=>{
  const art=artwork();
  for(const value of Object.keys(require('../ui-art/button-labels'))){
    for(const [w,h] of [[140,58],[306,62]]){
      const {ctx,images}=drawing();skin.button(ctx,art,40,100,w,h,value);
      assert.equal(images.length,1,value);checkRatio(images[0]);
      const [,x,y,dw,dh]=images[0];assert.ok(x>=40&&y>=100&&x+dw<=40+w+1e-9&&y+dh<=100+h+1e-9,value);
    }
  }
});

test('dynamic labels shrink uniformly instead of compressing glyph widths',()=>{
  const calls=[],ctx={save(){},restore(){},measureText:value=>({width:String(value).length*18}),fillText:(...args)=>calls.push(args)};
  skin.text(ctx,'较长的动态伙伴名称',195,400,20,'#794d35',80);
  assert.equal(calls[0].length,3);
});

test('loaded game places a cat at the scaled board position with notch and bottom insets',()=>{
  const oldWx=global.wx,oldFrame=global.requestAnimationFrame,{ctx}=drawing();let frame,touch,saved={puzzleSet:4,tutorialDone:true};
  global.wx={loadSubpackage:({success})=>success(),loadFont:()=> 'rounded',createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{const image={};Object.defineProperty(image,'src',{set:file=>{const data=fs.readFileSync(path.join(__dirname,'..',file));image.width=file.endsWith('.png')?data.readUInt32BE(16):600;image.height=file.endsWith('.png')?data.readUInt32BE(20):1297;image.onload?.();}});return image;},getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1,safeArea:{top:59,bottom:810}}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>saved=value,onTouchEnd:fn=>touch=fn,createInnerAudioContext:()=>({play(){},stop(){}})};
  global.requestAnimationFrame=fn=>frame=fn;
  const tap=(x,y)=>touch({changedTouches:[{clientX:x,clientY:y}]});
  try{
    delete require.cache[require.resolve('../game.js')];require('../game.js');
    tap(195,200);tap(195,596);frame();
    const board=puzzles[0],cell=Math.min(62,332/board.size),left=(390-cell*board.size)/2;
    const target=board.solution.map((col,row)=>row*board.size+col).find(index=>!board.givens.includes(index));
    const view=skin.viewport(390,844,59,34),x=view.x+(left+(target%board.size+.5)*cell)*view.scale,y=view.y+(320+(Math.floor(target/board.size)+.5)*cell)*view.scale;
    tap(x,y);tap(x,y);
    assert.ok(saved.progress.cats.includes(target));
    const before=JSON.stringify(saved);tap(view.x-1,y);assert.equal(JSON.stringify(saved),before);
  }finally{global.wx=oldWx;global.requestAnimationFrame=oldFrame;delete require.cache[require.resolve('../game.js')];}
});
