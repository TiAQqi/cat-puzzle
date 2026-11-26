// Original procedural sound design: creamy wood-bubbles, warm kalimba, and soft collar bells.
// Zero external samples or runtime dependencies. Run with `node scripts/make-sounds.js`.
// Pass `--place-only` to regenerate placement cues only, or `--preview` to also write `work/音效试听.wav`.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const rate = 32000;

const NOTE = {
  A3: 220.0,
  C4: 261.626,
  D4: 293.665,
  E4: 329.628,
  G4: 391.995,
  A4: 440.0,
  B4: 493.883,
  C5: 523.251,
  D5: 587.33,
  E5: 659.255,
  G5: 783.991,
  A5: 880.0,
  B5: 987.767,
  C6: 1046.502,
  D6: 1174.659,
  E6: 1318.51,
  G6: 1567.982
};

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;
  };
}

function biquadFilter(samples, type, cutoff, q = 0.707) {
  const w0 = 2 * Math.PI * Math.min(cutoff, rate * 0.45) / rate;
  const cos = Math.cos(w0), sin = Math.sin(w0);
  const alpha = sin / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else if (type === 'bandpass') {
    b0 = alpha; b1 = 0; b2 = -alpha;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  } else {
    b0 = (1 + cos) / 2; b1 = -(1 + cos); b2 = (1 + cos) / 2;
    a0 = 1 + alpha; a1 = -2 * cos; a2 = 1 - alpha;
  }
  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  const out = new Float64Array(samples.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    out[i] = y0;
    x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return out;
}

function mixAt(target, source, atSec, gain = 1) {
  const start = Math.round(atSec * rate);
  for (let i = 0; i < source.length && start + i < target.length; i++) {
    if (start + i >= 0) target[start + i] += source[i] * gain;
  }
}

// Creamy wooden knock + elastic bubble pop: short, tactile, zero mud on rapid clicks.
function renderWoodBubble(freq, duration = 0.13, { bend = -0.17, knockHz = 1900, knockGain = 0.24, seed = 11 } = {}) {
  const len = Math.round(duration * rate);
  const body = new Float64Array(len);
  const noise = new Float64Array(len);
  const rand = createRng(seed);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / 0.0018);
    const release = Math.min(1, (duration - t) / 0.02);
    // Exponential upward pitch glide gives the soft "bloop/pop" bubble elasticity.
    const f = freq * (1 + bend * Math.exp(-t / 0.014));
    phase += (2 * Math.PI * f) / rate;
    const fund = Math.sin(phase) * Math.exp(-t / 0.036);
    // Warm rosewood 2nd and hollow woodblock partial (2.756x), both decaying rapidly.
    const wood2 = 0.26 * Math.sin(phase * 2) * Math.exp(-t / 0.017);
    const woodBar = 0.11 * Math.sin(phase * 2.756) * Math.exp(-t / 0.009);
    body[i] = attack * release * (fund + wood2 + woodBar);
    if (t < 0.014) noise[i] = rand() * Math.exp(-t / 0.0024);
  }
  const knock = biquadFilter(noise, 'bandpass', knockHz, 2.2);
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) out[i] = body[i] + knock[i] * knockGain;
  return biquadFilter(out, 'lowpass', 5200, 0.72);
}

// Soft Q-bounce paw pop for landing warmth underneath cat placements or soft error thuds.
function renderSoftPop(fromHz, toHz, duration = 0.095, { tau = 0.018, decay = 0.026, lowpass = 2400 } = {}) {
  const len = Math.round(duration * rate);
  const out = new Float64Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / 0.0022);
    const release = Math.min(1, (duration - t) / 0.018);
    const f = toHz + (fromHz - toHz) * Math.exp(-t / tau);
    phase += (2 * Math.PI * f) / rate;
    out[i] = attack * release * (Math.sin(phase) + 0.18 * Math.sin(phase * 2) * Math.exp(-t / 0.014)) * Math.exp(-t / decay);
  }
  return biquadFilter(out, 'lowpass', lowpass, 0.75);
}

