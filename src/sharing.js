const { CATS } = require('./adoption');
const { drawAdoptedCat } = require('./adoptionRender');
const imageCache = new Map();
function shareImage(state, assets) {
  const selected = state.adoption?.selected ?? -1;
  if (imageCache.has(selected)) return imageCache.get(selected);
  try {
    if (selected >= 0 ? !assets.adoptionIdle : !assets.catIdle) return 'assets/app-icon.png';
    const canvas = wx.createCanvas();
    if (!canvas.toTempFilePathSync) return 'assets/app-icon.png';
    canvas.width = 500; canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if(assets.art){
      ctx.drawImage(assets.art.background,0,0,500,400);ctx.drawImage(assets.art.logo,130,4,240,120);
    }else{
    ctx.fillStyle = '#fff7ec'; ctx.fillRect(0, 0, 500, 400);
    ctx.fillStyle = CATS[selected]?.color || '#e3efde';
    ctx.beginPath(); ctx.arc(250, 225, 134, 0, Math.PI * 2); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#80513f'; ctx.font = 'bold 32px sans-serif';
    ctx.fillText('喵了个占', 250, 50);
    }
    if(assets.art){const h=230,w=h*(selected<0?2/3:3/4);drawAdoptedCat(ctx,assets,selected,250-w/2,120,w,h,0);}
    else drawAdoptedCat(ctx, assets, selected, 152, 65, 196, 270, 0);
    if(assets.skin)assets.skin.text(ctx,'解开方格，领养你的猫咪伙伴',250,375,22,'#80513f',460);else{ctx.textAlign='center';ctx.font = '22px sans-serif';ctx.fillText('解开方格，领养你的猫咪伙伴',250,375);}
    const path = canvas.toTempFilePathSync({ destWidth: 500, destHeight: 400 });
    if (path) imageCache.set(selected, path);
    return path || 'assets/app-icon.png';
  } catch (error) { console.warn('分享图片生成失败，使用默认图片', error); return 'assets/app-icon.png'; }
}
function sharePayload(state, imageUrl = 'assets/app-icon.png') {
  const cat = CATS[state.adoption?.selected];
  let title = cat ? `我在喵了个占领养了${cat.name}，一起来解谜养猫！` : '一只猫，一格好心情！来玩喵了个占';
  if (state.screen === 'result') title = state.daily ? '我完成了今日猫咪挑战，来试试你的推理！' : `我闯过了第${state.level + 1}关，来喵了个占一起领养猫咪！`;
  return { title, imageUrl, query: 'source=friend&v=4' };
}
function setupSharing(getPayload) {
  try {
    if (wx.showShareMenu) wx.showShareMenu({ withShareTicket: false, menus: ['shareAppMessage'], fail: error => console.warn('分享菜单暂不可用', error) });
    if (wx.onShareAppMessage) wx.onShareAppMessage(() => getPayload());
  } catch (error) { console.warn('分享菜单暂不可用', error); }
}
function shareGame(payload) {
  try {
    if (!wx.shareAppMessage) return false;
    wx.shareAppMessage(payload);
    // The API does not prove delivery. Never grant rewards or report success here.
    return true;
  } catch (error) { console.warn('无法打开分享面板', error); return false; }
}
module.exports = { sharePayload, setupSharing, shareGame, shareImage };
