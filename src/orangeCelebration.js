// Articulated poses: contact, compression, crouch, rebound, smile, overshoot,
// eyes reopening, settled. Foot anchors compensate for atlas registration drift.
const ANCHORS = [[232,497],[227.5,497],[219.5,497],[216,497],[234,471],[228,471],[222.5,471],[215.5,471]];
const TIMELINE = [[0,7],[110,3],[190,2],[270,1],[350,0],[900,0],[960,1],[1030,2],[1140,3],[1270,4],[1430,5],[1600,6],[1750,7]];
function celebrationPose(age) {
  const t = Math.max(0, Number.isFinite(age) ? age : 0);
  let frame = 7;
  for (const [at,index] of TIMELINE) { if (t < at) break; frame = index; }
  const airborne = t > 300 && t < 900;
  const flight = airborne ? (t - 300) / 600 : 0;
  const lift = airborne ? 4 * flight * (1 - flight) * 34 : 0;
  return { frame, lift, shadowScale: 1 - lift / 100, shadowAlpha: .19 - lift / 400,
    breath: t >= 1750 ? Math.sin((t - 1750) / 650) * .005 : 0 };
}
function drawOrangeCelebration(ctx, sheet, x, y, w, h, age, metadata = {}) {
  const pose = celebrationPose(age), [ax,ay] = (metadata.anchors || ANCHORS)[pose.frame];
  const footX = x + w * .59, footY = y + h * .967;
  ctx.save();
  ctx.fillStyle = `rgba(104,72,46,${pose.shadowAlpha})`;
  ctx.beginPath(); ctx.ellipse(footX,footY+3,w*.29*pose.shadowScale,h*.025*pose.shadowScale,0,0,Math.PI*2);ctx.fill();
  ctx.translate(footX,footY-pose.lift); ctx.scale(1,1+pose.breath);
  // Crop the inter-row gutter so a neighbouring ear cannot flash at the feet.
  const sw=(sheet.width||1536)/4, sh=(sheet.height||1024)/2;
  const crop = metadata.cropHeight || 502;
  ctx.drawImage(sheet,(pose.frame%4)*sw,Math.floor(pose.frame/4)*sh,sw,sh*crop/512,
    -ax/384*w,-ay/512*h,w,h*crop/512);
  ctx.restore();
}
module.exports = { celebrationPose, drawOrangeCelebration, ANCHORS };
