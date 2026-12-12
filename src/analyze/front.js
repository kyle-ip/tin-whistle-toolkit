/* Pitch and beat front-end using pYIN, Basic Pitch, and Ellis beat tracking. */

import { notes as pyinNotes, track as pyinTrack } from "@audio/pitch-pyin";
import { beatTrack, detect } from "@audio/beat";
import { hasAccompaniment } from "./lead.js";

export const ANALYZE_RATE = 22050;
/** Default floor sits just under low C so a low whistle still speaks, without tracking bass. */
export const FMIN = 240;
export const FMAX = 2800;
export const MIN_NOTE = 0.03;

/** Tighten the search once the whistle is known. High Bb still clears ~466 Hz. */
export function fminForWhistle(whistleId) {
  const id = String(whistleId || "");
  if (id.startsWith("high")) return 400;
  if (id.startsWith("mid")) return 300;
  if (id.startsWith("low")) return 220;
  return FMIN;
}

let basicPitchPromise = null;

function hzToMidi(hz) {
  return 69 + 12 * Math.log2(hz / 440);
}

export function mixDown(audioBuffer) {
  const length = audioBuffer.length;
  const channels = audioBuffer.numberOfChannels;
  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  return mono;
}

function sinc(x) {
  if (Math.abs(x) < 1e-8) return 1;
  return Math.sin(Math.PI * x) / (Math.PI * x);
}

/** Hann-windowed sinc resample. Kernel weights are renormalized so the passband gain stays near 1. */
export function resample(samples, fromRate, toRate = ANALYZE_RATE) {
  if (fromRate === toRate) return samples;
  const outLen = Math.max(1, Math.floor(samples.length * toRate / fromRate));
  const out = new Float32Array(outLen);
  const fc = Math.min(fromRate, toRate) * 0.45 / fromRate;
  const half = 48;
  const step = fromRate / toRate;
  for (let i = 0; i < outLen; i++) {
    const center = i * step;
    let acc = 0;
    let weight = 0;
    const j0 = Math.floor(center) - half;
    const j1 = Math.floor(center) + half;
    for (let j = j0; j <= j1; j++) {
      const x = center - j;
      const window = 0.5 + 0.5 * Math.cos(Math.PI * x / half);
      const w = 2 * fc * sinc(2 * fc * x) * window;
      weight += w;
      if (j < 0 || j >= samples.length) continue;
      acc += samples[j] * w;
    }
    out[i] = weight > 1e-8 ? acc / weight : 0;
  }
  return out;
}

/** Butterworth high-pass, used to keep breath and rumble out of the pitch tracker. */
export function highpass(samples, sampleRate, freq = 100) {
  if (!samples.length || freq <= 0 || freq >= sampleRate * 0.45) return samples;
  const w0 = 2 * Math.PI * freq / sampleRate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * 0.7071);
  const b0 = (1 + cos) / 2;
  const b1 = -(1 + cos);
  const b2 = (1 + cos) / 2;
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  const out = new Float32Array(samples.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i];
    const y = (b0 / a0) * x + (b1 / a0) * x1 + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

export function peakNormalize(samples, target = 0.9) {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  if (peak < 1e-6) return samples;
  const scale = target / peak;
  const out = new Float32Array(samples.length);
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] * scale;
  return out;
}

/** Stretch each tracker's own confidence into 0..1 so pYIN clarity and Basic Pitch amplitude can share a weight. */
export function normalizeConfidence(notes) {
  if (!notes.length) return notes;
  const vals = notes.map((n) => (n.confidence == null ? 0.5 : n.confidence)).sort((a, b) => a - b);
  const p90 = vals[Math.min(vals.length - 1, Math.floor(vals.length * 0.9))];
  const scale = p90 > 1e-4 ? p90 : 1;
  return notes.map((n) => {
    const c = n.confidence == null ? 0.5 : n.confidence;
    return Object.assign({}, n, { confidence: Math.max(0.05, Math.min(1, c / scale)) });
  });
}

