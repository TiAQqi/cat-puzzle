const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
// Check every sound, including alternate action notes and the victory cue.
for (const name of ['mark', 'mark-2', 'mark-3', 'tap', 'tap-2', 'tap-3', 'clear', 'wrong', 'win', 'lose']) {
  const data = fs.readFileSync(path.join(root, 'audio', `${name}.wav`));
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE' || data.length <= 44) {
    throw new Error(`Invalid audio: ${name}`);
  }
}
for (const file of ['src/deduction.js']) new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
for (const file of ['game.js', 'game.json', 'project.config.json', 'src/puzzles.js', 'src/logic.js', 'src/lineClear.js', 'src/render.js', 'src/catAnim.js', 'src/platform.js', 'openDataContext/index.js', 'audio/tap.wav', 'audio/mark.wav', 'audio/clear.wav', 'audio/wrong.wav', 'audio/lose.wav', 'assets/cat-idle.png', 'assets/cat-happy.png', 'assets/cat-face.png', 'assets/cat-face-happy.png', 'assets/cat-idle-sheet.png', 'assets/cat-happy-sheet.png', 'assets/cat-face-sheet.png']) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing ${file}`);
}
for (const file of ['game.js', 'src/puzzles.js', 'src/logic.js', 'src/lineClear.js', 'src/render.js', 'src/catAnim.js', 'src/platform.js', 'openDataContext/index.js']) {
  new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
}
console.log('WeChat game project is ready to import:', root);
