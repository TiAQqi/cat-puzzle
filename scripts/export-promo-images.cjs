const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require('C:/Users/TianXuFeng/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp');
const root=path.resolve(__dirname,'..'),recordFile=path.join(root,'work/宣传图-生成源记录.json');
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
async function main(){try{
  const record=JSON.parse(fs.readFileSync(recordFile,'utf8')),dir=path.join(root,'work/宣传图');
  const originalDir=path.join(root,record.backup),report=[];
  for(const image of record.images){
    const local=path.join(root,image.source);fs.mkdirSync(path.dirname(local),{recursive:true});
    if(!fs.existsSync(local))fs.copyFileSync(image.originalSource,local);
  }
  const actualFiles=fs.readdirSync(dir,{recursive:true}).filter(file=>fs.statSync(path.join(dir,file)).isFile()).sort();
  const expectedFiles=record.outputs.map(output=>path.normalize(output.file)).sort();
  if(JSON.stringify(actualFiles)!==JSON.stringify(expectedFiles))throw Error('宣传图文件清单与原目录不一致');
  // Export generated art only. Preserve its aspect ratio and complete composition.
  for(const output of record.outputs){
    const image=record.images.find(item=>item.key===output.key),target=path.join(dir,output.file);
    const previous=path.join(originalDir,output.file),old=await sharp(previous).metadata();
    if(old.width!==output.width||old.height!==output.height)throw Error('原图尺寸不匹配: '+output.file);
    let pipeline=sharp(path.join(root,image.source)).resize(output.width,output.height,{fit:'contain',background:{r:250,g:238,b:215,alpha:output.file.startsWith('卖点图标/')?0:1}});
    if(output.file.endsWith('.jpg'))pipeline=pipeline.flatten({background:'#faeed7'}).jpeg({quality:94,mozjpeg:true});
    else pipeline=pipeline.png({compressionLevel:9,effort:10});
    await pipeline.toFile(target);
    const actual=await sharp(target).metadata();
    if(actual.width!==output.width||actual.height!==output.height||actual.format!==old.format)throw Error('导出规格不匹配: '+output.file);
    // Fully decode every output, rather than relying on PNG/JPEG headers alone.
    await sharp(target).stats();
    const before=hash(previous),after=hash(target);if(before===after)throw Error('文件未替换: '+output.file);
    report.push({...output,format:actual.format,bytes:fs.statSync(target).size,oldSha256:before,newSha256:after});
  }
  record.status='complete';record.validation=report;fs.writeFileSync(recordFile,JSON.stringify(record,null,2)+'\n');
  const thumbs=[];
  for(let i=0;i<record.outputs.length;i++){
    const output=record.outputs[i],input=await sharp(path.join(dir,output.file)).resize(384,600,{fit:'contain',background:'#f3e6d4'}).png().toBuffer();
    thumbs.push({input,left:i%4*400+8,top:Math.floor(i/4)*620+8});
  }
  await sharp({create:{width:1600,height:2480,channels:3,background:'#e5d3be'}}).composite(thumbs).png().toFile(path.join(root,'work/宣传图-新版总览.png'));
  console.log(`已替换并校验 ${report.length} 张宣传素材`);
  for(const item of report)console.log(item.file,item.width+'x'+item.height,item.bytes+' bytes');
}catch(error){console.error(error);process.exitCode=1;}}
main();