function toNoteList(pyin) {
  return normalizeConfidence(pyin.map((n) => ({
    start: n.time,
    end: n.time + n.duration,
    midi: n.midi,
    confidence: n.clarity,
    source: "pyin"
  })));
}

async function loadBasicPitch() {
  if (basicPitchPromise) return basicPitchPromise;
  basicPitchPromise = (async () => {
    await installFileFetch();
    const [{ BasicPitch, addPitchBendsToNoteEvents, noteFramesToTime, outputToNotesPoly }, tf] = await Promise.all([
      import("@spotify/basic-pitch"),
      import("@tensorflow/tfjs")
    ]);
    try {
      await tf.setBackend("cpu");
      await tf.ready();
    } catch (_) {
      /* browser may already have a backend */
    }
    const modelUrl = resolveBasicPitchModelUrl();
    const pitch = new BasicPitch(modelUrl);
    return { pitch, addPitchBendsToNoteEvents, noteFramesToTime, outputToNotesPoly };
  })();
  return basicPitchPromise;
}

/** Node's fetch cannot read file: URLs. Teach it before TensorFlow loads the weights. */
async function installFileFetch() {
  if (typeof window !== "undefined") return;
  if (globalThis.__tinWhistleFileFetch) return;
  globalThis.__tinWhistleFileFetch = true;
  const fsName = "node:fs/promises";
  const urlName = "node:url";
  const { readFile } = await import(fsName);
  const { fileURLToPath } = await import(urlName);
  const original = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const href = typeof input === "string" ? input : input && input.url;
    if (typeof href === "string" && href.startsWith("file:")) {
      const data = await readFile(fileURLToPath(href));
      const body = href.endsWith(".json") ? data.toString("utf8") : new Uint8Array(data);
      return new Response(body, { status: 200 });
    }
    return original(input, init);
  };
}

function resolveBasicPitchModelUrl() {
  if (typeof window !== "undefined" && window.location && window.location.protocol !== "file:") {
    const base = import.meta.env.BASE_URL || "/";
    return new URL(`${base}models/basic-pitch/model.json`, window.location.origin).href;
  }
  // Node / file:// — load weights shipped next to the package.
  return new URL("../../node_modules/@spotify/basic-pitch/model/model.json", import.meta.url).href;
}

function median(values) {
  if (!values.length) return 0;
  const list = values.slice().sort((a, b) => a - b);
  return list[Math.floor(list.length / 2)];
}

/**
 * Basic Pitch bends are contour bins (3 per semitone).
 * A slide is the shift from the first third of the note to the last third.
 */
function bendSemitones(bends) {
  if (!bends || bends.length < 3) return null;
  const semi = bends.map((b) => b / 3);
  const third = Math.max(1, Math.floor(semi.length / 3));
  const delta = median(semi.slice(semi.length - third)) - median(semi.slice(0, third));
  if (Math.abs(delta) < 0.7) return null;
  return delta;
}

function mapBasicPitchNotes(poly) {
  return normalizeConfidence(poly.map((n) => ({
    start: n.startTimeSeconds,
    end: n.startTimeSeconds + n.durationSeconds,
    midi: n.pitchMidi,
    confidence: n.amplitude == null ? 0.8 : n.amplitude,
    bend: bendSemitones(n.pitchBends),
    source: "basic-pitch"
  })));
}

export async function runBasicPitch(samples, onProgress) {
  const packs = await runBasicPitchPacks(samples, onProgress);
  return packs.strict;
}

/**
 * One Basic Pitch pass, two decode thresholds.
 * strict: better for chords; sensitive: better for short cuts.
 */
export async function runBasicPitchPacks(samples, onProgress) {
  const {
    pitch,
    addPitchBendsToNoteEvents,
    noteFramesToTime,
    outputToNotesPoly
  } = await loadBasicPitch();
  const frames = [];
  const onsets = [];
  const contours = [];
  await pitch.evaluateModel(
    samples,
    (f, o, c) => {
      frames.push(...f);
      onsets.push(...o);
      contours.push(...c);
    },
    (p) => {
      if (onProgress) onProgress(p);
    }
  );
  function decode(onsetThresh, frameThresh) {
    return mapBasicPitchNotes(
      noteFramesToTime(
        addPitchBendsToNoteEvents(
          contours,
          outputToNotesPoly(frames, onsets, onsetThresh, frameThresh, 5, true, null, null, MIN_NOTE)
        )
      )
    );
  }
  return {
    strict: decode(0.5, 0.3),
    sensitive: decode(0.35, 0.22)
  };
}

