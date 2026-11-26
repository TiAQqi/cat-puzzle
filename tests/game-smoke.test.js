const test = require('node:test');
const assert = require('node:assert/strict');

test('game boots and opens the first puzzle with a WeChat canvas', () => {
  const drawing = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) }, { get(target, key) { return target[key] || (() => {}); }, set(target, key, value) { target[key] = value; return true; } });
  let touchEnd, nextFrame;
  global.wx = {
    createCanvas: () => ({ getContext: () => drawing }),
    createImage: () => ({ set src(value) {} }),
    getSystemInfoSync: () => ({ windowWidth: 390, windowHeight: 844, pixelRatio: 1 }),
    getStorageSync: () => ({}), setStorageSync: () => {},
    onTouchEnd: handler => { touchEnd = handler; },
    vibrateShort: () => {}, createInnerAudioContext: () => ({ stop() {}, play() {}, set src(value) {}, set volume(value) {} })
  };
  global.requestAnimationFrame = handler => { nextFrame = handler; };
  assert.doesNotThrow(() => require('../game.js'));
  assert.equal(typeof touchEnd, 'function');
  touchEnd({ changedTouches: [{ clientX: 190, clientY: 400 }] });
  touchEnd({ changedTouches: [{ clientX: 190, clientY: 651 }] });
  assert.doesNotThrow(() => nextFrame());
  delete global.wx; delete global.requestAnimationFrame;
});

test('first level tutorial advances after tapping its highlighted cells', () => {
  const puzzles = require('../src/puzzles.js');
  const board = puzzles[0], n = board.size, cell = Math.min(62,332/n), left=(390-cell*n)/2, top=260+(7-n)*14;
  const drawing = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) }, { get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;} });
  let touchEnd, nextFrame, saved={};
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>{saved=value;},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}})};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(190,651);nextFrame();tap(190,680);
  const place=board.solution.map((col,row)=>row*n+col).find(index=>!board.givens.includes(index));
  const mark=board.regions.findIndex((_,index)=>!board.givens.includes(index)&&index!==place&&index%n!==board.solution[Math.floor(index/n)]);
  const tapCell=index=>tap(left+(index%n+.5)*cell,top+(Math.floor(index/n)+.5)*cell);
  tapCell(mark);tapCell(place);
  assert.equal(saved.tutorialDone,true);
  assert.ok(saved.progress.cats.includes(place));
  delete global.wx;delete global.requestAnimationFrame;
});

test('level picker opens level 160 on its eighth page', () => {
  const labels=[];
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text))},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let touchEnd,nextFrame;
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>({unlocked:159,tutorialDone:true}),setStorageSync:()=>{},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}})};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(75,796);nextFrame();
  assert.ok(labels.includes('第 8 / 8 页'));
  tap(329,431);nextFrame();
  assert.ok(labels.some(label=>/^用时 \d\d:\d\d$/.test(label)));
  assert.equal(labels.filter(label=>/^用时 \d\d:\d\d$/.test(label)).length,1);
  assert.ok(!labels.includes('第 100 / 100 关'));
  delete global.wx;delete global.requestAnimationFrame;
});

test('home friend rank button opens today’s leaderboard', () => {
  const labels=[],messages=[];
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text))},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let touchEnd,nextFrame;
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>({puzzleSet:4,tutorialDone:true}),setStorageSync:()=>{},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){}}),getOpenDataContext:()=>({canvas:{},postMessage:message=>messages.push(message)}),authorize:options=>options.success()};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);nextFrame();
  assert.ok(labels.includes('好友榜'));
  tap(195,796);nextFrame();
  assert.ok(labels.includes('今日好友榜'));
  assert.ok(messages.some(message=>message.type==='rank'&&message.key==='daily_time_v4'));
  delete global.wx;delete global.requestAnimationFrame;
});

