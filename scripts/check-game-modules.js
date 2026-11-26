const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

// Node accepts JSON imports; the mini-game script loader does not.
function checkGameModules(root,entries=['game.js','openDataContext/index.js']){
  const visited=new Set();
  function visit(file){
    if(visited.has(file))return;visited.add(file);
    const source=fs.readFileSync(file,'utf8');
    new vm.Script(source,{filename:path.relative(root,file)});
    for(const match of source.matchAll(/\brequire\s*\(\s*(['"])([^'"]+)\1\s*\)/g)){
      const specifier=match[2];
      if(!specifier.startsWith('.'))throw new Error(`Unsupported game module: ${specifier} in ${file}`);
      const extension=path.extname(specifier);
      if(extension&&extension!=='.js')throw new Error(`Game runtime requires a JS module: ${specifier} in ${file}`);
      visit(path.resolve(path.dirname(file),specifier+(extension?'':'.js')));
    }
  }
  entries.forEach(file=>visit(path.resolve(root,file)));
  return visited.size;
}
module.exports={checkGameModules};
