const test=require('node:test');
const assert=require('node:assert/strict');
const {completedLines}=require('../src/lineClear');
const {render}=require('../src/render');
const board=require('../src/puzzles')[0];

test('a line clears only when its correct cat and every other X are present',()=>{
  const n=board.size,row=0,col=board.solution[row],cats=new Set([row*n+col]),marks=new Set();
  for(let c=0;c<n;c++)if(c!==col)marks.add(row*n+c);
  assert.deepEqual(completedLines(board,cats,marks),{rows:[row],cols:[]});
  for(let r=1;r<n;r++)marks.add(r*n+col);
  assert.deepEqual(completedLines(board,cats,marks),{rows:[row],cols:[col]});
  cats.clear();marks.add(row*n+col);
  assert.deepEqual(completedLines(board,cats,marks),{rows:[],cols:[]});
});

test('two completed lines show the double CLEAR effect',()=>{
  const labels=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text))},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  render(ctx,{screen:'play',board,level:0,totalLevels:100,daily:false,elapsed:0,cats:new Set(board.givens),marks:new Set(),markAnimations:new Map(),errors:0,error:-1,tutorialStep:-1,clearFx:{rows:[0],cols:[board.solution[0]],at:Date.now()-200}},390,844);
  assert.ok(labels.includes('DOUBLE CLEAR!'));
});
