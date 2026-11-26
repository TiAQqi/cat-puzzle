const PLACE_DURATION = 560;
function placeFeedbackPose(age) {
  if (!Number.isFinite(age) || age < 0 || age >= PLACE_DURATION) return null;
  const t = age / PLACE_DURATION;
  return { alpha: Math.min(1, age / 55) * (1 - t), ring: .40 + .075 * t, travel: .44 + .035 * t };
}
function drawPlaceFeedback(ctx, x, y, cell, age) {
  const pose = placeFeedbackPose(age);
  if (!pose) return false;
  ctx.save();
  // Clip to this cell: success feedback must not cover neighbouring clues.
  ctx.beginPath();ctx.rect(x+2,y+2,cell-4,cell-4);ctx.clip();
  const cx=x+cell/2,cy=y+cell/2;
  ctx.globalAlpha*=pose.alpha;
  ctx.strokeStyle='#f7c56b';ctx.lineWidth=Math.max(1.2,cell*.035);
  ctx.beginPath();ctx.arc(cx,cy,cell*pose.ring,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3-Math.PI/2;
    const px=cx+Math.cos(angle)*cell*pose.travel,py=cy+Math.sin(angle)*cell*pose.travel;
    const s=cell*(i%2?.048:.066)*(1-age/PLACE_DURATION*.4);
    ctx.fillStyle=i%2?'#fff9de':'#efb95e';ctx.beginPath();
    ctx.moveTo(px,py-s);ctx.quadraticCurveTo(px+s*.25,py-s*.25,px+s,py);
    ctx.quadraticCurveTo(px+s*.25,py+s*.25,px,py+s);
    ctx.quadraticCurveTo(px-s*.25,py+s*.25,px-s,py);
    ctx.quadraticCurveTo(px-s*.25,py-s*.25,px,py-s);ctx.fill();
  }
  ctx.restore();return true;
}
module.exports={PLACE_DURATION,placeFeedbackPose,drawPlaceFeedback};
