const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('C:/Users/TianXuFeng/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:"C:/Users/TianXuFeng/AppData/Local/ms-playwright/chromium-1223/chrome-win64/chrome.exe"});try{
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
const rendering=fs.readFileSync('src/render.js','utf8');
const helper=rendering.slice(rendering.indexOf('function round('),rendering.indexOf('function ellipse('));
const anim=fs.readFileSync('src/catAnim.js','utf8');
const opening=fs.readFileSync('src/opening.js','utf8');
await page.setContent('<style>body{margin:0}canvas{display:block}</style><canvas width="390" height="844"></canvas>');
await page.addScriptTag({content:`var renderFont='sans-serif';${helper};var clipModule={exports:{}};(function(module){${anim}})(clipModule);var openingModule={exports:{}};(function(module,require){${opening}})(openingModule,()=>clipModule.exports);`});
const cat='data:image/png;base64,'+fs.readFileSync('assets/cat-face.png').toString('base64');
await page.evaluate(async cat=>{window.catImage=new Image();catImage.src=cat;await catImage.decode();},cat);
for(const [key,file] of [['openingBackground','assets/opening-background.jpg'],['openingThumb','assets/opening-thumb.png']]){
const data='data:image/'+(file.endsWith('.jpg')?'jpeg':'png')+';base64,'+fs.readFileSync(file).toString('base64');
await page.evaluate(async ({key,data})=>{window[key]=new Image();window[key].src=data;await window[key].decode();},{key,data});
}
const dir=path.resolve('work/游戏截图');fs.mkdirSync(dir,{recursive:true});
for(const [name,w,h,top,bottom,error] of [['opening',390,844,59,34,false],['opening-small',320,568,20,0,false],['opening-retry',390,844,59,34,true],['opening-tablet',768,1024,24,20,false]]){
await page.setViewportSize({width:w,height:h});
await page.evaluate(({w,h,top,bottom,error})=>{const canvas=document.querySelector('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');ctx.fillStyle='#faf5ee';ctx.fillRect(0,0,w,h);openingModule.exports.renderOpening(ctx,{openingStartedAt:Date.now()-1200},{openingBackground:window.openingBackground,openingThumb:window.openingThumb,catFace:catImage,materialRequired:true,uiProgress:.52,uiStage:'正在布置猫咪小屋',uiError:error},w,h,top,bottom,{round,label,cat});},{w,h,top,bottom,error});
await page.screenshot({path:path.join(dir,name+'.png')});
}
console.log('Opening screenshots saved');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

