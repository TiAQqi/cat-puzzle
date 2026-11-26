const REWARDS = [{ days: 3, name: '暖心猫爪', color: '#e5ab86' }, { days: 7, name: '闪闪星星', color: '#e7bd65' }, { days: 14, name: '小花陪伴', color: '#df9eae' }];
function validDate(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const stamp=Date.parse(`${key}T00:00:00Z`);
  return Number.isFinite(stamp)&&new Date(stamp).toISOString().slice(0,10)===key;
}
function dailyRecords(source,today) {
  return Object.fromEntries(Object.entries(source||{}).filter(([key,time])=>validDate(key)&&key<=today&&Number.isFinite(time)&&time>0));
}
function shiftMonth(month,offset) {
  const date=new Date(`${month}-01T00:00:00Z`);date.setUTCMonth(date.getUTCMonth()+offset);
  return date.toISOString().slice(0,7);
}
function monthDays(month) {
  const start=new Date(`${month}-01T00:00:00Z`),offset=(start.getUTCDay()+6)%7;
  const count=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
  return Array.from({length:count},(_,i)=>({key:`${month}-${String(i+1).padStart(2,'0')}`,day:i+1,
    x:34+(i+offset)%7*46,y:240+Math.floor((i+offset)/7)*44}));
}
function calendarPlayMode(state) {
  const selected = state?.calendarDate || state?.calendarToday;
  const today = state?.calendarToday;
  const done = Boolean(state?.dailyRecords?.[selected]);
  if (selected && today && selected < today && !done) return 'makeup';
  if (selected === today && done) return 'result';
  return 'play';
}
function calendarAction(x,y,state) {
  if(y<100&&x<75)return 'back';
  if(y>=150&&y<=194){if(x>=34&&x<=84)return 'previous';if(x>=306&&x<=356)return 'next';}
  if(y>=710&&y<=774&&x>=42&&x<=348)return calendarPlayMode(state)==='makeup'?'makeup':'play';
  if(y>=786&&y<=832&&x>=70&&x<=320&&state?.calendarDate===state?.calendarToday&&state?.dailyRecords?.[state.calendarToday])return 'retryToday';
  if(y>=612&&y<=676)for(let i=0;i<3;i++)if(x>=34+i*110&&x<136+i*110)return {reward:i};
  return monthDays(state.calendarMonth).find(day=>x>=day.x&&x<day.x+44&&y>=day.y&&y<day.y+44&&day.key<=state.calendarToday)?.key||null;
}
function paw(ctx,x,y,size,color) {
  ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y+size*.15,size*.27,size*.22,0,0,Math.PI*2);ctx.fill();
  for(const [dx,dy] of [[-.3,-.13],[-.12,-.3],[.12,-.3],[.3,-.13]]){
    ctx.beginPath();ctx.ellipse(x+dx*size,y+dy*size,size*.1,size*.13,dx,0,Math.PI*2);ctx.fill();
  }
}
function drawDailyDecoration(ctx,index,x,y,size=32) {
  const reward=REWARDS[index];if(!reward)return;
  if(index===0){paw(ctx,x,y,size,reward.color);return;}
  ctx.fillStyle=reward.color;
  if(index===1){
    ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=size*(i%2?.23:.48);if(i)ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);else ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();ctx.fill();
  }else{
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*size*.25,y+Math.sin(a)*size*.25,size*.2,size*.2,0,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#f7d785';ctx.beginPath();ctx.arc(x,y,size*.15,0,Math.PI*2);ctx.fill();
  }
}
function renderDailyCalendar(ctx,state,{round,label,button,formatTime}) {
  const records=state.dailyRecords||{},count=Object.keys(records).length,today=state.calendarToday;
  label(ctx,'‹',28,70,36);label(ctx,'猫爪日历',195,70,30,'#6c4c43','center','bold');
  label(ctx,`累计完成 ${count} 天 · 每一天都算数`,195,111,17,'#95796b','center');
  round(ctx,22,139,346,441,24,'#fffdf8');
  label(ctx,'‹',58,180,28,state.calendarMonth>state.calendarMin?'#80513f':'#d9cec5','center');
  label(ctx,`${state.calendarMonth.slice(0,4)} 年 ${Number(state.calendarMonth.slice(5))} 月`,195,178,22,'#80513f','center','bold');
  label(ctx,'›',332,180,28,state.calendarMonth<today.slice(0,7)?'#80513f':'#d9cec5','center');
  ['一','二','三','四','五','六','日'].forEach((day,i)=>label(ctx,day,56+i*46,220,15,'#9a8076','center'));
  for(const day of monthDays(state.calendarMonth)){
    if(day.key===state.calendarDate)round(ctx,day.x,day.y,44,42,13,'#f5dfca');
    else if(day.key===today)round(ctx,day.x,day.y,44,42,13,'#f5eee5');
    if(records[day.key])paw(ctx,day.x+22,day.y+22,32,'#59cfaa');
    ctx.save();ctx.textBaseline='middle';
    label(ctx,String(day.day),day.x+22,day.y+21,16,day.key>today?'#d3c8be':'#6c4c43','center',records[day.key]?'bold':'normal');
    ctx.restore();
  }
  const selected=state.calendarDate,time=records[selected];
  label(ctx,`${selected.slice(5).replace('-','月')}日 · ${time?`完成用时 ${formatTime(time)}`:selected===today?'今天还没盖章':'当天未完成'}`,195,548,16,'#80513f','center');
  label(ctx,'累计奖励 · 点击佩戴，再点可取下',195,600,15,'#95796b','center');
  REWARDS.forEach((reward,i)=>{
    const unlocked=count>=reward.days,x=34+i*110;
    round(ctx,x,612,102,64,16,state.dailyDecoration===i?'#d8efdd':unlocked?'#fffdf8':'#ede7df');
    label(ctx,reward.name,x+51,636,15,unlocked?'#80513f':'#aa9c91','center');
    label(ctx,unlocked?(state.dailyDecoration===i?'已佩戴':'已解锁'):`${count}/${reward.days} 天`,x+51,660,13,'#95796b','center');
  });
  const mode=calendarPlayMode(state);
  const ctaText=state.dailyAdPending?'广告加载中…':mode==='makeup'?'看广告补打这一天':records[today]?'查看今日成绩':'开始今日挑战';
  button(ctx,42,710,306,64,ctaText,mode==='makeup'?'#bde5d3':'#f49c81',mode==='makeup'?'#6c4c43':'#fffdf8');
  if(state.toast)label(ctx,state.toast,195,814,14,'#d8756b','center');
  else if(selected===today&&records[today]){
    round(ctx,78,788,234,40,16,'#f5eee5');
    label(ctx,state.dailyAdPending?'广告加载中…':'看广告重刷今日用时',195,814,14,'#80513f','center','bold');
  }else label(ctx,'漏一天也没关系，印章和奖励都会留下',195,807,14,'#9a8076','center');
}
module.exports={REWARDS,validDate,dailyRecords,shiftMonth,monthDays,calendarPlayMode,calendarAction,paw,drawDailyDecoration,renderDailyCalendar};
