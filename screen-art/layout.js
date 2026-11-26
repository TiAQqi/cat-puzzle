const {CATS}=require('../src/adoption');
const SCALE=390/853;
const TRACK_ORDER=[1,2,0];
const GRID={x:45,y:622,w:185,h:234,dx:194,dy:238};
function entries(state){
  const adoption=state.adoption||{selected:-1,claimed:[],completed:0};
  const all=[{id:-1,name:'小墨',portrait:0,ready:true,claimed:true},...CATS.map((cat,id)=>({id,name:cat.name,portrait:id+1,ready:adoption.completed>=cat.level,claimed:adoption.claimed.includes(id),level:cat.level})),...Array.from({length:7},(_,i)=>({id:null,name:'???',portrait:i,ready:false,claimed:false,future:true}))];
  return all.filter(entry=>state.collectionFilter===1?entry.ready:state.collectionFilter===2?!entry.ready:true);
}
function collectionAction(x,y,state){
  x/=SCALE;y/=SCALE;
  if(x<145&&y>=245&&y<365)return {type:'home'};
  if(y>=500&&y<590&&x>=75&&x<780)return {type:'filter',value:Math.min(2,Math.floor((x-75)/235))};
  if(y>=1610&&y<1765){if(x<310)return {type:'levels'};if(x>545)return {type:'rewards'};return null;}
  const col=Math.floor((x-GRID.x)/GRID.dx),row=Math.floor((y-GRID.y)/GRID.dy);
  if(col<0||col>3||row<0||row>3||x>GRID.x+col*GRID.dx+GRID.w||y>GRID.y+row*GRID.dy+GRID.h)return null;
  const entry=entries(state)[row*4+col];return entry?{type:'cat',entry}:null;
}
function settingsAction(x,y){
  x/=SCALE;y/=SCALE;
  if(x<80||x>780)return null;
  if(y>=445&&y<=538)return 'music';
  if(y>=548&&y<=641)return 'sound';
  if(y>=650&&y<=744)return 'haptics';
  if(y>=797&&y<=869)return x>=327&&x<396?'musicDown':x>700&&x<779?'musicUp':null;
  if(y>=873&&y<=947)return x>=327&&x<396?'soundDown':x>700&&x<779?'soundUp':null;
  for(let row=0;row<3;row++)if(y>=1055+row*111&&y<=1158+row*111)return TRACK_ORDER[row];
  if(y>=1510&&y<=1648){const col=Math.min(2,Math.floor((x-80)/232));if(col>=0)return `mode:${['list','single','shuffle'][col]}`;}
  return null;
}
module.exports={SCALE,TRACK_ORDER,GRID,entries,collectionAction,settingsAction};
