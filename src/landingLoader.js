const { LANDINGS } = require('./landingCatalog');
function createLandingLoader(assets) {
  let packageReady=false,packageLoading=false,packageWaiters=[];
  const pending=new Map();
  function ensurePackage(done) {
    if(packageReady){done(true);return;}
    if(!wx.loadSubpackage){done(false);return;}
    packageWaiters.push(done);
    if(packageLoading)return;
    packageLoading=true;
    let settled=false;
    const finish=ok=>{
      if(settled)return;settled=true;clearTimeout(timeout);
      packageReady=ok;packageLoading=false;
      const callbacks=packageWaiters;packageWaiters=[];
      callbacks.forEach(callback=>callback(ok));
    };
    const timeout=setTimeout(()=>finish(false),15000);
    try { wx.loadSubpackage({name:'cat-motion',success:()=>finish(true),fail:()=>finish(false)}); }
    catch(error){console.warn('猫咪动作分包暂不可用',error);finish(false);}
  }
  return function loadLanding(index,done=()=>{}) {
    if(!LANDINGS[index]){done(false);return;}
    if(assets[`landing${index}`]){done(true);return;}
    if(pending.has(index)){pending.get(index).push(done);return;}
    pending.set(index,[done]);
    const complete=ok=>{const callbacks=pending.get(index)||[];pending.delete(index);callbacks.forEach(callback=>callback(ok));};
    ensurePackage(ok=>{
      if(!ok){complete(false);return;}
      let settled=false;
      const finish=(success,image)=>{
        if(settled)return;settled=true;clearTimeout(timeout);
        if(success)assets[`landing${index}`]=image;
        complete(success);
      };
      const timeout=setTimeout(()=>finish(false),10000);
      try {
        const image=wx.createImage();
        image.onload=()=>finish(true,image);image.onerror=()=>finish(false);
        image.src=LANDINGS[index].path;
      } catch(error){console.warn('猫咪动作图片加载失败',error);finish(false);}
    });
  };
}
module.exports={createLandingLoader};