test('top safe area shifts drawing and touch coordinates together', () => {
  const labels=[],translations=[];
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text)),translate:(x,y)=>translations.push([x,y])},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let touchEnd,nextFrame;
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1,safeArea:{top:50}}),getStorageSync:()=>({tutorialDone:true}),setStorageSync:()=>{},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}})};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  assert.ok(translations.some(([x,y])=>x===0&&y===50));
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,20);nextFrame();
  assert.ok(!labels.some(label=>/^用时 \d\d:\d\d$/.test(label)));
  tap(190,50+400*794/844);
  tap(190,50+794-224+31);nextFrame();
  assert.ok(labels.some(label=>/^用时 \d\d:\d\d$/.test(label)));
  assert.ok(!labels.includes('第 1 / 100 关'));
  delete global.wx;delete global.requestAnimationFrame;
});

test('swiping across cells paints each X and undo removes the whole stroke', () => {
  const board=require('../src/puzzles.js')[0],n=board.size,cell=Math.min(62,332/n),left=(390-cell*n)/2,top=260+(7-n)*14;
  const row=Array.from({length:n},(_,i)=>i).find(i=>![0,1,2].some(col=>board.givens.includes(i*n+col)));
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  let touchStart,touchMove,touchEnd,nextFrame,saved={tutorialDone:true};
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>{saved=value;},onTouchStart:fn=>{touchStart=fn;},onTouchMove:fn=>{touchMove=fn;},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}})};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(190,651);nextFrame();
  const y=top+(row+.5)*cell,x1=left+cell/2,x2=left+2.5*cell;
  touchStart({touches:[{clientX:x1,clientY:y}]});
  touchMove({touches:[{clientX:x2,clientY:y}]});
  touchEnd({changedTouches:[{clientX:x2,clientY:y}]});
  assert.deepEqual(saved.progress.marks.sort((a,b)=>a-b),[row*n,row*n+1,row*n+2]);
  tap(65,top+n*cell+75);
  assert.deepEqual(saved.progress.marks,[]);
  delete global.wx;delete global.requestAnimationFrame;
});

test('swiping from an X erases only crossed Xs and undo restores the stroke',()=>{
  const board=require('../src/puzzles.js')[0],n=board.size,cell=Math.min(62,332/n),left=(390-cell*n)/2,top=260+(7-n)*14;
  const row=Array.from({length:n},(_,i)=>i).find(i=>![0,1,2].some(col=>board.givens.includes(i*n+col)));
  const first=row*n,last=first+2;
  let saved={puzzleSet:4,tutorialDone:true,progress:{level:0,cats:[],marks:[first,last]}},touchStart,touchMove,touchEnd,nextFrame;
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>{saved=value;},onTouchStart:fn=>{touchStart=fn;},onTouchMove:fn=>{touchMove=fn;},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}})};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(190,651);nextFrame();
  const y=top+(row+.5)*cell,x1=left+cell/2,x2=left+2.5*cell;
  touchStart({touches:[{clientX:x1,clientY:y}]});
  touchMove({touches:[{clientX:x2,clientY:y}]});
  touchEnd({changedTouches:[{clientX:x2,clientY:y}]});
  assert.deepEqual(saved.progress.marks,[]);
  tap(65,top+n*cell+75);
  assert.deepEqual(saved.progress.marks.sort((a,b)=>a-b),[first,last]);
  delete global.wx;delete global.requestAnimationFrame;
});

test('finishing a row with a swipe triggers CLEAR sound and overlay',()=>{
  const board=require('../src/puzzles.js')[0],n=board.size,cell=Math.min(62,332/n),left=(390-cell*n)/2,top=260+(7-n)*14;
  const row=Array.from({length:n},(_,i)=>i).find(i=>!board.givens.some(index=>Math.floor(index/n)===i));
  const cat=row*n+board.solution[row],missing=Array.from({length:n},(_,col)=>row*n+col).find(index=>index!==cat);
  const marks=Array.from({length:n},(_,col)=>row*n+col).filter(index=>index!==cat&&index!==missing);
  let saved={puzzleSet:4,tutorialDone:true,progress:{level:0,cats:[cat],marks}},touchStart,touchMove,touchEnd,nextFrame;
  const labels=[],sounds=[];
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text))},{get(target,key){return target[key]||(()=>{});},set(target,key,value){target[key]=value;return true;}});
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>{saved=value;},onTouchStart:fn=>{touchStart=fn;},onTouchMove:fn=>{touchMove=fn;},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>{const audio={stop(){},play(){this.played=true;}};sounds.push(audio);return audio;}};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(190,651);nextFrame();
  const x=left+(missing%n+.5)*cell,y=top+(row+.5)*cell;
  touchStart({touches:[{clientX:x,clientY:y}]});
  touchMove({touches:[{clientX:x+14,clientY:y}]});
  touchEnd({changedTouches:[{clientX:x+14,clientY:y}]});nextFrame();
  assert.ok(saved.progress.marks.includes(missing));
  assert.ok(labels.includes('CLEAR!'));
  assert.ok(sounds.some(audio=>audio.src==='audio/clear.wav'&&audio.played));
  delete global.wx;delete global.requestAnimationFrame;
});

