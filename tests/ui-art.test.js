const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const skin=require('../ui-art/skin');

test('skin and its dependencies load with the mini-game JS-only module resolver',()=>{
  const vm=require('node:vm'),modules=new Map();
  function load(file){
    if(modules.has(file))return modules.get(file).exports;
    const module={exports:{}};modules.set(file,module);
    const requireGame=specifier=>{
      // Match the reported loader behavior: a non-JS extension still gets .js appended.
      const target=path.resolve(path.dirname(file),specifier.endsWith('.js')?specifier:specifier+'.js');
      return load(target);
    };
    vm.runInNewContext(fs.readFileSync(file,'utf8'),{module,exports:module.exports,require:requireGame,console,setTimeout,clearTimeout},{filename:file});
    return module.exports;
  }
  const result=load(path.resolve(__dirname,'../ui-art/skin.js'));
  assert.equal(typeof result.load,'function');assert.ok(result.FILES.includes('plain-short-0.png'));
  assert.ok(modules.has(path.resolve(__dirname,'../ui-art/button-labels.js')));
  assert.ok(modules.has(path.resolve(__dirname,'../ui-art/button-wide.js')));
  assert.ok(require('../scripts/check-game-modules').checkGameModules(path.resolve(__dirname,'..'))>10);
});

test('all material files are packaged with font licensing',()=>{
  for(const file of [...skin.FILES,'rounded.ttf','OFL.txt'])assert.ok(fs.statSync(path.join(__dirname,'../ui-art',file)).size>0,file);
  const config=require('../game.json');
  assert.ok(config.subPackages.some(p=>p.name==='ui-art'&&p.root==='ui-art/'));
});

test('fixed button wording is included in its artwork, not drawn as text',()=>{
  const labels=[],draws=[];
  const ctx=new Proxy({globalAlpha:1,fillText:value=>labels.push(value),drawImage:(...args)=>draws.push(args)},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const art=Object.fromEntries(skin.FILES.map(file=>[file.split('.')[0],{width:320,height:160}]));
  for(const value of Object.keys(require('../ui-art/button-labels')))skin.button(ctx,art,40,100,300,60,value);
  assert.equal(labels.length,0);assert.ok(draws.length>=36);
});

test('material load is atomic and a failed image cannot expose a partially skinned page',()=>{
  const old=global.wx,images=[];const assets={},results=[];
  global.wx={createImage:()=>{const image={width:600,height:300};images.push(image);return image;},loadFont:()=> 'rounded'};
  try{
    skin.load(assets,ok=>results.push(ok));
    images[0].onerror('test failure');images.slice(1).forEach(image=>image.onload());
    assert.equal(assets.skin,undefined);assert.deepEqual(results,[false]);
    const start=images.length;skin.load(assets,ok=>results.push(ok));images.slice(start).forEach(image=>image.onload());
    assert.equal(assets.skin,skin);assert.equal(assets.homeLogo,assets.art.logo);assert.equal(assets.playTools,assets.art['play-tools']);
    assert.deepEqual(results,[false,true]);
  }finally{global.wx=old;}
});

test('production startup blocks incomplete artwork, retries the package and opens the material home',()=>{
  const oldWx=global.wx,oldFrame=global.requestAnimationFrame,labels=[],images=[],packages=[];let frame,touch;
  const drawing=new Proxy({globalAlpha:1,measureText:t=>({width:String(t).length*10}),fillText:t=>labels.push(String(t)),drawImage:img=>images.push(img.src),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  global.wx={loadSubpackage:options=>packages.push(options),loadFont:()=> 'rounded',createCanvas:()=>({getContext:()=>drawing}),createImage:()=>{const image={width:600,height:300};Object.defineProperty(image,'src',{get:()=>image.path,set:value=>{image.path=value;image.onload?.();}});return image;},getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>({puzzleSet:4,tutorialDone:true}),setStorageSync(){},onTouchEnd:fn=>touch=fn,createInnerAudioContext:()=>({stop(){},play(){}})};
  global.requestAnimationFrame=fn=>frame=fn;
  try{
    delete require.cache[require.resolve('../game.js')];require('../game.js');
    assert.ok(images.includes('assets/opening-background.jpg'));
    assert.ok(images.includes('assets/opening-thumb.png'));
    assert.ok(!labels.includes('把忙碌放一旁，和小猫慢慢想一格。'));
    touch({changedTouches:[{clientX:195,clientY:400}]});assert.equal(packages.length,1);
    packages[0].fail('simulated unavailable');frame();assert.ok(labels.includes('素材加载失败，轻点重试'));
    touch({changedTouches:[{clientX:195,clientY:400}]});assert.equal(packages.length,2);
    packages[1].success();assert.equal(packages[2].name,'screen-art');packages[2].success();touch({changedTouches:[{clientX:195,clientY:400}]});frame();
    assert.ok(images.includes('ui-art/logo.png'));assert.ok(images.includes('ui-art/home-buttons.png'));
  }finally{global.wx=oldWx;global.requestAnimationFrame=oldFrame;delete require.cache[require.resolve('../game.js')];}
});

test('all secondary screens render their static surfaces as images while keeping actual dynamic values',()=>{
  const labels=[],draws=[];
  const ctx=new Proxy({globalAlpha:1,measureText:t=>({width:String(t).length*10}),fillText:t=>labels.push(String(t)),drawImage:(...a)=>draws.push(a),
    beginPath:()=>{throw new Error('Static page attempted vector styling');},fillRect:()=>{throw new Error('Static page attempted rectangular styling');}},
    {get:(o,k)=>o[k]??(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  const art=Object.fromEntries(skin.FILES.map(file=>[file.split('.')[0],{width:600,height:300}]));
  const assets={art,skin,adoptionIdle:{width:1536,height:1024},adoptionHappy:{width:1536,height:1024},catIdle:{width:500,height:750}};
  const state={adoption:{selected:0,claimed:[0],completed:20},totalLevels:160,unlocked:20,levelPage:0,level:19,rewardPending:0,rewardCat:0,rewardStartedAt:Date.now(),elapsed:42000,bestTime:39000,
    calendarMonth:'2026-11',calendarToday:'2026-11-04',calendarDate:'2026-11-04',calendarMin:'2026-01',dailyRecords:{'2026-11-01':42000},musicEnabled:true,musicVolume:.4,sound:true,soundVolume:.6,musicTrack:1};
  for(const screen of ['opening','levels','dailyCalendar','collection','adoptionReward','result','fail','rank','settings']){
    const count=draws.length;assert.equal(skin.render(ctx,{...state,screen},assets,null,()=> '00:42'),true,screen);assert.ok(draws.length>count,screen);
  }
  for(const value of ['20','音量 40%','音量 60%','橘子','用时 00:42','1/14天'])assert.ok(labels.includes(value),value);
  assert.ok(!labels.includes('2025年 1月'));
});
