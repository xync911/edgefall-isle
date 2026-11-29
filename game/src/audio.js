// All sound is synthesized live with WebAudio: no audio files, no network. The context is
// created on the first click (browsers require a gesture), with short envelopes for mining
// and placing, a rising creak plus warning beeps for the cracking rim, a bright pickup
// arpeggio, a win fanfare and a long descending fall.

let ctx = null;
let master = null;
let noiseBuffer = null;
let ambienceOn = false;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.55;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  master.connect(comp).connect(ctx.destination);
  const len = Math.floor(ctx.sampleRate * 1.4);
  noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.72 + (Math.random() * 2 - 1) * 0.28;
    data[i] = last;
  }
  return ctx;
}

function unlock() {
  const c = ensure();
  if (!c) return;
  if (c.state === 'suspended') c.resume();
  if (!ambienceOn) {
    ambienceOn = true;
    ambience();
  }
}

function tone({ freq, to, dur = 0.15, type = 'sine', vol = 0.2, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function noise({ dur = 0.2, vol = 0.2, type = 'lowpass', freq = 1200, to = null, q = 0.8, delay = 0 }) {
  if (!ctx || !noiseBuffer) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (to) filter.frequency.exponentialRampToValueAtTime(Math.max(80, to), t + dur);
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function ambience() {
  if (!ctx) return;
  const t = ctx.currentTime;
  for (const [freq, type, vol] of [[48, 'sine', 0.035], [72.5, 'triangle', 0.012], [96, 'sine', 0.008]]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = vol;
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07 + Math.random() * 0.05;
    lfoGain.gain.value = vol * 0.4;
    lfo.connect(lfoGain).connect(gain.gain);
    osc.connect(gain).connect(master);
    osc.start(t);
    lfo.start(t);
  }
  const wind = ctx.createBufferSource();
  wind.buffer = noiseBuffer;
  wind.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 320;
  filter.Q.value = 0.4;
  const gain = ctx.createGain();
  gain.gain.value = 0.012;
  wind.connect(filter).connect(gain).connect(master);
  wind.start(t);
}

export function createAudio() {
  return {
    unlock,
    mine() {
      noise({ dur: 0.11, vol: 0.22, freq: 1500, to: 420, q: 0.7 });
      tone({ freq: 120, to: 55, dur: 0.13, type: 'triangle', vol: 0.16 });
    },
    place() {
      tone({ freq: 300, to: 190, dur: 0.075, type: 'square', vol: 0.09 });
      noise({ dur: 0.06, vol: 0.1, freq: 2400, to: 900 });
    },
    crack() {
      // A rising stone creak, then three bright warning beeps.
      noise({ dur: 0.9, vol: 0.22, type: 'bandpass', freq: 260, to: 1300, q: 2.4 });
      noise({ dur: 1.3, vol: 0.16, freq: 150, to: 90 });
      for (let i = 0; i < 3; i++) {
        tone({ freq: 720 + i * 120, to: 700 + i * 120, dur: 0.12, type: 'square', vol: 0.07, delay: 0.16 + i * 0.17 });
      }
    },
    pickup() {
      const notes = [659.25, 880, 1174.66];
      notes.forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'triangle', vol: 0.16, delay: i * 0.07 }));
      tone({ freq: 1567.98, dur: 0.42, type: 'sine', vol: 0.12, delay: 0.23 });
      noise({ dur: 0.3, vol: 0.05, type: 'highpass', freq: 3000 });
    },
    win() {
      const chord = [261.63, 329.63, 392, 523.25];
      chord.forEach((f, i) => tone({ freq: f, dur: 1.5, type: 'triangle', vol: 0.11, delay: i * 0.13 }));
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone({ freq: f, dur: 0.9, type: 'sine', vol: 0.13, delay: 0.55 + i * 0.16 }));
      for (let i = 0; i < 4; i++) noise({ dur: 0.5, vol: 0.03, type: 'highpass', freq: 4200, delay: 0.6 + i * 0.2 });
    },
    fall() {
      tone({ freq: 340, to: 38, dur: 1.4, type: 'sawtooth', vol: 0.13 });
      noise({ dur: 1.6, vol: 0.2, type: 'lowpass', freq: 900, to: 120 });
      tone({ freq: 150, to: 40, dur: 1.1, type: 'sine', vol: 0.12, delay: 0.15 });
    },
    impact() {
      noise({ dur: 0.2, vol: 0.12, freq: 400, to: 120 });
      tone({ freq: 70, to: 40, dur: 0.25, type: 'sine', vol: 0.1 });
    },
  };
}
