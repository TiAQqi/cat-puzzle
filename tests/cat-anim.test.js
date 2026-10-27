const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {clips,frameIndex,drawCatAnim,boardIdlePose,drawBoardCatIdle}=require('../src/catAnim');
const {render}=require('../src/render');

test('idle loops and celebration holds its last pose',()=>{
  assert.equal(frameIndex(clips.idle,0),0);
  assert.equal(frameIndex(clips.idle,16*1000/6),0);
  assert.equal(frameIndex(clips.happy,2000),11);
  assert.equal(frameIndex(clips.faceHappy,250),3);
});

test('settled cats blink and tilt at different times with bounded movement',()=>{
  const frames=new Set();let moving=false,different=false;
  for(let time=0;time<20000;time+=25){
    const a=boardIdlePose(time,3),b=boardIdlePose(time,21);frames.add(a.frame);
    if(a.frame!==b.frame||a.rotation!==b.rotation)different=true;
    if(Math.abs(a.rotation)>.02)moving=true;
    assert.ok(Math.abs(a.rotation)<=.028);
    assert.ok(a.scaleY>=.99&&a.scaleY<=1.01);
  }
  assert.deepEqual([...frames].sort((a,b)=>a-b),[0,10,11,12]);
  assert.ok(moving&&different);
});

test('idle keeps its chin anchor and crops equal sized heads even during a blink',()=>{
  const crops=[],anchors=[],sheet={},face={};
  const ctx={save(){},restore(){},rotate(){},scale(){},translate(...args){anchors.push(args);},drawImage(...args){crops.push(args);}};
  for(const time of [0,200,3000,6000,11000])drawBoardCatIdle(ctx,{catIdleSheet:sheet},time,3,10,20,40,36);
  assert.ok(anchors.every(anchor=>anchor[0]===30&&anchor[1]===20+36*.82));
  assert.ok(crops.every(crop=>crop[3]===183&&crop[4]===166&&crop[7]===40&&crop[8]===36));
  assert.ok(crops.every(crop=>crop[1]+crop[3]<=1024&&crop[2]+crop[4]<=1536));
  drawBoardCatIdle(ctx,{catFace:face},0,3,10,20,40,36);
  assert.equal(crops.at(-1)[0],face);
  drawBoardCatIdle(ctx,{catIdleSheet:sheet},0,3,10,20,40,36,0);
  assert.deepEqual(crops.at(-1).slice(1,5),[41,12,183,166]);
});

test('cat animation draws a sheet frame and falls back while loading',()=>{
  const calls=[],ctx={drawImage(...args){calls.push(args);}};
  const sheet={},still={};
  assert.equal(drawCatAnim(ctx,{catIdleSheet:sheet},'idle',1000,1,2,3,4,'catIdle'),true);
  assert.equal(calls[0][0],sheet);
  assert.equal(calls[0].length,9);
  assert.equal(drawCatAnim(ctx,{catIdle:still},'idle',1000,1,2,3,4,'catIdle'),true);
  assert.equal(calls[1][0],still);
  assert.equal(drawCatAnim(ctx,{},'idle',1000,1,2,3,4,'catIdle'),false);
});

test('sprite sheets match the configured frame grid',()=>{
  for(const name of ['idle','happy','faceHappy']){
    const clip=clips[name];
    const file=path.join(__dirname,'..','assets',{
      catIdleSheet:'cat-idle-sheet.png',catHappySheet:'cat-happy-sheet.png',catFaceSheet:'cat-face-sheet.png'
    }[clip.asset]);
    const png=fs.readFileSync(file);
    assert.equal(png.readUInt32BE(16),clip.columns*clip.fw);
    assert.equal(png.readUInt32BE(20),Math.ceil(clip.frames/clip.columns)*clip.fh);
  }
});

test('placing one cat animates only that board cell',()=>{
  const board=require('../src/puzzles.js')[13];
  const target=board.solution.map((col,row)=>row*board.size+col).find(index=>!board.givens.includes(index));
  const face={},sheet={},drawn=[];
  const ctx=new Proxy({drawImage(image){drawn.push(image);},createLinearGradient:()=>({addColorStop(){}})},
    {get(object,key){return object[key]||(()=>{});},set(object,key,value){object[key]=value;return true;}});
  render(ctx,{screen:'play',board,level:13,daily:true,elapsed:0,cats:new Set([...board.givens,target]),marks:new Set(),
    fx:{type:'place',index:target,at:Date.now()},errors:0,error:-1,tutorialStep:-1},390,844,null,
    {catFace:face,catFaceSheet:sheet});
  assert.equal(drawn.filter(image=>image===sheet).length,1);
  assert.equal(drawn.filter(image=>image===face).length,board.givens.length);
});
