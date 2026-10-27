// Original procedural score: warm mallets, soft bubbles and a shared C pentatonic palette.
// No external samples or runtime dependencies. Run with node scripts/make-sounds.js.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const rate = 32000;
const notes = { C: 523.251, D: 587.33, E: 659.255, G: 783.991, A: 880, c: 1046.502 };

function mallet(buffer, at, frequency, gain, duration = .3, bubble = false) {
  const start = Math.round(at * rate);
  for (let i = 0; i < duration * rate && start + i < buffer.length; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / .003);
    const release = Math.min(1, (duration - t) / .045);
    // Integrated pitch curve creates a rounded water-drop transient without a sharp click.
    const phase = 2 * Math.PI * frequency * (t + (bubble ? .0018 : .00035) * (1 - Math.exp(-t / .012)));
    const body = Math.sin(phase) * Math.exp(-t / (duration * .24));
    const wood = .24 * Math.sin(phase * 2) * Math.exp(-t / .035);
    const shimmer = .055 * Math.sin(phase * 3) * Math.exp(-t / .025);
    buffer[start + i] += gain * attack * release * (body + wood + shimmer);
  }
}

function cue(duration, events, room = .12) {
  const buffer = new Float64Array(Math.round(duration * rate));
  for (const [at, note, gain, decay, bubble] of events) {
    mallet(buffer, at, typeof note === 'string' ? notes[note] : note, gain, decay, bubble);
  }
  const dry = buffer.slice();
  for (const [delay, amount] of [[.041, room], [.079, room * .55], [.127, room * .22]]) {
    const offset = Math.round(delay * rate);
    for (let i = offset; i < buffer.length; i++) buffer[i] += dry[i - offset] * amount;
  }
  // Gentle end fade; preserve relative loudness instead of normalizing every action to full scale.
  for (let i = 0; i < buffer.length; i++) buffer[i] *= Math.min(1, i / 96, (buffer.length - 1 - i) / 640);
  return buffer;
}

function wav(file, samples) {
  const output = Buffer.alloc(44 + samples.length * 2);
  output.write('RIFF'); output.writeUInt32LE(output.length - 8, 4); output.write('WAVEfmt ', 8);
  output.writeUInt32LE(16, 16); output.writeUInt16LE(1, 20); output.writeUInt16LE(1, 22);
  output.writeUInt32LE(rate, 24); output.writeUInt32LE(rate * 2, 28);
  output.writeUInt16LE(2, 32); output.writeUInt16LE(16, 34);
  output.write('data', 36); output.writeUInt32LE(samples.length * 2, 40);
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    peak = Math.max(peak, Math.abs(samples[i]));
    output.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  if (peak >= .95) throw new Error(`Insufficient headroom: ${file}`);
  fs.writeFileSync(file, output);
  console.log(`${path.basename(file)}: ${(samples.length / rate).toFixed(2)}s, peak ${peak.toFixed(3)}`);
}

const clips = {};
for (const [index, frequency] of [notes.C, notes.D, notes.E].entries()) {
  const suffix = index ? `-${index + 1}` : '';
  clips[`mark${suffix}`] = cue(.18, [[0, frequency, .24, .13, true]], .045);
  clips[`tap${suffix}`] = cue(.38, [[0, frequency, .35, .24, true], [.065, frequency * 1.5, .15, .25]], .09);
}
clips.clear = cue(.65, [[0, 'E', .32, .28], [.085, 'G', .29, .3], [.17, 'c', .28, .4]], .12);
clips.win = cue(1.18, [[0, 'C', .32, .3], [.11, 'E', .3, .32], [.22, 'G', .3, .35], [.37, 'A', .25, .3], [.52, 'c', .31, .53], [.52, 'E', .12, .48], [.52, 'G', .1, .48]], .16);
clips.wrong = cue(.35, [[0, 392, .28, .17, true], [.095, 329.628, .23, .21, true]], .04);
clips.lose = cue(.82, [[0, 'G', .27, .3], [.16, 'E', .26, .32], [.34, 'C', .25, .4], [.34, 261.626, .11, .4]], .09);
for (const [name, samples] of Object.entries(clips)) wav(path.join(root, 'audio', `${name}.wav`), samples);

// A listening reel in gameplay order; gaps separate each family of sounds.
const order = ['mark', 'mark-2', 'mark-3', 'tap', 'tap-2', 'tap-3', 'clear', 'wrong', 'win', 'lose'];
const reel = new Float64Array(order.reduce((sum, name) => sum + clips[name].length + rate * .35, 0));
let cursor = 0;
for (const name of order) { reel.set(clips[name], cursor); cursor += clips[name].length + rate * .35; }
fs.mkdirSync(path.join(root, 'work'), { recursive: true });
wav(path.join(root, 'work', 'sound-preview.wav'), reel);