test('daily completion stores elapsed time without old hint or error penalties',()=>{
  const puzzles=require('../src/puzzles.js');
  const date=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const level=Math.floor(Date.parse(`${date}T00:00:00Z`)/86400000)%puzzles.length;
  const board=puzzles[level],n=board.size,cell=Math.min(62,(n>=8?350:332)/n),left=(390-cell*n)/2,top=260+Math.max(0,7-n)*14;
  const solution=board.solution.map((col,row)=>row*n+col);
  const target=solution.find(index=>!board.givens.includes(index));
  const first=puzzles[0],firstSolution=first.solution.map((col,row)=>row*first.size+col),firstTarget=firstSolution.find(index=>!first.givens.includes(index));
  let saved={puzzleSet:4,tutorialDone:true,dailyProgress:{date,level,cats:solution.filter(index=>index!==target),marks:[],elapsed:50000,hints:3,errors:2},progress:{level:0,cats:firstSolution.filter(index=>index!==firstTarget),marks:[],elapsed:30000}},touchEnd,nextFrame,upload;
  const labels=[];
  const drawing=new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillText:text=>labels.push(String(text))},{get(object,key){return object[key]||(()=>{});},set(object,key,value){object[key]=value;return true;}});
  global.wx={createCanvas:()=>({getContext:()=>drawing}),createImage:()=>({set src(value){}}),getSystemInfoSync:()=>({windowWidth:390,windowHeight:844,pixelRatio:1}),getStorageSync:()=>saved,setStorageSync:(_key,value)=>{saved=value;},onTouchEnd:fn=>{touchEnd=fn;},vibrateShort:()=>{},createInnerAudioContext:()=>({stop(){},play(){},set src(value){},set volume(value){}}),setUserCloudStorage:options=>{upload=options;}};
  global.requestAnimationFrame=fn=>{nextFrame=fn;};
  delete require.cache[require.resolve('../game.js')];require('../game.js');
  const tap=(x,y)=>touchEnd({changedTouches:[{clientX:x,clientY:y}]});
  tap(190,400);tap(110,728);tap(195,742);nextFrame();
  const x=left+(target%n+.5)*cell,y=top+(Math.floor(target/n)+.5)*cell;
  tap(x,y);tap(x,y);tap(10,90);nextFrame();
  assert.ok(saved.dailyTimeV4[date]>=50000&&saved.dailyTimeV4[date]<51000);
  assert.equal(upload.KVDataList[0].key,'daily_time_v4');
  assert.equal(upload.KVDataList[0].value,`${date}|${saved.dailyTimeV4[date]}`);
  assert.ok(labels.some(label=>label.startsWith('用时 ')));
  assert.ok(!labels.some(label=>label.includes('得分')));
  tap(118,670);tap(190,651);nextFrame();
  const firstCell=Math.min(62,332/first.size),firstLeft=(390-firstCell*first.size)/2,firstTop=260+(7-first.size)*14;
  const fx=firstLeft+(firstTarget%first.size+.5)*firstCell,fy=firstTop+(Math.floor(firstTarget/first.size)+.5)*firstCell;
  tap(fx,fy);tap(fx,fy);tap(10,90);
  assert.ok(saved.levelTimesV2[0]>=30000&&saved.levelTimesV2[0]<31000);
  delete global.wx;delete global.requestAnimationFrame;
});
