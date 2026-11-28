// FLIPSTEAD's sound: every effect is synthesised here with WebAudio, so the game ships no audio
// file and loads nothing over the network. A quiet two-note pad runs under play, and mining,
// placing, shard pickups, the flip, a hurt and the win each have their own shape.
let ctx = null;
let master = null;
let padGain = null;
let muted = false;
let drone = null;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, duration, options = {}) {
  const a = ensure();
  if (!a) return;
  const { type = 'sine', gain = 0.15, slide = 0, delay = 0, attack = 0.008 } = options;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + duration);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.03);
}

function noise(duration, options = {}) {
  const a = ensure();
  if (!a) return;
  const { gain = 0.2, freq = 900, q = 0.9, delay = 0, sweep = 0 } = options;
  const t = a.currentTime + delay;
  const frames = Math.max(1, Math.floor(a.sampleRate * duration));
  const buffer = a.createBuffer(1, frames, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t);
  filter.Q.value = q;
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + duration);
  const g = a.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

/** Start the quiet pad once, on the first gesture that starts a run. */
function startPad() {
  const a = ensure();
  if (!a || drone) return;
  padGain = a.createGain();
  padGain.gain.value = 0.0001;
  padGain.connect(master);
  padGain.gain.exponentialRampToValueAtTime(0.05, a.currentTime + 3);
  const low = a.createOscillator();
  low.type = 'triangle';
  low.frequency.value = 55;
  const high = a.createOscillator();
  high.type = 'sine';
  high.frequency.value = 110;
  high.detune.value = 7;
  const lfo = a.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = a.createGain();
  lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain).connect(padGain.gain);
  const filter = a.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  low.connect(filter);
  high.connect(filter);
  filter.connect(padGain);
  low.start();
  high.start();
  lfo.start();
  drone = { low, high, lfo };
}

/** Switch the pad down while paused or over, and back up in play. */
function setPlaying(playing) {
  if (!ctx || !padGain) return;
  const t = ctx.currentTime;
  padGain.gain.cancelScheduledValues(t);
  padGain.gain.setValueAtTime(Math.max(0.0001, padGain.gain.value), t);
  padGain.gain.exponentialRampToValueAtTime(playing ? 0.05 : 0.0001, t + 0.6);
}

const sounds = {
  dig() {
    noise(0.13, { gain: 0.16, freq: 620, q: 0.7, sweep: -260 });
    tone(96, 0.1, { type: 'square', gain: 0.05, slide: -30 });
  },
  place() {
    noise(0.07, { gain: 0.12, freq: 1500, q: 1.2 });
    tone(210, 0.09, { type: 'triangle', gain: 0.09, slide: -80 });
  },
  pickup() {
    tone(660, 0.24, { type: 'triangle', gain: 0.14 });
    tone(990, 0.34, { type: 'sine', gain: 0.11, delay: 0.07 });
    tone(1320, 0.5, { type: 'sine', gain: 0.09, delay: 0.15 });
  },
  amber() {
    tone(520, 0.12, { type: 'triangle', gain: 0.07 });
  },
  flip() {
    noise(0.5, { gain: 0.14, freq: 380, q: 0.6, sweep: 2200 });
    tone(160, 0.5, { type: 'sine', gain: 0.12, slide: 540 });
    tone(80, 0.6, { type: 'triangle', gain: 0.1, slide: -40 });
  },
  jump() {
    tone(340, 0.09, { type: 'triangle', gain: 0.05, slide: 120 });
  },
  hurt() {
    noise(0.4, { gain: 0.2, freq: 700, q: 0.5, sweep: -560 });
    tone(240, 0.45, { type: 'sawtooth', gain: 0.12, slide: -170 });
  },
  lose() {
    tone(330, 0.5, { type: 'triangle', gain: 0.13, slide: -120 });
    tone(220, 0.7, { type: 'sine', gain: 0.12, slide: -120, delay: 0.16 });
    tone(146, 1.0, { type: 'sine', gain: 0.1, slide: -60, delay: 0.34 });
  },
  win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((f, i) => tone(f, 0.6, { type: i < 2 ? 'triangle' : 'sine', gain: 0.12, delay: i * 0.11 }));
  },
  start() {
    tone(392, 0.2, { type: 'triangle', gain: 0.1 });
    tone(587, 0.3, { type: 'sine', gain: 0.09, delay: 0.1 });
  },
};

export function createAudio() {
  return {
    play(name) {
      if (muted) return;
      const fn = sounds[name];
      if (fn) fn();
    },
    startPad,
    setPlaying,
    toggle() {
      muted = !muted;
      const a = ensure();
      if (a && master) master.gain.setTargetAtTime(muted ? 0 : 0.55, a.currentTime, 0.05);
      return muted;
    },
    get muted() {
      return muted;
    },
  };
}
