// Original synthesized miniatures; no samples or third-party compositions.
// Requires ffmpeg on PATH. WAV data is piped directly to the encoder.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const rate = 22050;
const scores = [
  { name: 'sunny-paws', beat: .5, key: 0, melody: [0,4,7,9,7,4,2,4, 7,9,12,9,7,4,2,0], chords: [48,53,55,48], tone: .26 },
  { name: 'afternoon-nap', beat: .5625, key: 5, melody: [7,12,11,7,4,7,9,7, 4,2,0,4,2,7,4,0], chords: [48,57,53,55], tone: .12 },
  { name: 'moonlit-window', beat: .625, key: 0, melody: [9,7,4,2,0,4,7,4, 5,4,2,0,2,4,2,0], chords: [45,53,48,55], tone: .05 }
];
function note(buffer, at, midi, duration, gain, tone) {
  const start = Math.round(at * rate), frequency = 440 * 2 ** ((midi - 69) / 12);
  for (let i = 0; i < duration * rate && start + i < buffer.length; i++) {
    const t = i / rate, phase = 2 * Math.PI * frequency * t;
    const envelope = Math.min(1, t / .018) * Math.exp(-t / (duration * .38)) * Math.min(1, (duration - t) / .12);
    buffer[start + i] += gain * envelope * (Math.sin(phase) + tone * Math.sin(phase * 2) + .04 * Math.sin(phase * 3));
  }
}
for (const score of scores) {
  const duration = score.beat * 64;
  const samples = new Float64Array(Math.round(duration * rate));
  for (let bar = 0; bar < 16; bar++) {
    const chord = score.chords[bar % 4] + score.key;
    const minor = score.chords[bar % 4] === 45 || score.chords[bar % 4] === 57;
    note(samples, bar * 4 * score.beat, chord - 12, score.beat * 3.8, .12, .03);
    for (let step = 0; step < 4; step++) {
      const at = (bar * 4 + step) * score.beat;
      note(samples, at, chord + [0, minor ? 3 : 4, 7, 12][step], score.beat * 1.8, .075, score.tone);
      if (step % 2 === 0) {
        const melody = score.melody[(bar * 2 + step / 2) % score.melody.length];
        note(samples, at + .025, 72 + score.key + melody, score.beat * 2.6, .15, score.tone);
      }
    }
  }
  const dry = samples.slice(), delay = Math.round(rate * .19);
  for (let i = delay; i < samples.length; i++) samples[i] += dry[i - delay] * .14;
  const wav = Buffer.alloc(44 + samples.length * 2);
  wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const fade = Math.min(1, i / (rate * .3), (samples.length - 1 - i) / (rate * 1.5));
    if (Math.abs(samples[i]) >= 1) throw new Error('Music clipping');
    wav.writeInt16LE(Math.round(samples[i] * fade * 32767), 44 + i * 2);
  }
  const output = path.join(root, 'audio', `${score.name}.mp3`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'wav', '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', '24k', '-ar', String(rate), '-map_metadata', '-1', output], { input: wav });
  console.log(`${score.name}: ${duration}s, ${fs.statSync(output).size} bytes`);
}
