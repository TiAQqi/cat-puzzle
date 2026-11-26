const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
require('./check-game-modules').checkGameModules(root);
for(const file of Object.values(require('../src/opening').OPENING_FILES)){
  if(!fs.statSync(path.join(root,'assets',file)).size)throw new Error(`Missing opening asset: ${file}`);
}
new vm.Script(fs.readFileSync(path.join(root, 'src/music.js'), 'utf8'), { filename: 'src/music.js' });
new vm.Script(fs.readFileSync(path.join(root, 'src/audioSettings.js'), 'utf8'), { filename: 'src/audioSettings.js' });
new vm.Script(fs.readFileSync(path.join(root, 'src/catCompanion.js'), 'utf8'), { filename: 'src/catCompanion.js' });
new vm.Script(fs.readFileSync(path.join(root, 'src/dailyCalendar.js'), 'utf8'), { filename: 'src/dailyCalendar.js' });
for (const file of require('../src/music').TRACKS) {
  const data = fs.readFileSync(path.join(root, file));
  if (data.length < 1000 || !(data.toString('ascii', 0, 3) === 'ID3' || data[0] === 0xff)) throw new Error(`Invalid music: ${file}`);
}
new vm.Script(fs.readFileSync(path.join(root,'src/home.js'),'utf8'),{filename:'src/home.js'});
// Check every sound, including alternate action notes and the victory cue.
for (const name of ['mark', 'mark-2', 'mark-3', 'tap', 'tap-2', 'tap-3', 'place', 'place-2', 'place-3', 'clear', 'wrong', 'win', 'lose']) {
  const data = fs.readFileSync(path.join(root, 'audio', `${name}.wav`));
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE' || data.length <= 44) {
    throw new Error(`Invalid audio: ${name}`);
  }
}
for (const file of ['src/deduction.js', 'src/saveMigration.js', 'src/adoption.js', 'src/adoptionRender.js', 'src/orangeCelebration.js', 'src/sharing.js', 'src/placeFeedback.js', 'src/landingCatalog.js', 'src/landingLoader.js', 'cat-motion/game.js']) new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
for (const file of ['adoption-idle.png', 'adoption-happy.png']) {
  const data = fs.readFileSync(path.join(root, 'assets', file));
  const [width,height] = [1536,1024];
  if (data.readUInt32BE(16) !== width || data.readUInt32BE(20) !== height) throw new Error(`Invalid adoption atlas: ${file}`);
}
const { LANDINGS } = require('../src/landingCatalog');
for (const file of ['cat-motion/home-nook.jpg','cat-motion/home-logo.png','cat-motion/home-buttons.png','cat-motion/play-tools.png','cat-motion/play-stats.png']) {
  if (!fs.existsSync(path.join(root,file))) throw new Error(`Missing home theme: ${file}`);
}
for(const {path:file,anchors} of LANDINGS){
  const data=fs.readFileSync(path.join(root,file));
  if(data.readUInt32BE(16)!==1152||data.readUInt32BE(20)!==768||anchors.length!==8)throw new Error(`Invalid landing atlas: ${file}`);
}
const gameConfig=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
new vm.Script(fs.readFileSync(path.join(root,'ui-art/skin.js'),'utf8'),{filename:'ui-art/skin.js'});
for(const file of [...require('../ui-art/skin').FILES,'rounded.ttf','OFL.txt']){
  if(!fs.statSync(path.join(root,'ui-art',file)).size)throw new Error(`Invalid UI material: ${file}`);
}
for(const file of require('../screen-art/screens').FILES)if(!fs.statSync(path.join(root,'screen-art',file)).size)throw new Error(`Invalid reference artwork: ${file}`);
if(!gameConfig.subPackages?.some(pack=>pack.name==='screen-art'&&pack.root==='screen-art/'))throw new Error('Missing reference artwork subpackage');
if(!gameConfig.subPackages?.some(pack=>pack.name==='ui-art'&&pack.root==='ui-art/'))throw new Error('Missing UI material subpackage');
if(!gameConfig.subPackages?.some(pack=>pack.name==='cat-motion'&&pack.root==='cat-motion/'))throw new Error('Missing cat motion subpackage');
const ignored=new Set(['.git','work','output','tests','scripts','node_modules','README.md','package.json','project.private.config.json']);
const projectConfig=JSON.parse(fs.readFileSync(path.join(root,'project.config.json'),'utf8'));
const excluded=projectConfig.packOptions?.ignore||[];
const subpackageRoots=(gameConfig.subPackages||[]).map(pack=>pack.root.replace(/\/$/,''));
function excludedFromPackage(file,main){
  const relative=path.relative(root,file).split(path.sep).join('/');
  if(main&&subpackageRoots.some(folder=>relative===folder||relative.startsWith(`${folder}/`)))return true;
  return excluded.some(rule=>rule.type==='file'?relative===rule.value:
    rule.type==='folder'&&(relative===rule.value||relative.startsWith(`${rule.value}/`)));
}
function packageSize(folder,main=false){
  let bytes=0;
  for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
    const file=path.join(folder,entry.name);
    if(ignored.has(entry.name)||excludedFromPackage(file,main))continue;
    bytes+=entry.isDirectory()?packageSize(file,main):fs.statSync(file).size;
  }
  return bytes;
}
// DevTools adds compiled code and metadata. Source size alone is not upload size.
// Keep at least 384 KiB spare; the observed compilation overhead was about 250 KiB.
const sourceBudget=4*1024*1024-384*1024;
for(const [name,bytes] of [['main',packageSize(root,true)],...subpackageRoots.map(folder=>[folder,packageSize(path.join(root,folder))])]){
  if(bytes>sourceBudget)throw new Error(`${name} source exceeds safety budget (3.625 MiB): ${bytes}; leave room for DevTools compilation`);
  console.log(`${name} source assets: ${(bytes/1024/1024).toFixed(2)} MiB; headroom: ${Math.floor((4*1024*1024-bytes)/1024)} KiB (final size must be checked in DevTools)`);
}
for (const file of ['game.js', 'game.json', 'project.config.json', 'src/puzzles.js', 'src/logic.js', 'src/lineClear.js', 'src/render.js', 'src/catAnim.js', 'src/platform.js', 'openDataContext/index.js', 'audio/tap.wav', 'audio/mark.wav', 'audio/clear.wav', 'audio/wrong.wav', 'audio/lose.wav', 'assets/cat-idle.png', 'assets/cat-happy.png', 'assets/cat-face.png', 'assets/cat-face-happy.png', 'assets/cat-idle-sheet.png', 'assets/cat-happy-sheet.png', 'assets/cat-face-sheet.png']) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing ${file}`);
}
for (const file of ['game.js', 'src/puzzles.js', 'src/logic.js', 'src/lineClear.js', 'src/render.js', 'src/catAnim.js', 'src/platform.js', 'openDataContext/index.js']) {
  new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
}
console.log('WeChat game project is ready to import:', root);
