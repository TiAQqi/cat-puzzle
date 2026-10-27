const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, loadImage, GlobalFonts } = require('C:/Users/TianXuFeng/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
GlobalFonts.registerFromPath('C:/Windows/Fonts/msyh.ttc','sans-serif');
GlobalFonts.registerFromPath('C:/Windows/Fonts/msyhbd.ttc','sans-serif');
const { render } = require('../src/render');
const { explainHint } = require('../src/deduction');
const puzzles = require('../src/puzzles');
async function main() {
  const assets = {};
  for (const [key, file] of [['catFace','cat-face.png'],['catFaceHappy','cat-face-happy.png'],['catFaceSheet','cat-face-sheet.png']]) assets[key] = await loadImage(path.join(__dirname, '../assets', file));
  const shots = [];
  for (const [name, level, width, height, safeTop, mode] of [
    ['hint-placement',0,390,844,47,'hint'], ['hint-exclusion',99,390,844,47,'hint'],
    ['hint-small-phone',99,320,568,20,'hint'], ['board-clear',99,390,844,47,'clear']
  ]) {
    const board = puzzles[level], cats = new Set(board.givens), marks = new Set();
    const state = {screen:'play',board,level,totalLevels:100,elapsed:48000,errors:0,daily:false,
      cats,marks,markAnimations:new Map(),eraseAnimations:new Map(),placeAnimations:new Map(),error:-1,tutorialStep:-1};
    if(mode === 'hint') state.hintPreview = explainHint(board,cats,marks);
    else {
      const cat = board.solution[0]; cats.add(cat);
      for(let col=0;col<board.size;col++) if(col!==cat)marks.add(col);
      state.clearFx = {rows:[0],cols:[],at:Date.now()-200};
    }
    const canvas = createCanvas(width,height);
    render(canvas.getContext('2d'),state,width,height,null,assets,safeTop);
    fs.writeFileSync(path.join(__dirname,`${name}.png`),canvas.toBuffer('image/png'));
    if(mode==='hint' && width===390)shots.push(canvas);
  }
  const contact = createCanvas(800,864), ctx = contact.getContext('2d');
  ctx.fillStyle='#e8ded5';ctx.fillRect(0,0,800,864);
  shots.forEach((shot,i)=>ctx.drawImage(shot,5+i*400,10));
  fs.writeFileSync(path.join(__dirname,'hint-comparison.png'),contact.toBuffer('image/png'));
  console.log('Rendered placement, exclusion, small phone and CLEAR previews.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
