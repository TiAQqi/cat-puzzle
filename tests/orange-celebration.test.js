const test = require('node:test');
const assert = require('node:assert/strict');
const { celebrationPose, drawOrangeCelebration, ANCHORS } = require('../src/orangeCelebration');
const { drawAdoptedCat } = require('../src/adoptionRender');

test('orange lands once, compresses, rebounds, smiles and settles without restarting', () => {
  assert.equal(celebrationPose(600).lift,34);
  for(const time of [0,900,1030,1750,60000])assert.equal(celebrationPose(time).lift,0);
  assert.deepEqual([900,960,1030,1140,1270,1430,1600,1750].map(time=>celebrationPose(time).frame),[0,1,2,3,4,5,6,7]);
  assert.equal(celebrationPose(60000).frame,7);
  assert.ok(celebrationPose(600).shadowScale<celebrationPose(900).shadowScale);
  assert.ok(celebrationPose(600).shadowAlpha<celebrationPose(900).shadowAlpha);
});
test('every landing frame anchors its feet to the same location and never rotates the sprite', () => {
  const positions=[],draws=[];
  const ctx={save(){},restore(){},beginPath(){},ellipse(){},fill(){},translate(x,y){positions.push([x,y]);},scale(){},
    rotate(){throw Error('Whole-image rocking must not return');},drawImage(...args){draws.push(args);}};
  for(const time of [900,960,1030,1140,1270,1430,1600,1750])drawOrangeCelebration(ctx,{width:1536,height:1024},82,200,226,302,time);
  assert.ok(positions.every(point=>point[0]===positions[0][0]&&point[1]===positions[0][1]));
  draws.forEach((args,index)=>{
    assert.equal(args[1],index%4*384);
    assert.equal(args[2],Math.floor(index/4)*512);
    assert.equal(args[4],502);
    assert.ok(Math.abs(args[6]+ANCHORS[index][1]/512*302)<1e-8);
  });
});
test('missing landing atlas falls back without hiding the cat or rotating it', () => {
  let draws=0;
  const ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(){},drawImage(){draws++;},rotate(){throw Error('Unexpected rocking');}};
  assert.equal(drawAdoptedCat(ctx,{adoptionIdle:{width:1536,height:1024}},0,0,0,226,302,1100,true),true);
  assert.ok(draws>0);
});

test('all eight companions use their own articulated atlas and fixed foot anchors',()=>{
  const {LANDINGS}=require('../src/landingCatalog');
  for(let index=0;index<8;index++){
    const sheet={width:1152,height:768},draws=[];
    const ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(){},beginPath(){},ellipse(){},fill(){},
      drawImage(...args){draws.push(args);},rotate(){throw Error('Unexpected rotation');}};
    assert.equal(drawAdoptedCat(ctx,{[`landing${index}`]:sheet},index,0,0,226,302,1030,true),true);
    assert.equal(draws[0][0],sheet);assert.equal(draws[0][1],576);
    assert.ok(Math.abs(draws[0][6]+LANDINGS[index].anchors[2][1]/512*302)<1e-8);
  }
});
