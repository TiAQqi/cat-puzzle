const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const {createRequire}=require('node:module');
function boot(){
  const packages=[],images=[],timers=new Map(),assets={};let serial=0;
  const file=path.resolve(__dirname,'../src/landingLoader.js'),module={exports:{}};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{module,require:createRequire(file),console,
    setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id),
    wx:{loadSubpackage:options=>packages.push(options),createImage:()=>{const image={};images.push(image);return image;}}});
  return{load:module.exports.createLandingLoader(assets),assets,packages,images,timers};
}
test('concurrent requests share a package load and each cat image is decoded once',()=>{
  const game=boot(),results=[];
  game.load(1,ok=>results.push(ok));game.load(1,ok=>results.push(ok));game.load(2,ok=>results.push(ok));
  assert.equal(game.packages.length,1);game.packages[0].success();
  assert.equal(game.images.length,2);
  assert.equal(game.images[0].src,'cat-motion/silver.png');
  game.images[0].onload();game.images[1].onload();
  game.load(1,ok=>results.push(ok));
  assert.deepEqual(results,[true,true,true,true]);assert.equal(game.images.length,2);assert.equal(game.timers.size,0);
});
test('failed package and image loads can retry, with no stale completion after timeout',()=>{
  const game=boot(),results=[];
  game.load(7,ok=>results.push(ok));game.packages[0].fail();
  assert.deepEqual(results,[false]);
  game.load(7,ok=>results.push(ok));game.packages[1].success();game.images[0].onerror();
  assert.deepEqual(results,[false,false]);
  game.load(7,ok=>results.push(ok));assert.equal(game.packages.length,2);
  const lateImage=game.images[1];[...game.timers.values()][0]();lateImage.onload();
  assert.equal(game.assets.landing7,undefined);assert.deepEqual(results,[false,false,false]);
  game.load(7,ok=>results.push(ok));game.images[2].onload();
  assert.equal(results.at(-1),true);assert.equal(game.assets.landing7,game.images[2]);
});