export function runPyin(samples, sampleRate = ANALYZE_RATE, minFreq = FMIN) {
  const events = pyinNotes(samples, {
    fs: sampleRate,
    minFreq: minFreq,
    maxFreq: FMAX,
    minDuration: MIN_NOTE
  });
  return toNoteList(events);
}

/** Frame-level f0 for ornament splitting. */
export function runPyinTrack(samples, sampleRate = ANALYZE_RATE, minFreq = FMIN) {
  return pyinTrack(samples, {
    fs: sampleRate,
    minFreq: minFreq,
    maxFreq: FMAX
  });
}

/** RMS energy in a short window around each beat time. */
export function beatEnergies(samples, sampleRate, beats, windowSec = 0.04) {
  const half = Math.max(1, Math.floor((windowSec * sampleRate) / 2));
  return beats.map((t) => {
    const center = Math.floor(t * sampleRate);
    let sum = 0;
    let n = 0;
    for (let i = center - half; i <= center + half; i++) {
      if (i < 0 || i >= samples.length) continue;
      sum += samples[i] * samples[i];
      n += 1;
    }
    return n ? Math.sqrt(sum / n) : 0;
  });
}

/**
 * Rotate the beat grid so bar-strong beats land on high-energy beats for 4/4.
 * Returns { beats, energies, shift }.
 */
export function alignDownbeats(beats, energies, barBeats = 4) {
  if (!beats || beats.length < barBeats * 2 || !energies || energies.length !== beats.length) {
    return { beats, energies, shift: 0 };
  }
  let best = { shift: 0, score: -Infinity };
  for (let shift = 0; shift < barBeats; shift++) {
    let strong = 0;
    let n = 0;
    for (let i = shift; i < beats.length; i += barBeats) {
      strong += energies[i];
      n += 1;
    }
    const score = n ? strong / n : 0;
    if (score > best.score) best = { shift, score };
  }
  if (!best.shift) return { beats, energies, shift: 0 };
  return {
    beats: beats.slice(best.shift),
    energies: energies.slice(best.shift),
    shift: best.shift
  };
}

export function runBeats(samples, sampleRate = ANALYZE_RATE) {
  let beats = [];
  let bpm = 0;
  let confidence = 0;
  let onsets = [];
  try {
    const tracked = beatTrack(samples, { fs: sampleRate, minBpm: 40, maxBpm: 220 });
    if (tracked.beats && tracked.beats.length >= 2) {
      beats = Array.from(tracked.beats);
      bpm = tracked.bpm;
      confidence = tracked.confidence;
    }
  } catch (_) {
    /* fall through */
  }
  if (beats.length < 2) {
    const full = detect(samples, { fs: sampleRate, minBpm: 40, maxBpm: 220 });
    beats = Array.from(full.beats || []);
    bpm = full.bpm;
    confidence = full.confidence;
    onsets = Array.from(full.onsets || []);
  }
  // Do not rotate onto a 4/4 downbeat here — meter-specific alignment lives in downbeatFit.
  const energies = beatEnergies(samples, sampleRate, beats);
  return {
    beats,
    bpm,
    confidence,
    onsets,
    energies,
    downbeatShift: 0
  };
}

/**
 * Choose pitch front-end notes.
 * Tries pYIN first; if notes overlap enough, switches to Basic Pitch.
 */
