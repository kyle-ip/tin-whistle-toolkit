/* Deterministic additive synthesizer for transcription regression. */

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const TIMBRES = {
  whistle: { partials: [1, 0.55, 0.28, 0.12, 0.05], noise: 0.03, overblowFund: 0.35 },
  flute: { partials: [0.35, 1, 0.7, 0.45, 0.2], noise: 0.02, overblowFund: 0.2 },
  dizi: { partials: [0.7, 0.9, 0.55, 0.4, 0.35, 0.2], noise: 0.08, overblowFund: 0.4 }
};

function envelope(t, dur, attack = 0.012, release = 0.04) {
  if (t < 0 || t > dur) return 0;
  if (t < attack) return t / attack;
  if (t > dur - release) return Math.max(0, (dur - t) / release);
  return 1;
}

/**
 * Render mono PCM.
 * notes: { midi, start, end, vibrato?, slideFrom? }[]
 * options: { sampleRate, timbre, seed, gain, reverbRt60, noiseDb, accompany }
 */
export function synthesize(notes, options = {}) {
  const sampleRate = options.sampleRate || 22050;
  const timbre = TIMBRES[options.timbre || "whistle"] || TIMBRES.whistle;
  const rand = mulberry32(options.seed == null ? 1 : options.seed);
  const gain = options.gain == null ? 0.22 : options.gain;
  const last = notes.reduce((m, n) => Math.max(m, n.end), 0);
  const end = Math.max(last, options.minDuration || 0) + (last > 0 ? 0.35 : 0);
  const n = Math.max(1, Math.ceil((end || (options.minDuration || 1.5)) * sampleRate));
  const out = new Float32Array(n);

  notes.forEach((note) => {
    const dur = note.end - note.start;
    if (dur <= 0) return;
    const i0 = Math.floor(note.start * sampleRate);
    const len = Math.ceil(dur * sampleRate);
    const overblow = note.midi >= 74;
    const fundScale = overblow ? timbre.overblowFund : 1;
    for (let i = 0; i < len; i++) {
      const t = i / sampleRate;
      const abs = i0 + i;
      if (abs < 0 || abs >= n) continue;
      let midi = note.midi;
      if (note.slideFrom != null && t < Math.min(0.08, dur * 0.4)) {
        const u = t / Math.min(0.08, dur * 0.4);
        midi = note.slideFrom + (note.midi - note.slideFrom) * u;
      }
      if (note.vibrato) {
        midi += 0.15 * Math.sin(2 * Math.PI * 5.5 * t);
      }
      const hz = midiToHz(midi);
      let sample = 0;
      timbre.partials.forEach((amp, p) => {
        const a = p === 0 ? amp * fundScale : amp;
        sample += a * Math.sin(2 * Math.PI * hz * (p + 1) * t);
      });
      sample += timbre.noise * (rand() * 2 - 1);
      out[abs] += gain * envelope(t, dur) * sample;
    }
  });

  if (options.accompany) {
    const acc = options.accompany;
    const level = acc.level == null ? 0.12 : acc.level;
    (acc.notes || []).forEach((note) => {
      const i0 = Math.floor(note.start * sampleRate);
      const len = Math.ceil((note.end - note.start) * sampleRate);
      for (let i = 0; i < len; i++) {
        const abs = i0 + i;
        if (abs < 0 || abs >= n) continue;
        const t = i / sampleRate;
        const hz = midiToHz(note.midi);
        out[abs] += level * envelope(t, note.end - note.start, 0.02, 0.08) * (
          0.8 * Math.sin(2 * Math.PI * hz * t) +
          0.35 * Math.sin(2 * Math.PI * hz * 2 * t)
        );
      }
    });
  }

  if (options.noiseDb != null) {
    const amp = Math.pow(10, options.noiseDb / 20) * gain;
    for (let i = 0; i < n; i++) out[i] += amp * (rand() * 2 - 1);
  }

  if (options.reverbRt60) {
    applySchroederReverb(out, sampleRate, options.reverbRt60, rand);
  }

  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0.98) {
    const scale = 0.98 / peak;
    for (let i = 0; i < n; i++) out[i] *= scale;
  }
  return { samples: out, sampleRate };
}

function applySchroederReverb(buf, sampleRate, rt60, rand) {
  const delays = [0.0297, 0.0371, 0.0411, 0.0437].map((s) => Math.round(s * sampleRate));
  const g = Math.pow(10, -3 * 0.035 / rt60);
  delays.forEach((delay, di) => {
    const comb = new Float32Array(delay);
    let idx = Math.floor(rand() * delay) % delay;
    const wet = 0.22 + di * 0.02;
    for (let i = 0; i < buf.length; i++) {
      const delayed = comb[idx];
      comb[idx] = buf[i] + delayed * g;
      buf[i] += wet * delayed;
      idx += 1;
      if (idx >= delay) idx = 0;
    }
  });
}

/** Build evenly spaced notes from midi list at a constant IOI. */
export function scaleNotes(midis, ioi = 0.4, gap = 0.05) {
  const notes = [];
  let t = 0.2;
  midis.forEach((midi) => {
    notes.push({ midi, start: t, end: t + ioi - gap });
    t += ioi;
  });
  return notes;
}
