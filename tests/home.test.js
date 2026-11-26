const test=require('node:test');
const assert=require('node:assert/strict');
const {homeLayout,homeAction,fitHomeCat}=require('../src/home');
const {render}=require('../src/render');

test('phone layouts preserve cat proportions, separate controls and leave bottom clearance',()=>{
  for(const [width,height,top,bottom] of [[320,568,20,0],[390,844,59,34],[430,932,59,34]]){
    const scale=width/390,content=(height-top-bottom)/scale,layout=homeLayout(content);
    for(const index of [-1,0,7]){
      const cat=fitHomeCat(index,layout.hero);
      assert.ok(Math.abs(cat.w/cat.h-(index<0?2/3:3/4))<1e-10);
      assert.ok(cat.y>=145);
      assert.ok(cat.y+cat.h<layout.nameY);
    }
    assert.ok(layout.primary.y+layout.primary.h<layout.daily.y);
    assert.ok(layout.daily.y+layout.daily.h<layout.more.y);
    for(const key of ['primary','daily','collection','levels','rank','more']){
      const r=layout[key];
      assert.ok(r.h*scale>=44);
      assert.ok(top+(r.y+r.h)*scale<height-bottom);
      assert.equal(homeAction(r.x+r.w/2,r.y+r.h/2,content,false),key);
    }
    const scales=[];
    const ctx=new Proxy({scale:(x,y)=>scales.push([x,y]),createLinearGradient:()=>({addColorStop(){}})},
      {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
    render(ctx,{screen:'home',unlocked:2,totalLevels:160},width,height,null,{},top,bottom);
    assert.ok(scales.some(([x,y])=>x===scale&&y===scale));
  }
});

test('open home menu consumes outside taps instead of activating covered buttons',()=>{
  const layout=homeLayout(751);
  for(const key of ['primary','daily','collection','levels']){
    const r=layout[key];
    assert.equal(homeAction(r.x+5,r.y+5,751,true),'dismiss');
  }
  for(const key of ['share','settings']){
    const r=layout[key];
    assert.equal(homeAction(r.x+r.w/2,r.y+r.h/2,751,true),key);
  }
});

test('illustrated primary button lower edge responds without stealing daily taps',()=>{
  const layout=homeLayout(751);
  assert.equal(homeAction(195,layout.primary.y+74,751,false),'primary');
  assert.equal(homeAction(layout.daily.x+10,layout.daily.y+10,751,false),'daily');
});