export async function extractNotes(samples, options = {}) {
  const onProgress = options.onProgress;
  if (onProgress) onProgress(0.2);
  const mono = runPyin(samples);
  if (onProgress) onProgress(0.45);
  const accompanied = hasAccompaniment(mono) || options.forceBasicPitch;
  if (!accompanied && !options.preferBasicPitch) {
    return { notes: mono, backend: "pyin", accompanied: false };
  }
  try {
    const poly = await runBasicPitch(samples, (p) => {
      if (onProgress) onProgress(0.45 + 0.35 * p);
    });
    if (poly.length >= Math.max(1, mono.length * 0.5)) {
      return { notes: poly, backend: "basic-pitch", accompanied: true };
    }
  } catch (error) {
    if (options.requireBasicPitch) throw error;
  }
  return { notes: mono, backend: "pyin", accompanied: false };
}

export async function prepareAudio(samples, sampleRate, options = {}) {
  let audio = samples;
  if (sampleRate !== ANALYZE_RATE) audio = resample(samples, sampleRate, ANALYZE_RATE);
  audio = highpass(audio, ANALYZE_RATE, 100);
  audio = peakNormalize(audio);
  if (options.onProgress) options.onProgress(0.12);
  return { samples: audio, sampleRate: ANALYZE_RATE };
}

function bitReverseSwap(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      let tmp = re[i];
      re[i] = re[j];
      re[j] = tmp;
      tmp = im[i];
      im[i] = im[j];
      im[j] = tmp;
    }
  }
}

function fftMagnitude(frame) {
  const n = frame.length;
  const re = Float32Array.from(frame);
  const im = new Float32Array(n);
  bitReverseSwap(re, im);
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len;
    const wlenRe = Math.cos(ang);
    const wlenIm = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      const half = len >> 1;
      for (let k = 0; k < half; k++) {
        const j = i + k + half;
        const vRe = re[j] * wRe - im[j] * wIm;
        const vIm = re[j] * wIm + im[j] * wRe;
        re[j] = re[i + k] - vRe;
        im[j] = im[i + k] - vIm;
        re[i + k] += vRe;
        im[i + k] += vIm;
        const nextRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextRe;
      }
    }
  }
  const mag = new Float32Array(n >> 1);
  for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i]);
  return mag;
}

function binOf(hz, binHz, nBins) {
  return Math.max(1, Math.min(nBins - 2, Math.round(hz / binHz)));
}

/**
 * True when a second tone, not a harmonic of the pYIN note, is loud in many frames.
 * Lets a clean solo skip Basic Pitch.
 */
export function likelyAccompanied(samples, sampleRate, notes) {
  if (!notes || notes.length < 3) return false;
  if (hasAccompaniment(notes, 0.12)) return true;
  const n = 1024;
  const binHz = sampleRate / n;
  const step = Math.max(1, Math.floor(notes.length / 16));
  let extra = 0;
  let checked = 0;
  for (let i = 0; i < notes.length; i += step) {
    const note = notes[i];
    const f0 = 440 * Math.pow(2, ((note.midi || 69) - 69) / 12);
    if (!(f0 > 80 && f0 < 4000)) continue;
    const center = Math.floor(((note.start + note.end) / 2) * sampleRate);
    const start = center - (n >> 1);
    if (start < 0 || start + n > samples.length) continue;
    const frame = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (n - 1));
      frame[k] = samples[start + k] * w;
    }
    const mag = fftMagnitude(frame);
    let harm = 0;
    for (let h = 1; h <= 6; h++) harm = Math.max(harm, mag[binOf(f0 * h, binHz, mag.length)]);
    if (harm < 1e-4) continue;
    checked += 1;
    const limit = harm * Math.pow(10, -15 / 20);
    let found = false;
    for (let k = 1; k < mag.length - 1; k++) {
      const hz = k * binHz;
      if (hz < 180 || hz > 2500) continue;
      if (mag[k] < limit || mag[k] < mag[k - 1] || mag[k] < mag[k + 1]) continue;
      let harmonic = false;
      for (let h = 1; h <= 6; h++) {
        const cents = Math.abs(1200 * Math.log2(hz / (f0 * h)));
        if (cents < 70) {
          harmonic = true;
          break;
        }
      }
      if (!harmonic) {
        found = true;
        break;
      }
    }
    if (found) extra += 1;
  }
  return checked >= 3 && extra / checked >= 0.4;
}

export { hzToMidi };