// Warm thumb-piano (Kalimba): wooden box resonance + delicate plucked tine overtones.
function renderKalimba(freq, duration = 0.42, { brightness = 1, seed = 23 } = {}) {
  const len = Math.round(duration * rate);
  const tone = new Float64Array(len);
  const pluck = new Float64Array(len);
  const rand = createRng(seed);
  let p1 = 0, p2 = 0, p3 = 0, pTine = 0;
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / 0.0022);
    const release = Math.min(1, (duration - t) / 0.055);
    // Subtle plucked tine pitch settle (+0.9% -> 0%).
    const f = freq * (1 + 0.009 * Math.exp(-t / 0.009));
    p1 += (2 * Math.PI * f) / rate;
    p2 += (2 * Math.PI * f * 2.001) / rate;
    p3 += (2 * Math.PI * f * 2.985) / rate;
    pTine += (2 * Math.PI * f * 6.26) / rate;

    const body = Math.sin(p1) * Math.exp(-t / (duration * 0.34));
    const warm2 = 0.22 * brightness * Math.sin(p2) * Math.exp(-t / (duration * 0.14));
    const wood3 = 0.075 * brightness * Math.sin(p3) * Math.exp(-t / 0.045);
    const tinePing = 0.065 * brightness * Math.sin(pTine) * Math.exp(-t / 0.014);
    tone[i] = attack * release * (body + warm2 + wood3 + tinePing);
    if (t < 0.012) pluck[i] = rand() * Math.exp(-t / 0.0018);
  }
  const nail = biquadFilter(pluck, 'bandpass', Math.min(4800, freq * 3.4), 2.4);
  const out = new Float64Array(len);
  for (let i = 0; i < len; i++) out[i] = tone[i] + nail[i] * 0.16 * brightness;
  return biquadFilter(out, 'lowpass', 6200, 0.707);
}

// Delicate miniature collar bell / glass chime sparkle.
function renderCatBell(freq, duration = 0.34) {
  const len = Math.round(duration * rate);
  const out = new Float64Array(len);
  const partials = [
    [1.0, 0.58, 0.11],
    [2.004, 0.24, 0.075],
    [2.758, 0.14, 0.045],
    [4.07, 0.06, 0.022]
  ];
  for (let i = 0; i < len; i++) {
    const t = i / rate;
    const attack = 1 - Math.exp(-t / 0.0014);
    const release = Math.min(1, (duration - t) / 0.045);
    let sum = 0;
    for (const [ratio, amp, tau] of partials) {
      sum += amp * Math.sin(2 * Math.PI * freq * ratio * t) * Math.exp(-t / tau);
    }
    out[i] = attack * release * sum;
  }
  return biquadFilter(biquadFilter(out, 'highpass', 520, 0.707), 'lowpass', 8800, 0.707);
}

// Cozy wooden-room diffused reverb (4 damped comb lines) — warm air, never slapback echo.
function warmRoom(input, wet = 0.12, decay = 0.36) {
  if (wet <= 0) return input.slice();
  const delays = [0.0231, 0.0297, 0.0373, 0.0439].map(s => Math.round(s * rate));
  const out = new Float64Array(input.length);
  for (let c = 0; c < delays.length; c++) {
    const d = delays[c];
    const line = new Float64Array(d);
    let ptr = 0, lp = 0;
    const g = decay * (1 - c * 0.05);
    for (let i = 0; i < input.length; i++) {
      const delayed = line[ptr];
      // One-pole lowpass damping inside feedback loop creates soft wooden-room warmth.
      lp = lp * 0.58 + delayed * 0.42;
      line[ptr] = input[i] + lp * g;
      ptr = (ptr + 1) % d;
      out[i] += lp * 0.25;
    }
  }
  const mixed = new Float64Array(input.length);
  for (let i = 0; i < input.length; i++) mixed[i] = input[i] + out[i] * wet;
  return mixed;
}

// Gentle analog warmth & click-free fades, preserving relative dynamics across cues.
function master(buffer, { room = 0.1, roomDecay = 0.34, targetPeak = 0.72 } = {}) {
  const reverbed = warmRoom(buffer, room, roomDecay);
  const soft = new Float64Array(reverbed.length);
  let peak = 0;
  for (let i = 0; i < reverbed.length; i++) {
    const fadeIn = Math.min(1, i / 48);
    const fadeOut = Math.min(1, (reverbed.length - 1 - i) / Math.min(720, Math.floor(reverbed.length * 0.2)));
    // Soft saturation adds subtle creaminess without clipping.
    const shaped = Math.tanh(reverbed[i] * 1.15) / 1.15;
    soft[i] = shaped * fadeIn * fadeOut;
    peak = Math.max(peak, Math.abs(soft[i]));
  }
  if (peak > 0) {
    const scale = targetPeak / peak;
    for (let i = 0; i < soft.length; i++) soft[i] *= scale;
  }
  return soft;
}

