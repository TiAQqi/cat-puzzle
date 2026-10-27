const canvas = wx.getSharedCanvas();
const ctx = canvas.getContext('2d');

function rounded(x, y, w, h, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.fill();
}

// 画一个椭圆（用于爪印）
function blob(cx, cy, s, x, y, rx, ry, rot) {
  ctx.save();
  ctx.translate(cx + x * s, cy + y * s);
  ctx.rotate(rot || 0);
  ctx.scale(rx * s, ry * s);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, Math.PI * 2);
  ctx.restore();
  ctx.fill();
}

// 空状态：居中，无重复标题
function drawEmpty() {
  ctx.clearRect(0, 0, 720, 850);
  ctx.textAlign = 'center';

  // 底部柔光圆
  ctx.fillStyle = '#fff0df';
  ctx.beginPath();
  ctx.arc(360, 330, 170, 0, Math.PI * 2);
  ctx.fill();

  // 爪印
  ctx.fillStyle = '#e3b59a';
  const cx = 360, cy = 345, s = 1.5;
  blob(cx, cy, s, 0, 18, 50, 40, 0);
  blob(cx, cy, s, -52, -18, 17, 22, -0.4);
  blob(cx, cy, s, -19, -46, 17, 23, -0.12);
  blob(cx, cy, s, 19, -46, 17, 23, 0.12);
  blob(cx, cy, s, 52, -18, 17, 22, 0.4);

  // 文案
  ctx.fillStyle = '#6c4c43';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('今天还没有好友上榜', 360, 600);
  ctx.fillStyle = '#9b8178';
  ctx.font = '27px sans-serif';
  ctx.fillText('完成今日挑战，来抢第一名吧！', 360, 655);

  ctx.textAlign = 'left';
}

function drawContent(rows, message) {
  // 空状态优先判断，避免画出顶部重复标题
  if (message && String(message).startsWith('今天还没有好友完成')) {
    drawEmpty();
    return;
  }

  ctx.clearRect(0, 0, 720, 850);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#57443e';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('好友完成时间', 36, 58);
  ctx.font = '23px sans-serif';
  ctx.fillStyle = '#9b8178';
  ctx.fillText('今日挑战 · 越快越靠前', 36, 96);

  // 提示 / 错误信息
  if (message) {
    ctx.font = '25px sans-serif';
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
    const y = 124 + index * 82;
    rounded(22, y, 676, 70, 22, index === 0 ? '#fff0db' : '#fffaf5');
    ctx.fillStyle = '#d7916e';
    ctx.font = 'bold 27px sans-serif';
    ctx.fillText(String(index + 1), 47, y + 44);
    ctx.fillStyle = '#57443e';
    ctx.font = '26px sans-serif';
    const name = (item.nickname || '猫咪朋友').slice(0, 9);
    ctx.fillText(name, 100, y + 44);
    const secs = Math.floor(item.elapsed / 1000);
    ctx.textAlign = 'right';
    ctx.fillText(
      `${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`,
      665,
      y + 44
    );
    ctx.textAlign = 'left';
  });
}

function draw(rows, message) {
  ctx.save();
  try {
    ctx.scale((canvas.width || 720) / 720, (canvas.height || 850) / 850);
    drawContent(rows, message);
  } finally {
    ctx.restore();
  }
}

wx.onMessage(message => {
  if (message.type === 'status') {
    draw([], message.message);
    return;
  }
  if (message.type !== 'rank') return;

  draw([], '正在读取好友用时…');
  try {
    wx.getFriendCloudStorage({
      keyList: [message.key],
      success: result => {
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
      },
      fail: error => {
        console.warn('好友榜读取失败', error);
        const code = error?.errCode ?? error?.errno ?? '未知';
        draw(
          [],
          Number(code) === 1026
            ? '好友榜读取失败（1026）\n请在小游戏后台启用“隐私授权弹窗”，\n然后重新预览并同意隐私指引。'
            : `好友榜读取失败（${code}）\n请检查朋友信息授权和平台配置。`
        );
      }
    });
  } catch (error) {
    console.warn('好友榜读取失败', error);
    draw([], '好友榜读取失败，请检查开放数据域配置。');
  }
});
