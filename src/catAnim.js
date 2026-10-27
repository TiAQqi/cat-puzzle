const clips = {
  idle: { asset:'catIdleSheet', frames:16, columns:4, fw:256, fh:384, fps:6, loop:true },
  happy: { asset:'catHappySheet', frames:12, columns:4, fw:256, fh:384, fps:12, loop:false },
  faceHappy: { asset:'catFaceSheet', frames:12, columns:4, fw:128, fh:116, fps:12, loop:false }
};
function frameIndex(clip,age){
  const index=Math.max(0,Math.floor(age*clip.fps/1000));
  return clip.loop?index%clip.frames:Math.min(index,clip.frames-1);
}
function drawCatAnim(ctx,assets,name,age,x,y,w,h,fallback){
  const clip=clips[name],sheet=assets[clip.asset];
  if(sheet){
    const frame=frameIndex(clip,age);
    ctx.drawImage(sheet,(frame%clip.columns)*clip.fw,Math.floor(frame/clip.columns)*clip.fh,clip.fw,clip.fh,x,y,w,h);
    return true;
  }
  const image=assets[fallback];
  if(image){ctx.drawImage(image,x,y,w,h);return true;}
  return false;
}
function boardIdlePose(clock,index){
  const time=Math.max(0,clock),seed=(index*137+53)%997;
  const blinkPeriod=4100+seed*2;
  const blinkAt=(time+seed*11)%blinkPeriod;
  const frame=blinkAt<65?10:blinkAt<140?11:blinkAt<215?12:0;
  const tiltAt=(time+seed*17)%(7300+seed*3);
  const tilt=tiltAt<1700?Math.sin(Math.PI*tiltAt/1700)**2*(index%2?-1:1)*.028:0;
  const breath=Math.sin(time/3900*Math.PI*2+seed*.1);
  return {frame,rotation:tilt,scaleX:1+breath*.004,scaleY:1+breath*.01};
}
function drawBoardCatIdle(ctx,assets,clock,index,x,y,w,h,strength=1){
  if(!assets.catIdleSheet&&!assets.catFace)return false;
  const pose=boardIdlePose(clock,index),gain=Math.max(0,Math.min(1,strength));
  // Anchor near the chin: breathe and turn in place, never translate the cell.
  ctx.save();ctx.translate(x+w*.5,y+h*.82);
  ctx.rotate(pose.rotation*gain);ctx.scale(1+(pose.scaleX-1)*gain,1+(pose.scaleY-1)*gain);
  if(assets.catIdleSheet){
    const frame=gain===0?0:pose.frame;
    // Use the same head crop for every frame, including the open eyes.
    ctx.drawImage(assets.catIdleSheet,(frame%4)*256+41,Math.floor(frame/4)*384+12,183,166,-w*.5,-h*.82,w,h);
  }else ctx.drawImage(assets.catFace,-w*.5,-h*.82,w,h);
  ctx.restore();return true;
}
module.exports={clips,frameIndex,drawCatAnim,boardIdlePose,drawBoardCatIdle};
