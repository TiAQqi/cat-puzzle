const test=require('node:test'),assert=require('node:assert/strict');
const {renderOpening,loadOpeningAssets,openingView}=require('../src/opening');

test('opening artwork loads directly from the main package and failures keep the fallback usable',()=>{
  const images=[],assets={};
  loadOpeningAssets({createImage:()=>{const image={};images.push(image);return image;}},assets);
  assert.deepEqual(images.map(image=>image.src),['assets/opening-background.jpg','assets/opening-thumb.png']);
  images[0].onerror('unavailable');images[1].onload();
  assert.equal(assets.openingBackground,undefined);assert.equal(assets.openingThumb,images[1]);
  loadOpeningAssets({createImage:()=>{throw new Error('unavailable');}},{});
});

test('full bleed artwork covers different screens while its sentence and track stay inside safe bounds',()=>{
  for(const [width,height,top,bottom] of [[320,568,20,0],[390,844,59,34],[430,932,59,34],[768,1024,24,20]]){
    const {x,y,scale}=openingView(width,height);
    assert.ok(x<=0&&y<=0&&x+600*scale>=width&&y+1300*scale>=height);
    // Entire baked sentence, track and moving thumb are in this central artwork region.
    assert.ok(x+20*scale>=0&&x+580*scale<=width);
    assert.ok(y+555*scale>=top&&y+760*scale<=height-bottom);
  }
});

test('loaded design has no duplicate sentence, zero progress has no fill, and errors offer retry',()=>{
  const labels=[],surfaces=[],images=[];
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),drawImage:(...args)=>images.push(args)},
    {get:(o,k)=>o[k]??(()=>{})});
  const helpers={round:(...args)=>surfaces.push(args),label:(_ctx,text)=>labels.push(text),cat(){}};
  const assets={openingBackground:{width:600,height:1300},openingThumb:{width:128,height:107},materialRequired:true,uiProgress:0};
  renderOpening(ctx,{},assets,390,844,59,34,helpers);
  assert.equal(labels.length,0);assert.equal(surfaces.length,0);assert.equal(images.length,2);
  assets.uiProgress=.5;renderOpening(ctx,{},assets,390,844,59,34,helpers);
  assert.ok(surfaces.length>0);
  assets.uiError=true;renderOpening(ctx,{},assets,390,844,59,34,helpers);
  assert.ok(labels.includes('素材加载失败，轻点重试'));
});