function buildClips() {
  const clips = {};

  // 1. UI tap & X-mark: crisp creamy wood-bubble pops (3 pentatonic rotations, ultra-short).
  const markNotes = [NOTE.G4, NOTE.A4, NOTE.C5];
  const tapNotes = [NOTE.C5, NOTE.D5, NOTE.E5];
  for (let index = 0; index < 3; index++) {
    const suffix = index ? `-${index + 1}` : '';

    // Mark X: short 0.14s tactile wood-pop, gentle volume so rapid swiping feels like ASMR.
    const markBuf = new Float64Array(Math.round(0.14 * rate));
    mixAt(markBuf, renderWoodBubble(markNotes[index], 0.125, {
      bend: -0.18, knockHz: 1850 + index * 140, knockGain: 0.26, seed: 101 + index
    }), 0, 1.0);
    clips[`mark${suffix}`] = master(markBuf, { room: 0.05, roomDecay: 0.22, targetPeak: 0.42 });

    // UI tap: crisp 0.16s wooden button click with a whisper of warm kalimba overtone.
    const tapBuf = new Float64Array(Math.round(0.16 * rate));
    mixAt(tapBuf, renderWoodBubble(tapNotes[index], 0.135, {
      bend: -0.15, knockHz: 2150 + index * 150, knockGain: 0.28, seed: 201 + index
    }), 0, 0.92);
    mixAt(tapBuf, renderKalimba(tapNotes[index] * 1.5, 0.12, { brightness: 0.55, seed: 221 + index }), 0.008, 0.18);
    clips[`tap${suffix}`] = master(tapBuf, { room: 0.06, roomDecay: 0.24, targetPeak: 0.52 });

    // 2. Cat placed correctly: soft paw-bounce pop -> warm kalimba fifth -> tiny collar-bell twinkle.
    const placeRoots = [NOTE.C5, NOTE.D5, NOTE.E5];
    const placeFifths = [NOTE.G5, NOTE.A5, NOTE.B5];
    const placeBells = [NOTE.C6, NOTE.D6, NOTE.E6];
    const placeBuf = new Float64Array(Math.round(0.44 * rate));
    mixAt(placeBuf, renderSoftPop(placeRoots[index] * 0.46, placeRoots[index] * 0.88, 0.085, { tau: 0.015, decay: 0.024 }), 0, 0.48);
    mixAt(placeBuf, renderKalimba(placeRoots[index], 0.34, { brightness: 0.95, seed: 301 + index }), 0.004, 0.82);
    mixAt(placeBuf, renderKalimba(placeFifths[index], 0.31, { brightness: 1.0, seed: 311 + index }), 0.058, 0.62);
    mixAt(placeBuf, renderCatBell(placeBells[index], 0.28), 0.108, 0.22);
    clips[`place${suffix}`] = master(placeBuf, { room: 0.14, roomDecay: 0.36, targetPeak: 0.68 });
  }

  // 3. Row/Column CLEAR: breezy sunlit kalimba + collar-bell upward glissando.
  const clearBuf = new Float64Array(Math.round(0.74 * rate));
  mixAt(clearBuf, renderKalimba(NOTE.C5, 0.56, { brightness: 0.72, seed: 401 }), 0.0, 0.42);
  const clearRun = [
    [0.00, NOTE.E5, 0.68, 0.42],
    [0.055, NOTE.G5, 0.70, 0.44],
    [0.11, NOTE.B5, 0.68, 0.46],
    [0.165, NOTE.C6, 0.74, 0.50],
    [0.225, NOTE.E6, 0.58, 0.48]
  ];
  clearRun.forEach(([at, freq, gain, dur], i) => {
    mixAt(clearBuf, renderKalimba(freq, dur, { brightness: 1.0, seed: 410 + i }), at, gain);
  });
  mixAt(clearBuf, renderCatBell(NOTE.C6, 0.42), 0.17, 0.22);
  mixAt(clearBuf, renderCatBell(NOTE.E6, 0.40), 0.23, 0.24);
  clips.clear = master(clearBuf, { room: 0.18, roomDecay: 0.42, targetPeak: 0.74 });

  // 4. Wrong placement: soft muffled wooden "boop-bop" — friendly, zero harshness.
  const wrongBuf = new Float64Array(Math.round(0.30 * rate));
  mixAt(wrongBuf, renderSoftPop(335, 255, 0.13, { tau: 0.022, decay: 0.042, lowpass: 1450 }), 0.0, 0.85);
  mixAt(wrongBuf, renderWoodBubble(295, 0.10, { bend: 0.14, knockHz: 920, knockGain: 0.18, seed: 501 }), 0.0, 0.36);
  mixAt(wrongBuf, renderSoftPop(248, 178, 0.16, { tau: 0.026, decay: 0.055, lowpass: 1200 }), 0.095, 0.80);
  mixAt(wrongBuf, renderWoodBubble(215, 0.12, { bend: 0.16, knockHz: 780, knockGain: 0.15, seed: 502 }), 0.095, 0.30);
  clips.wrong = master(wrongBuf, { room: 0.06, roomDecay: 0.22, targetPeak: 0.60 });

  // 5. Level WIN: warm celebratory Cmaj9 kalimba phrase + shimmering bell bloom.
  const winBuf = new Float64Array(Math.round(1.36 * rate));
  const winLead = [
    [0.00, NOTE.C5, 0.62, 0.34],
    [0.085, NOTE.E5, 0.64, 0.36],
    [0.17, NOTE.G5, 0.68, 0.40],
    [0.255, NOTE.B5, 0.62, 0.42]
  ];
  winLead.forEach(([at, freq, gain, dur], i) => {
    mixAt(winBuf, renderKalimba(freq, dur, { brightness: 0.96, seed: 600 + i }), at, gain);
  });
  // Warm Cmaj9 bloom chord (rolled gently like a cozy harp/kalimba strum).
  const bloom = [
    [0.35, NOTE.C4, 0.44, 0.88, 0.62],
    [0.365, NOTE.G4, 0.38, 0.85, 0.72],
    [0.38, NOTE.E5, 0.56, 0.86, 0.92],
    [0.395, NOTE.C6, 0.72, 0.90, 1.0],
    [0.415, NOTE.D6, 0.42, 0.84, 0.95]
  ];
  bloom.forEach(([at, freq, gain, dur, bright], i) => {
    mixAt(winBuf, renderKalimba(freq, dur, { brightness: bright, seed: 620 + i }), at, gain);
  });
  mixAt(winBuf, renderCatBell(NOTE.C6, 0.55), 0.40, 0.24);
  mixAt(winBuf, renderCatBell(NOTE.G6, 0.58), 0.45, 0.20);
  mixAt(winBuf, renderCatBell(NOTE.E6, 0.52), 0.52, 0.14);
  clips.win = master(winBuf, { room: 0.24, roomDecay: 0.48, targetPeak: 0.78 });

  // 6. Level LOSE: gentle comforting descending kalimba sigh.
  const loseBuf = new Float64Array(Math.round(0.88 * rate));
  const loseSeq = [
    [0.00, NOTE.G4, 0.60, 0.36, 0.75],
    [0.155, NOTE.E4, 0.58, 0.38, 0.70],
    [0.31, NOTE.D4, 0.55, 0.40, 0.64],
    [0.465, NOTE.C4, 0.62, 0.40, 0.58],
    [0.475, NOTE.A3, 0.36, 0.40, 0.48]
  ];
  loseSeq.forEach(([at, freq, gain, dur, bright], i) => {
    mixAt(loseBuf, renderKalimba(freq, dur, { brightness: bright, seed: 700 + i }), at, gain);
  });
  clips.lose = master(loseBuf, { room: 0.16, roomDecay: 0.38, targetPeak: 0.64 });

  return clips;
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
  if (peak >= 0.95) throw new Error(`Insufficient headroom: ${file}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, output);
  console.log(`${path.basename(file)}: ${(samples.length / rate).toFixed(2)}s, peak ${peak.toFixed(3)}`);
}

const clips = buildClips();
for (const [name, samples] of Object.entries(clips)) {
  if (process.argv.includes('--place-only') && !name.startsWith('place')) continue;
  wav(path.join(root, 'audio', `${name}.wav`), samples);
}

if (process.argv.includes('--preview')) {
  // Showcase reel: mark x3 -> tap x3 -> place x3 -> clear -> wrong -> win -> lose.
  const order = [
    ['mark', 0.18], ['mark-2', 0.18], ['mark-3', 0.55],
    ['tap', 0.22], ['tap-2', 0.22], ['tap-3', 0.60],
    ['place', 0.42], ['place-2', 0.42], ['place-3', 0.65],
    ['clear', 0.95], ['wrong', 0.65], ['win', 1.65], ['lose', 1.05]
  ];
  const totalSec = order.reduce((sum, [, gap]) => sum + gap, 0.35);
  const reel = new Float64Array(Math.round(totalSec * rate));
  let cursor = 0.15;
  for (const [name, step] of order) {
    mixAt(reel, clips[name], cursor, 1);
    cursor += step;
  }
  wav(path.join(root, 'work', '音效试听.wav'), reel);
}
