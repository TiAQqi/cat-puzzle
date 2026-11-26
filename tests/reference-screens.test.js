const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const screens=require('../screen-art/screens'),layout=require('../screen-art/layout'),skin=require('../ui-art/skin');
const {createMusic}=require('../src/music'),{restoreAudio}=require('../src/audioSettings');

test('reference artwork is packaged and draws only image surfaces at original aspect ratios',()=>{
  const art={};
  for(const file of screens.FILES){const buffer=fs.readFileSync(path.join(__dirname,'../screen-art',file));art[file.split('.')[0]]={file,width:file.endsWith('.png')?buffer.readUInt32BE(16):853,height:file.endsWith('.png')?buffer.readUInt32BE(20):1844};}
  art.check={width:180,height:180};
  const images=[],ctx=new Proxy({globalAlpha:1,drawImage:(...args)=>images.push(args),measureText:value=>({width:String(value).length*20}),beginPath(){throw Error('Static vector surface');},fillRect(){throw Error('Static rectangular surface');}},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const state={adoption:{selected:0,claimed:[0,1,2,3,4,5,6],completed:140},musicEnabled:true,sound:true,haptics:true,musicVolume:.4,soundVolume:.7,musicTrack:1,musicMode:'shuffle'};
  screens.collection(ctx,state,{art},skin);screens.settings(ctx,state,art,skin);screens.rules(ctx,art,skin);
  for(let step=0;step<3;step++)screens.tutorial(ctx,{tutorialStep:step},art,skin);
  for(const args of images){const [sw,sh,dw,dh]=args.length===9?[args[3],args[4],args[7],args[8]]:[args[0].width,args[0].height,args[3],args[4]];assert.ok(Math.abs(dw/sw-dh/sh)<1e-9,args[0].file);}
});

test('collection has sixteen slots, real unlocks, and functional filters and card actions',()=>{
  const state={unlocked:40,adoption:{selected:-1,claimed:[0,1],completed:40}},received=[];let writes=0;
  const actions={persist:()=>writes++,receiveCat:id=>received.push(id)},tap=(x,y)=>screens.collectionTap(x*layout.SCALE,y*layout.SCALE,state,actions);
  assert.equal(layout.entries(state).length,16);
  tap(430,540);assert.equal(state.collectionFilter,1);assert.equal(layout.entries(state).length,3);
  tap(675,540);assert.equal(state.collectionFilter,2);assert.equal(layout.entries(state).length,13);
  tap(138,739);assert.match(state.collectionMessage,/60/);assert.equal(received.length,0);
  tap(170,540);tap(331,1215);assert.match(state.collectionMessage,/尚未开放/);assert.equal(received.length,0);
  tap(332,739);assert.equal(state.adoption.selected,0);assert.equal(writes,1);assert.equal(state.screen,'home');
  state.screen='collection';state.adoption.completed=60;tap(665,1690);assert.deepEqual(received,[2]);
  tap(185,1690);assert.equal(state.screen,'levels');assert.equal(state.levelPage,2);
});

test('settings image coordinates select the intended independent controls',()=>{
  const hit=(x,y)=>layout.settingsAction(x*layout.SCALE,y*layout.SCALE);
  for(const [x,y,value] of [[650,490,'music'],[650,590,'sound'],[650,690,'haptics'],[361,834,'musicDown'],[735,834,'musicUp'],[361,909,'soundDown'],[735,909,'soundUp'],[450,1107,1],[450,1218,2],[450,1329,0],[190,1580,'mode:list'],[430,1580,'mode:single'],[665,1580,'mode:shuffle']])assert.equal(hit(x,y),value);
  assert.equal(hit(500,831),null);
});

test('shuffle never repeats the same track and legacy single saves migrate',()=>{
  const contexts=[],music=createMusic({createInnerAudioContext:()=>{const audio={play(){},pause(){},destroy(){},onEnded(fn){this.ended=fn;}};contexts.push(audio);return audio;}},0);
  music.setMode('shuffle');music.setEnabled(true);music.start();const audio=contexts[0];
  for(let i=0;i<30;i++){const previous=music.getTrack();audio.ended();assert.notEqual(music.getTrack(),previous);}
  assert.equal(audio.loop,false);music.setMode('single');assert.equal(audio.loop,true);assert.equal(music.getMode(),'single');
  assert.equal(restoreAudio({musicSingle:true}).musicMode,'single');
  assert.equal(restoreAudio({musicMode:'shuffle',musicSingle:true}).musicSingle,false);
});

test('design package failure cannot activate partially loaded UI and can be retried',()=>{
  const old=global.wx,images=[],results=[],assets={};
  global.wx={loadSubpackage:({success})=>success(),createImage:()=>{const picture={width:600,height:300};images.push(picture);return picture;}};
  try{
    skin.load(assets,ok=>results.push(ok));const base=skin.FILES.length;
    images.slice(0,base).forEach(image=>image.onload());images[base].onerror('simulated missing design image');
    images.slice(base+1).forEach(image=>image.onload());assert.equal(assets.skin,undefined);assert.deepEqual(results,[false]);
    let start=images.length;skin.load(assets,ok=>results.push(ok));while(start<images.length)images[start++].onload();
    assert.equal(assets.skin,skin);assert.ok(assets.art['settings-shell']);assert.deepEqual(results,[false,true]);
  }finally{global.wx=old;}
});

test('loaded reference settings update audio, mode, volume and track through real touch dispatch',()=>{
  const oldWx=global.wx,oldFrame=global.requestAnimationFrame;let saved={puzzleSet:4,tutorialDone:false,musicTrack:1},touch,frame;
  const images=[],labels=[],ctx=new Proxy({globalAlpha:1,drawImage:picture=>images.push(picture.src),fillText:value=>labels.push(String(value)),measureText:value=>({width:String(value).length*12}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  global.wx={loadSubpackage:({success})=>success(),loadFont:()=> 'rounded',createCanvas:()=>({getContext:()=>ctx}),createImage:()=>{const picture={};Object.defineProperty(picture,'src',{get:()=>picture.path,set:file=>{picture.path=file;const data=fs.readFileSync(path.join(__dirname,'..',file));picture.width=file.endsWith('.png')?data.readUInt32BE(16):600;picture.height=file.endsWith('.png')?data.readUInt32BE(20):1297;picture.onload?.();}});return picture;},getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1,safeArea:{top:59,bottom:810}}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>saved=value,onTouchEnd:fn=>touch=fn,createInnerAudioContext:()=>({play(){},stop(){},pause(){},destroy(){}})};
  global.requestAnimationFrame=fn=>frame=fn;
  const tap=(x,y)=>touch({changedTouches:[{clientX:x,clientY:y}]}),view=skin.viewport(390,844,59,34),designTap=(x,y)=>tap(view.x+x*layout.SCALE*view.scale,view.y+y*layout.SCALE*view.scale);
  try{
    delete require.cache[require.resolve('../game.js')];require('../game.js');
    tap(195,200);tap(309,761);tap(285,684);frame();assert.ok(images.includes('screen-art/settings-shell.png'));
    designTap(650,490);assert.equal(saved.musicEnabled,false);
    designTap(735,834);assert.equal(saved.musicVolume,.34);
    designTap(665,1580);assert.equal(saved.musicMode,'shuffle');assert.equal(saved.musicSingle,false);
    designTap(450,1218);assert.equal(saved.musicTrack,2);
    designTap(95,305);frame();tap(275,686);frame();assert.ok(images.includes('screen-art/collection-shell.png'));
    designTap(675,540);frame();assert.ok(images.includes('screen-art/collection-tag-2.png'));
    designTap(170,540);designTap(331,1215);frame();assert.ok(labels.includes('神秘伙伴尚未开放，敬请期待'));
    designTap(185,1690);tap(view.x+61*view.scale,view.y+181*view.scale);frame();assert.ok(images.includes('screen-art/tutorial-step-0.png'));
    const practice=()=>tap(view.x+195*view.scale,view.y+680*view.scale);
    practice();frame();assert.ok(images.includes('screen-art/tutorial-step-1.png'));
    practice();frame();assert.ok(images.includes('screen-art/tutorial-step-2.png'));
    practice();assert.equal(saved.tutorialDone,true);
  }finally{global.wx=oldWx;global.requestAnimationFrame=oldFrame;delete require.cache[require.resolve('../game.js')];}
});
