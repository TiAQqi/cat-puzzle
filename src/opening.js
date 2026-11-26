const { drawBoardCatIdle } = require('./catAnim');

const OPENING_FILES={openingBackground:'opening-background.jpg',openingThumb:'opening-thumb.png'};
function openingView(width,height){
  const scale=Math.max(width/600,height/1300);
  return {scale,x:(width-600*scale)/2,y:(height-1300*scale)/2};
}
// Keep these small assets in the main package, independent of the UI packages.
function loadOpeningAssets(api,assets){
  for(const [key,file] of Object.entries(OPENING_FILES)){
    try{
      const image=api.createImage();
      image.onload=()=>{assets[key]=image;};
      image.onerror=error=>console.warn('开场素材加载失败，使用简洁开场',file,error);
      image.src=`assets/${file}`;
    }catch(error){console.warn('开场素材初始化失败，使用简洁开场',file,error);}
  }
}
function renderOpening(ctx,state,assets,width,height,safeTop,safeBottom,{round,label,cat}) {
  const age=Math.max(0,Date.now()-(state.openingStartedAt||Date.now()));
  const loading=assets.materialRequired&&!assets.skin,failed=loading&&assets.uiError;
  const target=loading?Math.max(0,Math.min(.99,assets.uiProgress||0)):1;
  const progress=Math.max(0,Math.min(1,state.openingProgress??target));
  ctx.save();
  if(assets.openingBackground){
    const view=openingView(width,height);
    ctx.drawImage(assets.openingBackground,view.x,view.y,600*view.scale,1300*view.scale);
    ctx.translate(0,safeTop);ctx.translate(view.x,view.y-safeTop);ctx.scale(view.scale,view.scale);
    // Stay inside the painted recess, preserving its top shadow and lower rim.
    const x=69,y=721,w=463,h=32;
    if(progress>0){
      const fill=ctx.createLinearGradient(0,y,0,y+h);
      fill.addColorStop(0,'#ffd0a0');fill.addColorStop(.25,'#ffb580');
      fill.addColorStop(.7,'#fa9a65');fill.addColorStop(1,failed?'#c77b59':'#f38251');
      round(ctx,x,y,w*progress,h,Math.min(h/2,w*progress/2),fill);
    }
    const thumbX=x+h/2+(w-h)*progress,thumbY=y-31+Math.sin(age/650)*1.2;
    if(assets.openingThumb)ctx.drawImage(assets.openingThumb,thumbX-31,thumbY,62,62*assets.openingThumb.height/assets.openingThumb.width);
    else if(!drawBoardCatIdle(ctx,assets,age,0,thumbX-22,thumbY+5,44,40))cat(ctx,thumbX,thumbY+25,.75);
    if(failed){
      round(ctx,174,794,252,42,21,'#fff1d9');
      label(ctx,'素材加载失败，轻点重试',300,821,18,'#80513f','center');
    }
  }else{
    const scale=Math.min(width/390,(height-safeTop-safeBottom)/844);
    ctx.translate(0,safeTop);ctx.translate((width-390*scale)/2,((height-safeTop-safeBottom)-844*scale)/2);ctx.scale(scale,scale);
    label(ctx,failed?'素材加载失败，轻点重试':'把忙碌放一旁，和小猫慢慢想一格。',195,376,17,'#80513f','center');
    round(ctx,65,425,260,7,3.5,'#e8ded1');
    if(progress>0)round(ctx,65,425,Math.max(7,260*progress),7,3.5,'#ed9d6b');
    const x=65+260*progress;
    if(!drawBoardCatIdle(ctx,assets,age,0,x-16,389,32,30))cat(ctx,x,406,.55);
  }
  ctx.restore();
}
module.exports={renderOpening,loadOpeningAssets,openingView,OPENING_FILES};
