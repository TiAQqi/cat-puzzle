const canvas = wx.getSharedCanvas();
const ctx = canvas.getContext('2d');
let fontFamily='sans-serif';
try{if(wx.loadFont)fontFamily=wx.loadFont('ui-art/rounded.ttf')||fontFamily;}catch(error){console.warn('好友榜字体加载失败',error);}

const art={};let lastRows=[],lastMessage=null;
for(const [key,file] of [['row','rank-row.png'],['stamp','stamp.png']]){
  if(!wx.createImage)break;
  try{const image=wx.createImage();image.onload=()=>{art[key]=image;draw(lastRows,lastMessage);};image.src=`ui-art/${file}`;}catch(error){console.warn('好友榜素材加载失败',error);}
}
function drawEmpty(){
  ctx.clearRect(0,0,720,1120);ctx.textAlign='center';
  if(art.stamp)ctx.drawImage(art.stamp,270,215,180,180);
  ctx.fillStyle='#6c4c43';ctx.font=`36px ${fontFamily}`;ctx.fillText('今天还没有好友上榜',360,530);
  ctx.fillStyle='#9b8178';ctx.font=`27px ${fontFamily}`;ctx.fillText('完成今日挑战，来抢第一名吧！',360,580);ctx.textAlign='left';
}

function drawContent(rows, message) {
  // 空状态优先判断，避免画出顶部重复标题
  if (message && String(message).startsWith('今天还没有好友完成')) {
    drawEmpty();
    return;
  }

  ctx.clearRect(0, 0, 720, 1120);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#57443e';
  ctx.font = `42px ${fontFamily}`;
  ctx.fillText('好友完成时间', 36, 58);
  ctx.font = `28px ${fontFamily}`;
  ctx.fillStyle = '#9b8178';
  ctx.fillText('今日挑战 · 越快越靠前', 36, 96);

  // 提示 / 错误信息
  if (message) {
    ctx.font = `25px ${fontFamily}`;
    let lineNumber = 0;
    for (const paragraph of String(message).split('\n')) {
      let line = '';
      for (const char of paragraph) {
        if (ctx.measureText(line + char).width > 630 && line) {
          ctx.fillText(line, 36, 170 + lineNumber++ * 42);
          line = '';
        }
        line += char;
      }
      ctx.fillText(line, 36, 170 + lineNumber++ * 42);
    }
    return;
  }

  // 排行榜
  rows.slice(0, 8).forEach((item, index) => {
    const y = 124 + index * 120;
    if(art.row)ctx.drawImage(art.row,22,y,676,676*art.row.height/art.row.width);
    ctx.fillStyle = '#d7916e';
    ctx.font = `38px ${fontFamily}`;
    ctx.fillText(String(index + 1), 47, y + 69);
    ctx.fillStyle = '#57443e';
    ctx.font = `38px ${fontFamily}`;
    const name = (item.nickname || '猫咪朋友').slice(0, 9);
    ctx.fillText(name, 100, y + 69);
    const secs = Math.floor(item.elapsed / 1000);
    ctx.textAlign = 'right';
    ctx.fillText(
      `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`,
      665,
      y + 69
    );
    ctx.textAlign = 'left';
  });
}

function draw(rows, message) {
  lastRows=rows;lastMessage=message;
  ctx.save();
  try {
    ctx.scale((canvas.width || 720) / 720, (canvas.height || 1120) / 1120);
    drawContent(rows, message);
  } finally {
    ctx.restore();
  }
}

let requestId = 0, requestTimer = null;
wx.onMessage(message => {
  if (message.type !== 'status' && message.type !== 'rank') return;
  const id = ++requestId;
  clearTimeout(requestTimer);
  if (message.type === 'status') {
    draw([], message.message);
    return;
  }
  if (message.type !== 'rank') return;

  draw([], '正在读取好友用时…');
  let settled = false;
  const finish = action => {
    if (id !== requestId || settled) return;
    settled = true; clearTimeout(requestTimer); action();
  };
  requestTimer = setTimeout(() => finish(() => draw([], '好友用时读取超时\n请检查网络，点击下方“重试”。')), 10000);
  if (requestTimer?.unref) requestTimer.unref();
  try {
    wx.getFriendCloudStorage({
      keyList: [message.key],
      success: result => {
        finish(() => {
        try {
        const rows = (result.data || [])
          .map(user => {
            const record = (user.KVDataList || []).find(item => item.key === message.key);
            const [date, value] = record ? String(record.value).split('|') : [];
            return {
              nickname: user.nickname,
              elapsed: date === message.date ? Number(value) : NaN
            };
          })
          .filter(item => Number.isFinite(item.elapsed) && item.elapsed > 0)
          .sort((a, b) => a.elapsed - b.elapsed);
        draw(rows, rows.length ? null : '今天还没有好友完成，快邀请朋友来玩吧！');
        } catch(error) { console.warn('好友榜数据处理失败',error); draw([], '好友数据暂时无法显示，请重试。'); }
        });
      },
      fail: error => {
        finish(() => {
        console.warn('好友榜读取失败', error);
        const code = error?.errCode ?? error?.errno ?? '未知';
        draw(
          [],
          Number(code) === 1026
            ? '好友榜读取失败（1026）\n请在小游戏后台启用“隐私授权弹窗”，\n然后重新预览并同意隐私指引。'
            : `好友榜读取失败（${code}）\n请检查朋友信息授权和平台配置。`
        );
        });
      }
    });
  } catch (error) {
    console.warn('好友榜读取失败', error);
    finish(() => draw([], '好友榜读取失败，请检查开放数据域配置。'));
  }
});
