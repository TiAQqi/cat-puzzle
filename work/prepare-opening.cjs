const fs=require('node:fs'),path=require('node:path');
const sharp=require('C:/Users/TianXuFeng/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
(async()=>{try{
const src='C:/Users/TianXuFeng/.codex/generated_images/01a1a996-13b0-72b3-b767-1bdab8b80cf9/';
const out='work/开场页设计';fs.mkdirSync(out,{recursive:true});
for(const [name,file] of [['approved.png','exec-74b438a7-03da-4ef8-93fc-82412344d043.png'],['background-source.png','exec-b1d42506-34f4-45d7-ac91-69941f95fd35.png'],['thumb-source.png','exec-8d165439-c0e1-4a07-a72b-2e0db1147859.png']])fs.copyFileSync(src+file,path.join(out,name));
await sharp(path.join(out,'background-source.png')).resize({width:600}).jpeg({quality:86,mozjpeg:true}).toFile('assets/opening-background.jpg');
await sharp(path.join(out,'thumb-source.png')).trim().resize({width:128}).png({palette:true,colours:128}).toFile('assets/opening-thumb.png');
if(!fs.existsSync(path.join(out,'app-icon-original.png')))fs.copyFileSync('assets/app-icon.png',path.join(out,'app-icon-original.png'));
const icon=await sharp('assets/app-icon.png').png({palette:true,colours:256,quality:100,dither:0}).toBuffer();fs.writeFileSync('assets/app-icon.png',icon);
for(const f of ['assets/opening-background.jpg','assets/opening-thumb.png','assets/app-icon.png'])console.log(f,await sharp(f).metadata(),fs.statSync(f).size);
}catch(e){console.error(e);process.exitCode=1;}})();
