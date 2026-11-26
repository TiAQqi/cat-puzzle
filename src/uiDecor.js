// Lightweight Canvas artwork: shared line icons, wordmark and home scenery.
function icon(ctx,type,x,y,size=24,color='#765d50') {
  ctx.save();ctx.translate(x,y);ctx.scale(size/24,size/24);
  ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
  if(type==='undo'){
    ctx.moveTo(-8,-3);ctx.lineTo(-8,-9);ctx.moveTo(-8,-3);ctx.lineTo(-2,-3);
    ctx.moveTo(-8,-3);ctx.bezierCurveTo(-2,-13,12,-6,8,3);ctx.quadraticCurveTo(5,10,-3,7);
  }else if(type==='hint'){
    ctx.arc(0,-3,6,0,Math.PI*2);ctx.moveTo(-3,3);ctx.lineTo(-3,7);ctx.lineTo(3,7);ctx.lineTo(3,3);
    ctx.moveTo(-2,10);ctx.lineTo(2,10);ctx.moveTo(0,-12);ctx.lineTo(0,-14);
    ctx.moveTo(-10,-7);ctx.lineTo(-12,-8);ctx.moveTo(10,-7);ctx.lineTo(12,-8);
  }else if(type==='settings'){
    ctx.arc(0,0,7,0,Math.PI*2);ctx.moveTo(3,0);ctx.arc(0,0,3,0,Math.PI*2);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.moveTo(Math.cos(a)*7,Math.sin(a)*7);ctx.lineTo(Math.cos(a)*10,Math.sin(a)*10);}
  }else if(type==='levels'){
    for(const a of [-6,3])for(const b of [-6,3])ctx.rect(a,b,5,5);
  }else if(type==='rank'){
    ctx.moveTo(-9,8);ctx.lineTo(-9,0);ctx.lineTo(-3,0);ctx.lineTo(-3,-7);ctx.lineTo(3,-7);ctx.lineTo(3,3);ctx.lineTo(9,3);ctx.lineTo(9,8);ctx.closePath();
  }else if(type==='daily'){
    ctx.rect(-8,-8,16,17);ctx.moveTo(-8,-3);ctx.lineTo(8,-3);ctx.moveTo(-4,-11);ctx.lineTo(-4,-6);ctx.moveTo(4,-11);ctx.lineTo(4,-6);ctx.moveTo(-4,3);ctx.lineTo(-1,6);ctx.lineTo(5,0);
  }else if(type==='collection'){
    ctx.moveTo(-8,-3);ctx.lineTo(-7,-10);ctx.lineTo(-2,-7);ctx.quadraticCurveTo(0,-8,2,-7);ctx.lineTo(7,-10);ctx.lineTo(8,-3);ctx.quadraticCurveTo(10,9,0,9);ctx.quadraticCurveTo(-10,9,-8,-3);ctx.moveTo(-3,0);ctx.lineTo(-3,.5);ctx.moveTo(3,0);ctx.lineTo(3,.5);ctx.moveTo(-2,4);ctx.quadraticCurveTo(0,6,2,4);
  }else{
    for(const a of [-7,0,7]){ctx.moveTo(a+1.3,0);ctx.arc(a,0,1.3,0,Math.PI*2);}
  }
  ctx.stroke();ctx.restore();
}
function wordmark(ctx,label){label(ctx,'喵了个占',195,85,38,'#80513f','center','bold');}
function homeScene(){}
function toolButton(ctx,round,label,x,y,type,text,active=false,art=null,fontFamily='sans-serif') {
  const center=x+53;
  if(art){
    const index=type==='undo'?0:type==='hint'?1:2;
    // The three plaques are not centered inside their equal-width atlas cells.
    // These anchors refer to the colored plaque centers in the 432 × 144 atlas.
    const anchorX=[79.5,70.5,61.5][index]/144;
    ctx.drawImage(art,index*art.width/3,0,art.width/3,art.height,center-102*anchorX,y-6,102,102);
    const fontSize=text.length>3?11:15,centerY=y-6+102*110/144;
    ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign='left';
    ctx.font=`${fontSize}px ${fontFamily}`;ctx.fillStyle='#fff7e8';
    const metrics=ctx.measureText(text);
    if(metrics&&Number.isFinite(metrics.actualBoundingBoxAscent)&&Number.isFinite(metrics.actualBoundingBoxDescent)&&Number.isFinite(metrics.actualBoundingBoxLeft)&&Number.isFinite(metrics.actualBoundingBoxRight)){
      ctx.fillText(text,center-(metrics.actualBoundingBoxRight-metrics.actualBoundingBoxLeft)/2,centerY+(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
    }else{
      ctx.textAlign='center';ctx.fillText(text,center,centerY+fontSize*.36);
    }
    ctx.restore();
    return;
  }
  ctx.fillStyle=active?'#e4c487':'#e8dfd2';ctx.beginPath();ctx.arc(center,y+25,26,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=active?'#fff8e7':'#fffdf8';ctx.beginPath();ctx.arc(center,y+25,24.5,0,Math.PI*2);ctx.fill();
  icon(ctx,type,center,y+24,23);
  label(ctx,text,center,y+68,14,'#765d50','center','bold');
}
module.exports={icon,wordmark,homeScene,toolButton};
