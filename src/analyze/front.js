/* Pitch and beat front-end using pYIN, Basic Pitch, and Ellis beat tracking. */

import { notes as pyinNotes, track as pyinTrack } from "@audio/pitch-pyin";
import { beatTrack, detect } from "@audio/beat";
import { hasAccompaniment } from "./lead.js";

export const ANALYZE_RATE = 22050;
export const FMIN = 120;
export const FMAX = 2800;
export const MIN_NOTE = 0.03;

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

/** Kaiser-windowed sinc resample toward ANALYZE_RATE. */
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
    const j0 = Math.floor(center) - half;
    const j1 = Math.floor(center) + half;
    for (let j = j0; j <= j1; j++) {
      if (j < 0 || j >= samples.length) continue;
      const x = center - j;
      const window = 0.5 + 0.5 * Math.cos(Math.PI * x / half);
      acc += samples[j] * 2 * fc * sinc(2 * fc * x) * window;
    }
    out[i] = acc;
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

function toNoteList(pyin) {
  return pyin.map((n) => ({
    start: n.time,
    end: n.time + n.duration,
    midi: n.midi,
    confidence: n.clarity,
    source: "pyin"
  }));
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

function mapBasicPitchNotes(poly) {
  return poly.map((n) => ({
    start: n.startTimeSeconds,
    end: n.startTimeSeconds + n.durationSeconds,
    midi: n.pitchMidi,
    confidence: n.amplitude == null ? 0.8 : n.amplitude,
    bend: n.pitchBends && n.pitchBends.length
      ? (n.pitchBends[n.pitchBends.length - 1] - n.pitchBends[0]) / 3
      : null,
    source: "basic-pitch"
  }));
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

export function runPyin(samples, sampleRate = ANALYZE_RATE) {
  const events = pyinNotes(samples, {
    fs: sampleRate,
    minFreq: FMIN,
    maxFreq: FMAX,
    minDuration: MIN_NOTE
  });
  return toNoteList(events);
}

/** Frame-level f0 for ornament splitting. */
export function runPyinTrack(samples, sampleRate = ANALYZE_RATE) {
  return pyinTrack(samples, {
    fs: sampleRate,
    minFreq: FMIN,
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
  audio = peakNormalize(audio);
  if (options.onProgress) options.onProgress(0.12);
  return { samples: audio, sampleRate: ANALYZE_RATE };
}

export { hzToMidi };
