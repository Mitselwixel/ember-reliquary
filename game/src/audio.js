// Ember Reliquary — synthesized sound. No audio files: every chime, thud
// and coin is a few oscillators shaped by hand. The context is created
// lazily on the first user gesture so browsers never block it, and a mute
// toggle in the top bar silences everything.

let ctx = null;
let master = null;
let muted = false;

function ensureCtx() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  // A short generated impulse gives the bells a stone-tower tail.
  const verb = ctx.createConvolver();
  const len = Math.floor(ctx.sampleRate * 1.6);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
  }
  verb.buffer = buf;
  const wet = ctx.createGain();
  wet.gain.value = 0.35;
  master.connect(ctx.destination);
  master.connect(verb);
  verb.connect(wet);
  wet.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

export function isMuted() {
  return muted;
}

// One bell partial stack: fundamental + inharmonic overtones, fast attack,
// long exponential decay — close enough to struck bell-metal to sell it.
function bell(freq, { gain = 0.22, decay = 1.8, when = 0 } = {}) {
  if (!ensureCtx() || muted) return;
  const t = ctx.currentTime + when;
  const partials = [
    [1, 1], [2.02, 0.55], [2.74, 0.32], [3.76, 0.18], [5.4, 0.08],
  ];
  for (const [ratio, amp] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * amp, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay * (ratio === 1 ? 1 : 0.55));
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + decay + 0.1);
  }
}

function noiseBurst({ gain = 0.18, dur = 0.16, freq = 900, q = 0.8, when = 0 } = {}) {
  if (!ensureCtx() || muted) return;
  const t = ctx.currentTime + when;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

function thump({ gain = 0.3, from = 130, to = 46, dur = 0.22, when = 0 } = {}) {
  if (!ensureCtx() || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// A pentatonic-ish chime ladder so random card plays still sound musical.
const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.7];
let chimeStep = 0;

export const sfx = {
  unlock() {
    ensureCtx();
  },
  cardPlay(type) {
    if (type === 'attack') {
      bell(CHIME_SCALE[chimeStep % CHIME_SCALE.length], { gain: 0.16, decay: 1.1 });
      noiseBurst({ gain: 0.1, dur: 0.1, freq: 2400 });
    } else if (type === 'power') {
      bell(392, { gain: 0.2, decay: 2.4 });
      bell(587.33, { gain: 0.14, decay: 2.2, when: 0.09 });
    } else {
      bell(CHIME_SCALE[(chimeStep + 2) % CHIME_SCALE.length], { gain: 0.11, decay: 0.9 });
    }
    chimeStep++;
  },
  hit(big = false) {
    thump({ gain: big ? 0.42 : 0.26, from: big ? 160 : 130 });
    noiseBurst({ gain: big ? 0.2 : 0.12, dur: 0.14, freq: 700 });
  },
  block() {
    bell(1567.98, { gain: 0.1, decay: 0.5 });
    noiseBurst({ gain: 0.07, dur: 0.08, freq: 3200 });
  },
  hurt() {
    thump({ gain: 0.34, from: 110, to: 38, dur: 0.3 });
    bell(196, { gain: 0.16, decay: 1.4 });
  },
  burn() {
    noiseBurst({ gain: 0.13, dur: 0.35, freq: 500, q: 0.5 });
  },
  draw() {
    noiseBurst({ gain: 0.045, dur: 0.07, freq: 3800, q: 0.6 });
  },
  coin() {
    bell(1567.98, { gain: 0.12, decay: 0.6 });
    bell(2093, { gain: 0.1, decay: 0.8, when: 0.07 });
  },
  heal() {
    bell(659.25, { gain: 0.12, decay: 1.6 });
    bell(987.77, { gain: 0.1, decay: 1.8, when: 0.12 });
  },
  death() {
    bell(261.63, { gain: 0.2, decay: 2.6 });
    noiseBurst({ gain: 0.16, dur: 0.4, freq: 380, q: 0.5 });
  },
  victory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      bell(f, { gain: 0.18, decay: 2.6, when: i * 0.16 }));
  },
  defeat() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) =>
      bell(f, { gain: 0.18, decay: 2.8, when: i * 0.24 }));
  },
  ui() {
    bell(880, { gain: 0.06, decay: 0.4 });
  },
  error() {
    bell(220, { gain: 0.12, decay: 0.5 });
    bell(233.08, { gain: 0.12, decay: 0.5, when: 0.02 });
  },
};
