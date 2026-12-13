// Lantern Tide — synthesized sound: water, cast, bite, reel, splash and market coins.
// No audio files; every sound is a few oscillators and filtered noise.

let ctx = null;
let master = null;
let waterGain = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startWater();
  return ctx;
}

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startWater() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(3);
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  waterGain = ctx.createGain();
  waterGain.gain.value = 0.035;
  src.connect(filter).connect(waterGain).connect(master);
  src.start();
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.13;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.016;
  lfo.connect(lfoGain).connect(waterGain.gain);
  lfo.start();
}

function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ctx) return;
  const t0 = ctx.currentTime + (delay || 0);
  const osc = ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.15, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashNoise(dur, vol, freq) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq || 900;
  filter.Q.value = 0.7;
  const gain = ctx.createGain();
  const t0 = ctx.currentTime;
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start();
}

export const sfx = {
  cast() { splashNoise(0.35, 0.05, 1600); tone(660, 0.22, 'sine', 0.04, 1180); },
  plop() { tone(320, 0.14, 'sine', 0.14, 90); splashNoise(0.18, 0.08, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.07); },
  bite() { tone(1240, 0.16, 'square', 0.06); tone(1560, 0.2, 'square', 0.05, null, 0.09); splashNoise(0.25, 0.1, 1100); },
  hook() { tone(520, 0.18, 'triangle', 0.16, 940); },
  reelTick() { tone(1900 + Math.random() * 500, 0.03, 'square', 0.018); },
  strain() { tone(140, 0.3, 'sawtooth', 0.05, 110); },
  splash() { splashNoise(0.45, 0.16, 800); },
  bigSplash() { splashNoise(0.8, 0.24, 550); tone(180, 0.5, 'sine', 0.12, 60); },
  escape() { tone(700, 0.4, 'triangle', 0.12, 240); splashNoise(0.4, 0.1, 600); },
  catchJingle(rarity) {
    const base = [523, 587, 659, 784, 1046];
    const notes = rarity >= 3 ? [523, 659, 784, 1046, 1318] : base.slice(0, 3 + rarity);
    notes.forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, null, i * 0.09));
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.045, null, 0.07); },
  order() { [784, 988, 1175].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, null, i * 0.1)); },
  click() { tone(740, 0.06, 'triangle', 0.06); },
  dawn() { [392, 523, 659].forEach((f, i) => tone(f, 0.7, 'sine', 0.08, null, i * 0.22)); },
};
