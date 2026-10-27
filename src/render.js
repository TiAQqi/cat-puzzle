const COLORS = ['#ffd6d9','#d8efdd','#e6dcfa','#ffe4b8','#d7e9fa','#f8dbe9','#e9efc9','#f7d2b4','#b9e4e9','#dcc8b9'];
const {drawCatAnim,drawBoardCatIdle}=require('./catAnim');
function round(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.fill();
}
function label(ctx, text, x, y, size = 18, color = '#5b4741', align = 'left', weight = 'normal') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px sans-serif`; ctx.textAlign = align; ctx.fillText(text, x, y); ctx.textAlign = 'left';
}
function cat(ctx, x, y, scale = 1, color = '#f4ad79') {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(-19, -8); ctx.lineTo(-17, -25); ctx.lineTo(-5, -17);
  ctx.quadraticCurveTo(0, -19, 5, -17); ctx.lineTo(17, -25); ctx.lineTo(19, -8);
  ctx.quadraticCurveTo(25, 18, 0, 19); ctx.quadraticCurveTo(-25, 18, -19, -8); ctx.fill();
  ctx.fillStyle = '#f8c7bd'; ctx.beginPath(); ctx.moveTo(-15,-17);ctx.lineTo(-14,-10);ctx.lineTo(-8,-14);ctx.fill();
  ctx.beginPath();ctx.moveTo(15,-17);ctx.lineTo(14,-10);ctx.lineTo(8,-14);ctx.fill();
  ctx.fillStyle = '#523d3b'; ctx.beginPath(); ctx.arc(-7,1,1.6,0,7);ctx.arc(7,1,1.6,0,7);ctx.fill();
  ctx.strokeStyle = '#523d3b';ctx.lineWidth = 1.6;ctx.beginPath();ctx.moveTo(-3,8);ctx.quadraticCurveTo(0,11,3,8);ctx.stroke();
  ctx.fillStyle = '#ee938e';ctx.beginPath();ctx.arc(-13,7,3,0,7);ctx.arc(13,7,3,0,7);ctx.fill();
  ctx.restore();
}
function ellipse(ctx,x,y,rx,ry,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
function heroCat(ctx,x,y,scale=1,cheer=false) {
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  ellipse(ctx,0,88,105,17,'rgba(91,71,65,.13)');
  ctx.fillStyle='#8e817b';ctx.beginPath();ctx.moveTo(55,48);ctx.bezierCurveTo(125,35,117,105,74,93);ctx.lineWidth=19;ctx.strokeStyle='#8e817b';ctx.lineCap='round';ctx.stroke();
  ellipse(ctx,0,39,88,60,'#928780');ellipse(ctx,0,51,66,43,'#f9f5ee');
  ellipse(ctx,-58,80,24,13,'#f9f5ee');ellipse(ctx,58,80,24,13,'#f9f5ee');
  ctx.fillStyle='#887b75';ctx.beginPath();ctx.moveTo(-77,-19);ctx.lineTo(-69,-88);ctx.lineTo(-30,-55);ctx.quadraticCurveTo(0,-63,30,-55);ctx.lineTo(69,-88);ctx.lineTo(77,-19);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f3b9b2';ctx.beginPath();ctx.moveTo(-67,-36);ctx.lineTo(-63,-72);ctx.lineTo(-40,-50);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(67,-36);ctx.lineTo(63,-72);ctx.lineTo(40,-50);ctx.closePath();ctx.fill();
  ellipse(ctx,0,-10,82,63,'#978b84');
  ellipse(ctx,0,11,66,42,'#fcf8f1');
  ctx.fillStyle='#6c5a54';ctx.beginPath();ctx.moveTo(-33,-62);ctx.quadraticCurveTo(-20,-47,-20,-35);ctx.lineTo(-38,-40);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(33,-62);ctx.quadraticCurveTo(20,-47,20,-35);ctx.lineTo(38,-40);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(-9,-59);ctx.lineTo(0,-38);ctx.lineTo(9,-59);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#57443e';ctx.lineWidth=3.2;ctx.lineCap='round';ctx.beginPath();
  if(cheer){ctx.arc(-28,-9,6,Math.PI,0);ctx.moveTo(22,-9);ctx.arc(28,-9,6,Math.PI,0);}
  else{ctx.arc(-28,-8,7,0,Math.PI);ctx.moveTo(21,-8);ctx.arc(28,-8,7,0,Math.PI);}
  ctx.stroke();
  ellipse(ctx,0,5,5,3,'#d78d8a');
  ctx.beginPath();ctx.moveTo(0,9);ctx.quadraticCurveTo(-8,19,-17,12);ctx.moveTo(0,9);ctx.quadraticCurveTo(8,19,17,12);ctx.stroke();
  ellipse(ctx,-46,11,15,8,'rgba(241,156,149,.46)');ellipse(ctx,46,11,15,8,'rgba(241,156,149,.46)');
  ctx.strokeStyle='#cab5aa';ctx.lineWidth=1.7;for(const s of [-1,1]){
    ctx.beginPath();ctx.moveTo(s*47,8);ctx.lineTo(s*78,0);ctx.moveTo(s*48,16);ctx.lineTo(s*77,17);ctx.stroke();
  }
  if(cheer){
    ellipse(ctx,-91,34,21,27,'#f9f5ee');ellipse(ctx,91,34,21,27,'#f9f5ee');
    for(const side of [-1,1]){ellipse(ctx,side*91,27,8,7,'#efa9a5');ellipse(ctx,side*82,13,4,5,'#efa9a5');ellipse(ctx,side*100,13,4,5,'#efa9a5');}
  }
  ctx.restore();
}
function homeBackdrop(ctx) {
  ctx.fillStyle='#faf5ee';ctx.fillRect(0,0,390,844);
  ctx.fillStyle='#fffaf4';
  for(let row=0;row<14;row++)for(let col=0;col<7;col++){
    const x=col*58-8,y=row*58+15;
    round(ctx,x,y,53,53,12,(row+col)%5===0?'#f8eee5':'#fffaf4');
  }
  ctx.fillStyle='rgba(255,223,190,.32)';ctx.beginPath();ctx.arc(25,820,130,0,7);ctx.fill();
  ctx.fillStyle='rgba(218,235,216,.42)';ctx.beginPath();ctx.arc(375,70,120,0,7);ctx.fill();
}
function button(ctx, x, y, w, h, text, color, ink = '#5b4741') {
  round(ctx, x, y + 4, w, h, 21, '#e8d5c9'); round(ctx, x, y, w, h, 21, color);
  label(ctx, text, x + w / 2, y + h / 2 + 7, 20, ink, 'center', 'bold');
}
function formatTime(ms) { const s = Math.floor(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`; }
function fish(ctx,x,y,alive=true){
  ctx.save();ctx.translate(x,y);ctx.fillStyle=alive?'#eead68':'#d7d1c9';
  ctx.beginPath();ctx.ellipse(0,0,12,8,0,0,7);ctx.fill();
  ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(21,-9);ctx.lineTo(21,9);ctx.closePath();ctx.fill();
  ellipse(ctx,-6,-2,1.5,1.5,'#6c4c43');ctx.restore();
}
function ruleDiagram(ctx,x,y,type){
  const tile=8,gap=2;
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const px=x+col*(tile+gap),py=y+row*(tile+gap),center=row===1&&col===1;
    const crossed=!center&&(type!==1||row===1||col===1);
    round(ctx,px,py,tile,tile,2,center?'#9f7868':type===2&&((row+col)%2)?'#d5bda9':'#bd917b');
    if(center){
      ctx.fillStyle='#fffdf8';ctx.beginPath();ctx.arc(px+4,py+4.6,2.4,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(px+1.8,py+3);ctx.lineTo(px+2.2,py+1);ctx.lineTo(px+3.6,py+2.7);
      ctx.moveTo(px+4.4,py+2.7);ctx.lineTo(px+5.8,py+1);ctx.lineTo(px+6.2,py+3);ctx.fill();
    }else if(crossed){
      ctx.strokeStyle='#fffdf8';ctx.lineWidth=1.5;ctx.lineCap='round';ctx.beginPath();
      ctx.moveTo(px+2,py+2);ctx.lineTo(px+6,py+6);ctx.moveTo(px+6,py+2);ctx.lineTo(px+2,py+6);ctx.stroke();
    }
  }
}
function ruleHints(ctx){
  round(ctx,13,175,364,76,20,'#fffdf8');
  const cards=[['同色只放','一只猫'],['每行每列','各一只'],['猫咪之间','不相邻']];
  for(let i=0;i<3;i++){
    const x=20+i*117;
    round(ctx,x,181,111,64,12,i===1?'#f8f4f0':'#fff6ef');
    ruleDiagram(ctx,x+8,198,i);
    label(ctx,cards[i][0],x+43,210,11,'#805951','left','bold');
    label(ctx,cards[i][1],x+43,227,11,'#805951','left','bold');
  }
}
function deductionCard(ctx,step){
  round(ctx,13,175,364,76,20,'#fffdf8');
  round(ctx,20,181,350,64,13,'#fff0dd');
  label(ctx,step.title,31,198,14,'#805951','left','bold');
  label(ctx,'收起',347,198,12,'#805951','center');
  step.lines.forEach((line,i)=>label(ctx,line,31,218+i*17,12,'#805951'));
}
function hintOutline(ctx,x,y,tile,radius,color){
  ctx.save();
  round(ctx,x+1.5,y+1.5,tile-3,tile-3,Math.max(2,radius-1),'rgba(255,255,255,0)');
  ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.stroke();ctx.restore();
}
function sparkles(ctx,age,count=22){
  for(let i=0;i<count;i++){
    const x=(i*137+39)%390,y=((age*.07+i*73)%790)-70;
    ctx.save();ctx.translate(x,y);ctx.rotate(i*.7+age*.002);ctx.fillStyle=COLORS[i%COLORS.length];ctx.fillRect(-4,-7,8,14);ctx.restore();
  }
}
function render(ctx, state, width, height, sharedCanvas, assets = {}, safeTop = 0) {
  const sx = width / 390, sy = (height-safeTop) / 844;
  ctx.save();
  ctx.fillStyle = '#faf5ee'; ctx.fillRect(0, 0, width, height);
  if(state.screen==='home'){
    ctx.save();ctx.scale(sx,height/844);
    homeBackdrop(ctx);
    ctx.restore();
  }
  ctx.translate(0,safeTop); ctx.scale(sx, sy);
  if (state.screen === 'opening') {
    const progress=Math.min(1,(Date.now()-(state.openingStartedAt||Date.now()))/2800);
    ctx.fillStyle='#faf5ee';ctx.fillRect(0,0,390,844);
    ctx.save();ctx.globalAlpha=Math.min(1,progress*4);
    label(ctx,'把忙碌放在一旁，',195,253,25,'#805951','center','bold');
    label(ctx,'和小猫慢慢想一格。',195,291,25,'#805951','center','bold');
    ctx.restore();
    round(ctx,47,536,296,12,6,'#e8ded5');
    if(progress>0)round(ctx,47,536,296*progress,12,6,'#f29a69');
    if(assets.catFace)ctx.drawImage(assets.catFace,Math.min(324,39+276*progress),494,43,41);
    else cat(ctx,62+276*progress,514,.65);
    label(ctx,'喵了个占',195,647,43,'#80513f','center','bold');
    label(ctx,'一只猫，一格好心情',195,679,16,'#ab8b7e','center');
  } else if (state.screen === 'home') {
    round(ctx,24,55,342,72,26,'rgba(255,253,248,.94)');
    if(assets.catFace)ctx.drawImage(assets.catFace,33,63,52,49);else cat(ctx,59,88,1);
    label(ctx,`下一站 · 第 ${Math.min(state.unlocked+1,state.totalLevels)} 关`,99,85,18,'#6c4c43','left','bold');
    label(ctx,'来和小猫一起解开方格',99,109,13,'#a58c80');
    label(ctx,'⚙',339,101,26,'#805951','center');
    label(ctx,'喵了个占',195,201,43,'#80513f','center','bold');
    label(ctx,'一只猫，一格好心情',195,230,15,'#a58c80','center');
    ctx.fillStyle='rgba(255,255,255,.53)';ctx.beginPath();ctx.arc(195,396,127,0,7);ctx.fill();
    if(!drawCatAnim(ctx,assets,'idle',Date.now()-(state.homeStartedAt||0),104,250,182,273,'catIdle'))heroCat(ctx,195,405,1.1);
    button(ctx,45,557,300,66,'继续闯关','#ffa68f','#fff');
    button(ctx,45,638,300,66,'今日挑战','#bde5d3');
    button(ctx,45,719,145,58,'关卡选择','#f8e2bd');
    button(ctx,200,719,145,58,'好友榜','#e6d9f4');
  } else if (state.screen === 'settings') {
    label(ctx,'‹',28,70,36);label(ctx,'游戏设置',195,70,30,'#6c4c43','center','bold');
    cat(ctx,195,163,2.2);
    button(ctx,42,240,306,70,`震动反馈  ${state.haptics?'开':'关'}`,'#d8efdd');
    button(ctx,42,335,306,70,`游戏音效  ${state.sound?'开':'关'}`,'#ffe4b8');
    label(ctx,'可以随时回来调整，玩得舒服最重要',195,460,16,'#9a8076','center');
  } else if (state.screen === 'levels') {
    label(ctx,'‹',28,70,36);label(ctx,'选择关卡',195,70,30,'#6c4c43','center','bold');
    const pageCount = Math.ceil(state.totalLevels / 20);
    for (let slot = 0; slot < 20; slot++) {
      const i = state.levelPage * 20 + slot;
      if (i >= state.totalLevels) break;
      const x = 33 + (slot % 5) * 67, y = 153 + Math.floor(slot / 5) * 83;
      const unlocked = i <= state.unlocked;
      round(ctx,x,y,56,58,16,unlocked ? COLORS[Math.floor(i / 10) % COLORS.length] : '#e8e3dc');
      label(ctx,unlocked ? String(i + 1) : '🔒',x+28,y+38,21,unlocked?'#6c4c43':'#aaa','center','bold');
    }
    label(ctx,`第 ${state.levelPage + 1} / ${pageCount} 页`,195,566,19,'#9a8076','center');
    button(ctx,33,625,145,65,'上一页','#f8e2bd');
    button(ctx,212,625,145,65,'下一页','#bde5d3');
    label(ctx,'5×5 → 10×10  ·  越往后越难',195,745,17,'#9a8076','center');
  } else if (state.screen === 'play') {
    const board = state.board, n = board.size, cell = Math.min(62, (n>=8?350:332)/n), size = cell*n;
    label(ctx,'‹',28,61,36);label(ctx,`用时 ${formatTime(state.elapsed)}`,195,61,34,'#6c4c43','center','bold');
    for(const x of [25,145,265])round(ctx,x,91,100,66,18,'#fffdf8');
    label(ctx,'关卡',75,112,14,'#9a8076','center');
    label(ctx,state.daily?'每日':String(state.level + 1),75,143,24,'#6c4c43','center','bold');
    label(ctx,'猫咪',195,112,14,'#9a8076','center');
    label(ctx,`${state.cats.size}/${n}`,195,143,24,'#6c4c43','center','bold');
    label(ctx,'鱼干',315,112,14,'#9a8076','center');
    label(ctx,state.daily?'∞':`${Math.max(0,3-state.errors)}/3`,315,143,24,'#6c4c43','center','bold');
    if(state.hintPreview)deductionCard(ctx,state.hintPreview);else ruleHints(ctx);
    const left = (390-size)/2, top = 260 + Math.max(0,7-n)*14;
    const gap=Math.max(4,Math.round(cell*.085)),tile=cell-gap,radius=Math.min(9,tile*.16);
    state.boardRect = {left,top,cell,size};
    round(ctx,left-8,top-8,size+16,size+16,19,'#fffdf8');
    const evidence=new Set(state.hintPreview?.evidence||[]),targets=new Set(state.hintPreview?.cells||[]);
    for (let r=0;r<n;r++) for(let c=0;c<n;c++) {
      const index=r*n+c, x=left+c*cell, y=top+r*cell;
      round(ctx,x+gap/2,y+gap/2,tile,tile,radius,COLORS[board.regions[index]%COLORS.length]);
      if(state.hintPreview&&!evidence.has(index)&&!targets.has(index))round(ctx,x+gap/2,y+gap/2,tile,tile,radius,'rgba(255,253,248,.48)');
      const marked=state.marks.has(index),eraseAt=state.eraseAnimations?.get(index);
      if (marked||eraseAt!==undefined&&Date.now()-eraseAt<220) {
        const started=marked?state.markAnimations?.get(index):eraseAt;
        const age=started===undefined?999:Date.now()-started;
        if(!marked||age>=0){
        const t=Math.min(1,Math.max(0,age)/220);
        const pop=marked?(age<260 ? .62+.38*(1-(1-t)**3)+.1*Math.sin(t*Math.PI) : 1):Math.max(.05,1-Math.max(0,age)/220);
        ctx.save();ctx.globalAlpha=marked?(age<220 ? .35+.65*t : 1):Math.max(0,1-Math.max(0,age)/220);
        ctx.translate(x+cell/2,y+cell/2);ctx.scale(pop,pop);ctx.translate(-x-cell/2,-y-cell/2);
        ctx.strokeStyle='#fffdf8';ctx.lineWidth=Math.max(5,cell*.12);ctx.lineCap='round';
        ctx.shadowColor='rgba(74,54,50,.3)';ctx.shadowBlur=3;
        const pad=cell*.27;
        ctx.beginPath();ctx.moveTo(x+pad,y+pad);ctx.lineTo(x+cell-pad,y+cell-pad);
        ctx.moveTo(x+cell-pad,y+pad);ctx.lineTo(x+pad,y+cell-pad);ctx.stroke();ctx.restore();
        }
      }
      if (state.cats.has(index)) {
        const placedAt=state.placeAnimations?.get(index);
        const age=placedAt!==undefined?Date.now()-placedAt:state.fx?.type==='place'&&state.fx.index===index?Date.now()-state.fx.at:Infinity;
        const pop=age<260 ? 0.72+0.28*Math.min(1,age/180)+0.10*Math.sin(Math.min(1,age/260)*Math.PI) : 1;
        if(assets.catFace){
          const icon=tile*.94*pop;
          const ix=x+(cell-icon)/2,iy=y+(cell-icon)/2-1;
          if(age<1000){
            if(!drawCatAnim(ctx,assets,'faceHappy',age,ix,iy,icon,icon*.91,'catFaceHappy'))ctx.drawImage(assets.catFace,ix,iy,icon,icon*.91);
          }else{
            const clock=Date.now()-(state.boardStartedAt||0);
            const strength=state.hintPreview||state.settingsOpen?0:Math.min(1,(Number.isFinite(age)?age-1000:clock)/450);
            drawBoardCatIdle(ctx,assets,clock,index,ix,iy,icon,icon*.91,strength);
          }
        }else cat(ctx,x+cell/2,y+cell*.56,cell/44*pop,board.givens.includes(index)?'#e8a27d':'#f4ad79');
      }
      if (state.error===index) round(ctx,x+gap/2,y+gap/2,tile,tile,radius,'rgba(238,92,105,.36)');
      if(evidence.has(index))hintOutline(ctx,x+gap/2,y+gap/2,tile,radius,'#9a786d');
      if(targets.has(index)){
        hintOutline(ctx,x+gap/2,y+gap/2,tile,radius,'#c76c32');
        if(state.hintPreview.type==='place'){
          ctx.save();ctx.globalAlpha=.55;
          if(assets.catFace)ctx.drawImage(assets.catFace,x+cell*.15,y+cell*.15,cell*.7,cell*.64);
          else cat(ctx,x+cell/2,y+cell*.54,cell/58);
          ctx.restore();
        }else if(!marked){
          ctx.save();ctx.strokeStyle='#c76c32';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();
          ctx.moveTo(x+cell*.35,y+cell*.35);ctx.lineTo(x+cell*.65,y+cell*.65);
          ctx.moveTo(x+cell*.65,y+cell*.35);ctx.lineTo(x+cell*.35,y+cell*.65);ctx.stroke();ctx.restore();
        }
      }
    }
    if(state.clearFx){
      const age=Date.now()-state.clearFx.at;
      if(age>=0&&age<650){
        const fade=Math.min(1,age/90,Math.max(0,(650-age)/210));
        ctx.save();
        const lit=new Set();
        for(const row of state.clearFx.rows)for(let col=0;col<n;col++)lit.add(row*n+col);
        for(const col of state.clearFx.cols)for(let row=0;row<n;row++)lit.add(row*n+col);
        for(const index of lit){
          const row=Math.floor(index/n),col=index%n;
          const position=state.clearFx.rows.includes(row)?col:row;
          const distance=Math.abs(position/(n-1)-age/430);
          ctx.globalAlpha=fade*Math.max(0,.48-distance*1.5);
          round(ctx,left+col*cell+gap/2,top+row*cell+gap/2,tile,tile,radius,'#fff2b2');
        }
        ctx.restore();
        const pop=Math.min(1,.85+age/600),bannerY=top+size+22;
        ctx.save();ctx.globalAlpha=fade;ctx.translate(195,bannerY);ctx.scale(pop,pop);
        round(ctx,-93,-15,186,30,15,'#ef9e65');
        label(ctx,state.clearFx.rows.length+state.clearFx.cols.length>1?'DOUBLE CLEAR!':'CLEAR!',0,6,18,'#fffdf8','center','bold');
        ctx.restore();
      }
    }
    const y=top+size+45;
    const hintLabel=state.hintPreview?(state.hintPreview.type==='place'?'放在这里':'标记排除'):'提示';
    button(ctx,24,y,106,66,'撤销','#ffe5c8');button(ctx,142,y,106,66,hintLabel,'#e5d6f6');button(ctx,260,y,106,66,'设置','#ccebdc');
    label(ctx,state.hintPreview?'先看看线索，再点紫色按钮确认':'轻点标记  ·  双击放猫',195,y+105,state.hintPreview?14:16,'#9a8076','center');
    if (state.toast) label(ctx,state.toast,195,814,15,'#d8756b','center');
    if(state.tutorialStep>=0){
      const step=state.tutorialStep;
      ctx.fillStyle='rgba(57,42,39,.58)';ctx.fillRect(0,0,390,844);
      if(step>0){
        const i=step===1?state.tutorialMark:state.tutorialPlace,c=i%n,r=Math.floor(i/n),tx=left+c*cell,ty=top+r*cell;
        round(ctx,tx+gap/2,ty+gap/2,tile,tile,radius,COLORS[board.regions[i]%COLORS.length]);
        ctx.strokeStyle='#fff5cc';ctx.lineWidth=4+Math.sin(Date.now()/200)*1.5;ctx.strokeRect(tx+2,ty+2,cell-4,cell-4);
        label(ctx,'☝',tx+cell*.83,ty+cell*.9+Math.sin(Date.now()/250)*5,28,'#fff','center');
      }
      round(ctx,27,565,336,165,27,'#fff9ed');
      label(ctx,step===0?'欢迎来到喵了个占':step===1?'先做一个排除标记':'再放进一只猫',195,608,23,'#6c4c43','center','bold');
      label(ctx,step===0?'每行、每列、每个颜色都只能有一只猫':step===1?'轻点发光的格子，画上 ×':'点发光的格子放猫（正式游戏双击）',195,641,15,'#8a7168','center');
      if(step===0)button(ctx,91,659,208,50,'开始练习','#bde5d3');
    }
    if (state.settingsOpen) {round(ctx,36,350,318,195,25,'#fffdf8');label(ctx,'游戏设置',195,391,23,'#6c4c43','center','bold');label(ctx,`震动反馈：${state.haptics?'开':'关'}`,195,438,20,'#6c4c43','center');label(ctx,`游戏音效：${state.sound?'开':'关'}`,195,499,20,'#6c4c43','center');}
  } else if (state.screen === 'result') {
    const age=Date.now()-(state.fx?.at||0);
    round(ctx,33,80,324,445,30,'#fffdf8');
    const reveal=Math.min(1,age/350),bounce=Math.sin(age/260)*3;
    ctx.save();ctx.globalAlpha=reveal;
    if(!drawCatAnim(ctx,assets,'happy',age,91,98+bounce,208,312,'catHappy'))heroCat(ctx,195,230,1.15,true);
    ctx.restore();
    if(age<6000)sparkles(ctx,age,27);
    label(ctx,'喵！挑战完成',195,428,30,'#6c4c43','center','bold');
    label(ctx,`用时 ${formatTime(state.elapsed)}`,195,468,25,'#de8a6d','center','bold');
    label(ctx,state.daily?'今日挑战已完成':`本关最快 ${formatTime(state.bestTime||state.elapsed)}`,195,502,16,'#9a8076','center');
    if (state.daily) {
      button(ctx,48,548,294,65,'查看好友榜','#bde5d3');
    } else button(ctx,48,548,294,65,state.level + 1 < state.totalLevels ? '下一关' : '全部通关', '#ffa68f','#fff');
    button(ctx,48,640,294,58,'返回首页','#fffdf8');
  } else if(state.screen==='fail'){
    round(ctx,33,80,324,445,30,'#fffdf8');
    const age=Date.now()-(state.fx?.at||0);
    if(assets.catIdle)ctx.drawImage(assets.catIdle,91,98+Math.sin(age/500)*2,208,312);
    else heroCat(ctx,195,230,1.15);
    label(ctx,'小鱼干用完啦',195,428,30,'#6c4c43','center','bold');
    label(ctx,'再试一次，猫咪等着你',195,474,18,'#9a8076','center');
    button(ctx,48,548,294,65,'重试本关','#ffa68f','#fff');
    button(ctx,48,640,294,58,'返回首页','#fffdf8');
  } else if (state.screen === 'rank') {
    label(ctx,'‹',28,70,36);label(ctx,'今日好友榜',195,70,30,'#6c4c43','center','bold');
    if(state.rankTime)label(ctx,`我的今日用时  ${formatTime(state.rankTime)}`,195,106,17,'#9a8076','center');
    round(ctx,20,135,350,555,24,'#fffdf8');
    if (state.rankReady && sharedCanvas) ctx.drawImage(sharedCanvas,0,0,sharedCanvas.width||720,sharedCanvas.height||850,29,151,332,523);
    else label(ctx,'正在读取好友用时…',195,275,19,'#9a8076','center');
    button(ctx,25,730,160,62,state.rankStatus==='denied'?'打开设置':'重试','#ffe4b8');
    button(ctx,205,730,160,62,'返回首页','#bde5d3');
  }
  ctx.restore();
}
module.exports = { render, formatTime };
