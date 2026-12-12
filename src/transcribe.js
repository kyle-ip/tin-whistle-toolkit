/* Monophonic tin-whistle transcription.
   High whistles are written an octave below sounding pitch.
   Middle and low whistles are written at sounding pitch.
   Pitch/beat front-end lives in src/analyze/; this file packages ABC drafts. */

import { analyzeCandidates } from "./analyze/pipeline.js";
import { evaluateRanked } from "./analyze/evaluate.js";
import { strategyLabel } from "./analyze/rank.js";
import { snapPitch, keyOf as analysisKey } from "./analyze/keyWhistle.js";
import { quantizeNotes, timeOfSlot as gridTimeOfSlot } from "./analyze/quantize.js";
import { prefixForFlags } from "./ornaments.js";

const MIN_NOTES = 4;
export const TRANSCRIBE_METERS = ["2/4", "3/4", "4/4", "5/4", "6/8", "9/8", "12/8"];
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];
const MIX_STEPS = [0, 2, 4, 5, 7, 9, 10];
const DOR_STEPS = [0, 2, 3, 5, 7, 9, 10];
const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const MIX_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 3.7, 2.2, 5.19, 2.39, 3.66, 4.5, 1.7];
const DOR_PROFILE = [6.35, 2.2, 3.5, 4.7, 2.4, 3.5, 2.2, 5.19, 2.2, 4.1, 3.4, 1.8];

export const TRANSCRIBE_KEYS = [
  { id: "C", root: "C", mode: "major", minor: false, sig: {}, flats: false },
  { id: "G", root: "G", mode: "major", minor: false, sig: { F: 1 }, flats: false },
  { id: "D", root: "D", mode: "major", minor: false, sig: { F: 1, C: 1 }, flats: false },
  { id: "A", root: "A", mode: "major", minor: false, sig: { F: 1, C: 1, G: 1 }, flats: false },
  { id: "F", root: "F", mode: "major", minor: false, sig: { B: -1 }, flats: true },
  { id: "Bb", root: "B♭", mode: "major", minor: false, sig: { B: -1, E: -1 }, flats: true },
  { id: "Em", root: "E", mode: "minor", minor: true, sig: { F: 1 }, flats: false },
  { id: "Am", root: "A", mode: "minor", minor: true, sig: {}, flats: false },
  { id: "Bm", root: "B", mode: "minor", minor: true, sig: { F: 1, C: 1 }, flats: false },
  { id: "Dm", root: "D", mode: "minor", minor: true, sig: { B: -1 }, flats: true },
  { id: "Dmix", root: "D", mode: "mix", minor: false, sig: { F: 1 }, flats: false },
  { id: "Gmix", root: "G", mode: "mix", minor: false, sig: {}, flats: false },
  { id: "Amix", root: "A", mode: "mix", minor: false, sig: { F: 1, C: 1 }, flats: false },
  { id: "Edor", root: "E", mode: "dor", minor: false, sig: { F: 1, C: 1 }, flats: false },
  { id: "Ador", root: "A", mode: "dor", minor: false, sig: { F: 1 }, flats: false },
  { id: "Ddor", root: "D", mode: "dor", minor: false, sig: {}, flats: false }
];

export const WHISTLES = [
  { id: "high-d", register: "high", bell: 62, sounding: 74, prior: ["D", "G", "Dmix", "Gmix", "Bm", "Em", "Edor", "Ador"] },
  { id: "high-c", register: "high", bell: 60, sounding: 72, prior: ["C", "F", "Am", "Dm", "Gmix", "Ddor"] },
  { id: "high-bb", register: "high", bell: 58, sounding: 70, prior: ["Bb", "F", "Dm"] },
  { id: "mid-g", register: "mid", bell: 67, sounding: 67, prior: ["G", "C", "Gmix", "Em", "Am", "Ador"] },
  { id: "mid-f", register: "mid", bell: 65, sounding: 65, prior: ["F", "Bb", "Dm"] },
  { id: "mid-a", register: "mid", bell: 69, sounding: 69, prior: ["A", "D", "Amix", "Bm", "Edor"] },
  { id: "low-d", register: "low", bell: 62, sounding: 62, prior: ["D", "G", "Dmix", "Gmix", "Bm", "Em", "Edor", "Ador"] },
  { id: "low-c", register: "low", bell: 60, sounding: 60, prior: ["C", "F", "Am", "Dm", "Gmix", "Ddor"] }
];

export const INSTRUMENTS = {
  whistle: { id: "whistle", ornament: 0.045, voices: WHISTLES }
};

const SHARP_SPELL = [
  ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
  ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]
];
const FLAT_SPELL = [
  ["C", 0], ["D", -1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
  ["G", -1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0]
];

function fail(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function keyOf(id) {
  return TRANSCRIBE_KEYS.find(function (item) { return item.id === id; }) || TRANSCRIBE_KEYS[2];
}

function whistleOf(id) {
  return WHISTLES.find(function (item) { return item.id === id; }) || WHISTLES[0];
}

function instrumentOf(id) {
  return INSTRUMENTS[id] || INSTRUMENTS.whistle;
}

function stepsOf(key) {
  if (key.mode === "mix") return MIX_STEPS;
  if (key.mode === "dor") return DOR_STEPS;
  if (key.mode === "minor" || key.minor) return MINOR_STEPS;
  return MAJOR_STEPS;
}

function profileOf(key) {
  if (key.mode === "mix") return MIX_PROFILE;
  if (key.mode === "dor") return DOR_PROFILE;
  if (key.mode === "minor" || key.minor) return MINOR_PROFILE;
  return MAJOR_PROFILE;
}

function modeName(key, english) {
  if (key.mode === "mix") return english ? key.root + " mixolydian" : key.root + " 混合利底亚";
  if (key.mode === "dor") return english ? key.root + " dorian" : key.root + " 多利亚";
  if (key.mode === "minor" || key.minor) return english ? key.root + " minor" : key.root + " 小调";
  return english ? key.root + " major" : key.root + " 大调";
}

function meterInfo(meter) {
  const match = String(meter || "4/4").match(/^(\d+)\/(\d+)$/);
  const num = match ? Number(match[1]) : 4;
  const den = match ? Number(match[2]) : 4;
  const compound = den === 8 && num % 3 === 0 && num >= 6;
  if (compound) return { beats: num / 3, beatLen: 3 / den, compound: true, meter: num + "/" + den };
  return { beats: num, beatLen: 1 / den, compound: false, meter: num + "/" + den };
}

function median(values) {
  if (!values.length) return 0;
  const list = values.slice().sort(function (a, b) { return a - b; });
  const mid = Math.floor(list.length / 2);
  if (list.length % 2) return list[mid];
  return (list[mid - 1] + list[mid]) / 2;
}

function pitchClass(midi) {
  return ((Math.round(midi) % 12) + 12) % 12;
}

function mixDown(audioBuffer) {
  const length = audioBuffer.length;
  const channels = audioBuffer.numberOfChannels;
  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  return mono;
}

function legato(notes) {
  return notes.map(function (note, index) {
    const next = notes[index + 1];
    let end = note.end;
    if (next) {
      const gap = next.start - note.end;
      const ioi = next.start - note.start;
      if (gap < 0.08 || (ioi > 0 && gap < 0.35 * ioi)) end = next.start;
    }
    return { pitch: note.pitch, start: note.start, end: end };
  });
}

function onsetEnvelope(notes) {
  const t0 = notes[0].start;
  const t1 = Math.max(notes[notes.length - 1].start, notes[notes.length - 1].end);
  const step = 0.01;
  const n = Math.max(2, Math.round((t1 - t0) / step) + 1);
  const env = new Float32Array(n);
  notes.forEach(function (note) {
    const index = Math.round((note.start - t0) / step);
    if (index >= 0 && index < n) env[index] += Math.max(0.2, note.end - note.start);
  });
  return { env: env, t0: t0, step: step };
}

function periodCandidates(notes) {
  const gaps = [];
  for (let i = 1; i < notes.length; i++) {
    const gap = notes[i].start - notes[i - 1].start;
    if (gap > 0.08 && gap < 2.2) gaps.push(gap);
  }
  const med = median(gaps) || 0.5;
  const seeds = [med, med * 2, med * 3].filter(function (value) { return value >= 0.22 && value <= 2.05; });
  const packed = onsetEnvelope(notes);
  const minLag = Math.round(0.22 / packed.step);
  const maxLag = Math.min(packed.env.length - 2, Math.round(2 / packed.step));
  const sums = [];
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i + lag < packed.env.length; i++) sum += packed.env[i] * packed.env[i + lag];
    sums.push(sum);
  }
  const peaks = [];
  for (let i = 1; i < sums.length - 1; i++) {
    if (sums[i] >= sums[i - 1] && sums[i] > sums[i + 1]) peaks.push({ sum: sums[i], lag: (minLag + i) * packed.step });
  }
  peaks.sort(function (a, b) { return b.sum - a.sum; });
  peaks.slice(0, 4).forEach(function (peak) { seeds.push(peak.lag); });
  const unique = [];
  seeds.forEach(function (seed) {
    if (!unique.some(function (item) { return Math.abs(item - seed) < 0.03; })) unique.push(seed);
  });
  return { periods: unique, medianIoi: med };
}

function trackBeats(notes, period) {
  const packed = onsetEnvelope(notes);
  const env = packed.env;
  const step = packed.step;
  const minLag = Math.max(1, Math.round(period * 0.85 / step));
  const maxLag = Math.max(minLag, Math.round(period * 1.15 / step));
  const n = env.length;
  const score = new Float64Array(n);
  const back = new Int32Array(n);
  back.fill(-1);
  for (let i = 0; i < n; i++) {
    score[i] = env[i];
    const start = Math.max(0, i - maxLag);
    const stop = i - minLag;
    for (let j = start; j <= stop; j++) {
      const lag = (i - j) * step;
      const pen = Math.abs(lag - period) / period * 0.35;
      const value = score[j] + env[i] - pen;
      if (value > score[i]) {
        score[i] = value;
        back[i] = j;
      }
    }
  }
  let end = 0;
  const begin = Math.floor(n * 0.6);
  for (let i = begin; i < n; i++) if (score[i] >= score[end]) end = i;
  const beats = [];
  for (let i = end; i >= 0; i = back[i]) {
    beats.push(packed.t0 + i * step);
    if (back[i] < 0) break;
  }
  beats.reverse();
  if (beats.length < 2) {
    const fallback = [];
    const last = notes[notes.length - 1].end;
    for (let t = notes[0].start; t <= last + period * 0.2; t += period) fallback.push(t);
    return fallback;
  }
  return beats;
}

function slotOfTime(time, beats, slotsPerBeat) {
  if (time <= beats[0]) {
    const span = beats.length > 1 ? beats[1] - beats[0] : 0.5;
    return Math.round((time - beats[0]) / (span / slotsPerBeat));
  }
  let i = beats.length - 2;
  for (let k = 0; k < beats.length - 1; k++) {
    if (time < beats[k + 1]) {
      i = k;
      break;
    }
  }
  const span = Math.max(0.05, beats[i + 1] - beats[i]);
  const frac = (time - beats[i]) / span;
  return Math.round((i + frac) * slotsPerBeat);
}

function timeOfSlot(slot, beats, slotsPerBeat) {
  const pos = slot / slotsPerBeat;
  const span0 = beats.length > 1 ? beats[1] - beats[0] : 0.5;
  if (pos <= 0) return beats[0] + pos * span0;
  const i = Math.min(beats.length - 2, Math.floor(pos));
  const frac = pos - i;
  const span = Math.max(0.05, beats[i + 1] - beats[i]);
  return beats[i] + frac * span;
}

function chooseRhythm(notes, meterOpt) {
  const found = periodCandidates(notes);
  const meters = meterOpt ? [meterOpt] : TRANSCRIBE_METERS;
  let best = null;
  found.periods.forEach(function (period) {
    const beats = trackBeats(notes, period);
    meters.forEach(function (meter) {
      const info = meterInfo(meter);
      const slotsPerBeat = info.compound ? 6 : 4;
      const slotsPerBar = info.beats * slotsPerBeat;
      const ternary = Math.abs(found.medianIoi / period - 1 / 3) < 0.12 || Math.abs(found.medianIoi / period - 2 / 3) < 0.1;
      let bestOffset = 0;
      let bestScore = null;
      const per = Math.max(1, info.beats);
      for (let offset = 0; offset < per; offset++) {
        const scored = scoreGrid(notes, beats, slotsPerBeat, slotsPerBar, offset, meter, ternary, period, info, found.medianIoi);
        if (!bestScore || scored < bestScore.score) bestScore = { score: scored, offset: offset };
        bestOffset = bestScore.offset;
      }
      if (!best || bestScore.score < best.score) {
        best = {
          score: bestScore.score,
          meter: meter,
          beats: beats,
          slotsPerBeat: slotsPerBeat,
          slotsPerBar: slotsPerBar,
          offsetBeats: bestOffset,
          period: period,
          info: info
        };
      }
    });
  });
  return best;
}

function scoreGrid(notes, beats, slotsPerBeat, slotsPerBar, offset, meter, ternary, period, info, medianIoi) {
  if (!beats || beats.length < 2) return 99;
  function slotOf(time) {
    return slotOfTime(time, beats, slotsPerBeat) - offset * slotsPerBeat;
  }
  let err = 0;
  notes.forEach(function (note) {
    const slot = slotOf(note.start);
    const back = timeOfSlot(slot + offset * slotsPerBeat, beats, slotsPerBeat);
    err += Math.abs(note.start - back);
  });
  const slotSec = period / slotsPerBeat;
  const normErr = err / (notes.length * Math.max(0.02, slotSec));
  let restSlots = 0;
  let occupied = 0;
  let cursor = null;
  notes.forEach(function (note) {
    const start = slotOf(note.start);
    let stop = slotOf(Math.max(note.end, note.start + slotSec));
    if (stop <= start) stop = start + 1;
    if (cursor !== null && start > cursor) restSlots += start - cursor;
    occupied += stop - start;
    cursor = cursor === null ? stop : Math.max(cursor, stop);
  });
  const restRatio = restSlots / Math.max(1, occupied + restSlots);
  const spanBeats = Math.max(1, beats.length);
  const rem = spanBeats % info.beats;
  const fit = Math.min(rem, info.beats - rem) / info.beats;
  let down = 0;
  let downN = 0;
  let other = 0;
  let otherN = 0;
  notes.forEach(function (note) {
    const dur = Math.max(0.05, note.end - note.start);
    if (((slotOf(note.start) % slotsPerBar) + slotsPerBar) % slotsPerBar === 0) {
      down += dur;
      downN += 1;
    } else {
      other += dur;
      otherN += 1;
    }
  });
  const accent = downN && otherN ? (down / downN) / (other / otherN) : 1;
  const firstSlot = ((slotOf(notes[0].start) % slotsPerBar) + slotsPerBar) % slotsPerBar;
  const barDist = Math.min(firstSlot, slotsPerBar - firstSlot);
  let prefer = 0;
  if (meter === "4/4") prefer = 0.05;
  if (meter === "6/8" && ternary) prefer = 0.07;
  if (meter === "3/4" && !ternary) prefer = 0.04;
  if (meter === "2/4") prefer = 0.01;
  const ratio = period / Math.max(0.05, medianIoi || period);
  const ioiPen = Math.abs(Math.log(ratio) / Math.LN2);
  return normErr * 1.3 + restRatio * 0.85 + fit * 0.4 + ioiPen * 0.35 + barDist * 0.03 - Math.max(0, accent - 1) * 0.2 - prefer;
}

function scaleHas(key, midi) {
  const tonic = tonicOf(key);
  return stepsOf(key).indexOf((pitchClass(midi) - tonic + 12) % 12) >= 0;
}

function tonicOf(key) {
  const name = key.root || "C";
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[name[0]] || 0;
  const flat = name.indexOf("♭") >= 0 || name[1] === "b";
  return (base + (flat ? -1 : 0) + 12) % 12;
}

function pearson(hist, profile, tonic) {
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;
  for (let i = 0; i < 12; i++) {
    const x = hist[(tonic + i) % 12];
    const y = profile[i];
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumYY += y * y;
    sumXY += x * y;
  }
  const num = 12 * sumXY - sumX * sumY;
  const den = Math.sqrt((12 * sumXX - sumX * sumX) * (12 * sumYY - sumY * sumY));
  if (!den) return 0;
  return num / den;
}

function detectKey(notes, slots, slotsPerBar, whistle, forcedId) {
  if (forcedId) return { key: keyOf(forcedId), confident: true, margin: 1 };
  const hist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  notes.forEach(function (note, index) {
    const dur = Math.max(0.05, note.end - note.start);
    const down = slots && (((slots[index] % slotsPerBar) + slotsPerBar) % slotsPerBar === 0);
    hist[pitchClass(note.pitch)] += dur * (down ? 1.7 : 1);
  });
  let mode = 0;
  hist.forEach(function (weight, pc) {
    if (weight > hist[mode]) mode = pc;
  });
  const durations = notes.map(function (note) { return note.end - note.start; });
  const typical = median(durations);
  const last = notes[notes.length - 1];
  const lastPc = pitchClass(last.pitch);
  const ranked = TRANSCRIBE_KEYS.map(function (key) {
    const tonic = tonicOf(key);
    const profile = profileOf(key);
    let score = pearson(hist, profile, tonic);
    if (lastPc === tonic && last.end - last.start >= typical - 0.01) score += 0.08;
    if (mode === tonic) score += 0.04;
    let outside = 0;
    let total = 0;
    notes.forEach(function (note) {
      const dur = Math.max(0.05, note.end - note.start);
      total += dur;
      if (!scaleHas(key, note.pitch)) outside += dur;
    });
    if (total) score -= (outside / total) * 0.9;
    return { key: key, score: score };
  }).sort(function (a, b) { return b.score - a.score; });
  const margin = ranked.length > 1 ? ranked[0].score - ranked[1].score : 1;
  if (margin < 0.05 && whistle) {
    ranked.forEach(function (item) {
      if (whistle.prior.indexOf(item.key.id) >= 0) item.score += 0.03;
    });
    ranked.sort(function (a, b) { return b.score - a.score; });
  }
  const nextMargin = ranked.length > 1 ? ranked[0].score - ranked[1].score : 1;
  return { key: ranked[0].key, confident: nextMargin >= 0.035, margin: nextMargin };
}

function snapKey(key) {
  if (key && key.steps) return key;
  return analysisKey(key && key.id ? key.id : "D");
}

function stepPitch(pitch, key, dir) {
  let midi = Math.round(pitch) + dir;
  for (let i = 0; i < 6; i++) {
    if (scaleHas(key, midi)) return midi;
    midi += dir;
  }
  return Math.round(pitch) + dir;
}

function writtenNear(midi, center) {
  if (midi == null) return null;
  let value = Math.round(midi);
  if (center == null) return value;
  const home = Math.round(center);
  while (value - home > 8) value -= 12;
  while (home - value > 8) value += 12;
  return value;
}

function abcPitch(midi, key) {
  const pc = pitchClass(midi);
  const spelled = (key.flats ? FLAT_SPELL : SHARP_SPELL)[pc];
  const letter = spelled[0];
  const acc = spelled[1];
  const keyAcc = key.sig[letter] || 0;
  let prefix = "";
  if (acc !== keyAcc) prefix = acc === 0 ? "=" : acc > 0 ? "^" : "_";
  const natural = midi - acc;
  const oct = Math.floor(natural / 12) - 1;
  let name = letter;
  if (oct >= 5) name = letter.toLowerCase() + "'".repeat(oct - 5);
  else if (oct < 4) name = letter + ",".repeat(4 - oct);
  return prefix + name;
}

function abcToken(token, key) {
  const dur = token.slots === 1 ? "" : String(token.slots);
  const tie = token.tie ? "-" : "";
  if (token.midi === null) return "z" + dur + tie;
  const prefix = token.head ? prefixForFlags(token, function (midi) {
    return abcPitch(writtenNear(midi, token.midi), key);
  }) : "";
  return prefix + abcPitch(token.midi, key) + dur + tie;
}

function rawSlot(time, grid) {
  return slotOfTime(time, grid.beats, grid.slotsPerBeat) - grid.offsetBeats * grid.slotsPerBeat;
}

function placedSlot(time, grid, phase) {
  return rawSlot(time, grid) + phase * 2;
}

function placedTime(slot, grid, phase) {
  return timeOfSlot(slot - phase * 2 + grid.offsetBeats * grid.slotsPerBeat, grid.beats, grid.slotsPerBeat);
}

function packItems(items) {
  items.sort(function (a, b) { return a.a - b.a; });
  const events = [];
  let cursor = Math.min(0, items[0].a);
  items.forEach(function (item) {
    const start = Math.max(item.a, cursor);
    const stop = Math.max(item.b, start + 1);
    if (start > cursor) events.push({ midi: null, slots: start - cursor, note: -1 });
    events.push({
      midi: item.midi,
      slots: stop - start,
      note: item.note,
      roll: !!item.roll,
      graces: item.graces || [],
      slideFrom: item.slideFrom == null ? null : item.slideFrom
    });
    cursor = stop;
  });
  return { events: events, start: Math.min(0, items[0].a) };
}

function buildEvents(notes, grid, phase) {
  const items = notes.map(function (note, index) {
    const start = placedSlot(note.start, grid, phase);
    let stop = placedSlot(note.end, grid, phase);
    if (stop <= start) stop = start + 1;
    return {
      midi: note.midi,
      a: start,
      b: stop,
      note: index,
      roll: !!note.roll,
      graces: note.graces || [],
      slideFrom: note.slideFrom == null ? null : note.slideFrom
    };
  });
  return packItems(items);
}

function eventsFromGrid(notes, grid) {
  const items = grid.events.map(function (ev) {
    const src = notes[ev.note] || {};
    return {
      midi: src.midi != null ? src.midi : ev.midi,
      a: ev.a,
      b: ev.b,
      note: ev.note,
      roll: !!src.roll,
      graces: src.graces || [],
      slideFrom: src.slideFrom == null ? null : src.slideFrom
    };
  });
  return packItems(items);
}

function layout(events, slotsPerBar, startSlot) {
  const bars = [];
  const tokens = [];
  let index = 0;
  let left = events.length ? events[0].slots : 0;
  let cursor = startSlot;

  function pull(limit) {
    const bar = [];
    let filled = 0;
    while (filled < limit && index < events.length) {
      const take = Math.min(limit - filled, left);
      const event = events[index];
      const head = left === event.slots;
      const token = {
        midi: event.midi,
        slots: take,
        tie: left > take,
        note: event.note,
        start: null,
        end: null,
        slot: cursor + filled,
        head: head,
        roll: head && !!event.roll,
        graces: head ? (event.graces || []) : [],
        slideFrom: head && event.slideFrom != null ? event.slideFrom : null
      };
      bar.push(token);
      tokens.push(token);
      left -= take;
      filled += take;
      if (left === 0) {
        index += 1;
        if (index < events.length) left = events[index].slots;
      }
    }
    if (filled < limit) {
      const token = { midi: null, slots: limit - filled, tie: false, note: -1, start: null, end: null, slot: cursor + filled };
      bar.push(token);
      tokens.push(token);
      filled = limit;
    }
    cursor += limit;
    return bar;
  }

  if (cursor < 0) {
    while (cursor < 0 && index < events.length) {
      const room = Math.min(slotsPerBar, -cursor);
      const before = index;
      const bar = pull(room);
      if (index === before && left === events[before].slots) break;
      bars.push(bar);
    }
  }
  let guard = 0;
  while (index < events.length && guard < 512) {
    bars.push(pull(slotsPerBar));
    guard += 1;
  }
  return { bars: bars, tokens: tokens };
}

function linesFrom(bars, key) {
  const strings = bars.map(function (bar, index) {
    const body = bar.map(function (token) { return abcToken(token, key); }).join(" ");
    return body + (index === bars.length - 1 ? " |]" : " |");
  });
  const lines = [];
  for (let i = 0; i < strings.length; i += 4) {
    lines.push({ label: "", abc: strings.slice(i, i + 4).join(" ") });
  }
  return lines;
}

function packageTune(sourceNotes, grid, keyInfo, whistle, phase, octave, id, confident) {
  const key = keyInfo.key || keyInfo;
  const sure = confident !== undefined ? confident : !!keyInfo.confident;
  const notes = sourceNotes.map(function (note) {
    const pitch = note.pitch + octave * 12;
    const midi = note.locked
      ? Math.round(pitch)
      : (octave === 0 && Number.isFinite(note.midi) ? Math.round(note.midi) : snapPitch(pitch, snapKey(key), sure));
    const cents = Math.abs(midi - pitch) * 100;
    return {
      pitch: note.pitch,
      start: note.start,
      end: note.end,
      midi: midi,
      alt: note.alt == null ? null : note.alt,
      unsure: note.locked ? false : (!!note.unsure || (sure && cents > 30)),
      suspect: note.locked ? false : !!note.suspect,
      locked: !!note.locked,
      prob: note.prob || 0,
      roll: !!note.roll,
      graces: (note.graces || []).map(function (grace) {
        return { midi: grace.midi, type: grace.type || "cut" };
      }),
      slideFrom: note.slideFrom == null ? null : note.slideFrom
    };
  });
  const useGrid = !!(grid.events && grid.events.length);
  const built = useGrid ? eventsFromGrid(notes, grid) : buildEvents(notes, grid, phase);
  const laid = layout(built.events, grid.slotsPerBar, built.start);
  laid.tokens.forEach(function (token) {
    if (useGrid) {
      const slot = token.slot - (grid.anacrusisSlots || 0);
      token.start = gridTimeOfSlot(slot, grid.beats, grid.slotsPerBeat, grid.swing || 0);
      token.end = gridTimeOfSlot(slot + token.slots, grid.beats, grid.slotsPerBeat, grid.swing || 0);
    } else {
      token.start = placedTime(token.slot, grid, phase);
      token.end = placedTime(token.slot + token.slots, grid, phase);
    }
  });
  if (!laid.bars.length) throw fail("silent");
  const info = grid.info;
  // grid.period is the beat (dotted quarter in compound meters).
  const beatBpm = Math.max(40, Math.min(200, Math.round(60 / Math.max(0.15, grid.period))));
  const beatFactor = info.beatLen / 0.25;
  const quarter = Math.max(40, Math.min(220, Math.round(beatBpm * beatFactor)));
  const label = modeName(key, false);
  const labelEn = modeName(key, true);
  const slots = useGrid
    ? notes.map(function (note, index) {
      const ev = grid.events.find(function (item) { return item.note === index; });
      return ev ? ev.a : placedSlot(note.start, grid, phase);
    })
    : notes.map(function (note) { return placedSlot(note.start, grid, phase); });
  return {
    id: id || ("draft-" + Date.now()),
    title: "From a recording",
    titleZh: "录音记谱",
    meter: info.meter,
    unit: grid.triplet ? "1/24" : "1/16",
    key: key.id,
    tempoQ: (info.compound ? "3/8=" : "1/4=") + beatBpm,
    meterLabel: info.meter,
    quarterBpm: quarter,
    beatFactor: beatFactor,
    bell: whistle.bell,
    publicDomain: true,
    zh: {
      credit: "由这段录音记成的草稿。",
      keyLabel: label,
      level: "草稿",
      why: "音高、拍号和调都从这段录音里认。切音、打音和滚音会尽量标出来。",
      tip: "这是草稿。可以改调、拍号和小节线，也可以点一个音来改。连线和反复还没有写上。"
    },
    en: {
      credit: "A draft taken from this recording.",
      keyLabel: labelEn,
      level: "Draft",
      why: "Pitch, meter, and key are taken from this recording. Cuts, taps, and rolls are marked when they are clear.",
      tip: "This is a draft. Change the key, meter, or barlines, or tap a note to edit it. Slurs and repeats are not written yet."
    },
    lines: linesFrom(laid.bars, key),
    draft: {
      notes: notes.map(function (note) {
        return {
          pitch: note.pitch,
          start: note.start,
          end: note.end,
          alt: note.alt,
          unsure: note.unsure,
          suspect: !!note.suspect,
          locked: !!note.locked,
          prob: note.prob,
          roll: !!note.roll,
          graces: note.graces || [],
          slideFrom: note.slideFrom == null ? null : note.slideFrom
        };
      }),
      whistleId: whistle.id,
      whistleBell: whistle.bell,
      phase: phase,
      octave: octave,
      confident: sure,
      grid: grid,
      slots: slots,
      tokens: laid.tokens.map(function (token) {
        return {
          note: token.note,
          start: token.start,
          end: token.end,
          midi: token.midi,
          slots: token.slots,
          unsure: token.note >= 0 && !!(notes[token.note] && notes[token.note].unsure),
          suspect: token.note >= 0 && !!(notes[token.note] && notes[token.note].suspect)
        };
      })
    }
  };
}

function cloneNote(note) {
  return {
    pitch: note.pitch,
    start: note.start,
    end: note.end,
    alt: note.alt == null ? null : note.alt,
    unsure: !!note.unsure,
    suspect: !!note.suspect,
    locked: !!note.locked,
    prob: note.prob || 0,
    roll: !!note.roll,
    graces: (note.graces || []).map(function (grace) {
      return { midi: grace.midi, type: grace.type || "cut" };
    }),
    slideFrom: note.slideFrom == null ? null : note.slideFrom
  };
}

const DRAFT_META = [
  "review", "variants", "backend", "strategy", "quality", "overlap", "beatScale",
  "ornaments", "leadMode", "swing", "variantLabel", "variantLabelEn",
  "quantError", "agreement", "fingerCost"
];

function carryDraftMeta(prev, next) {
  if (!prev || !next || !next.draft) return next;
  DRAFT_META.forEach(function (key) {
    if (prev[key] !== undefined) next.draft[key] = prev[key];
  });
  return next;
}

export function reviseDraft(tune, change) {
  const draft = tune.draft;
  if (!draft) throw fail("silent");
  const edit = change || {};
  let notes = draft.notes.map(cloneNote);
  let phase = draft.phase || 0;
  let octave = draft.octave || 0;
  let confident = !!draft.confident;
  let keyId = tune.key;
  let grid = draft.grid;
  if (edit.notes) notes = edit.notes.map(cloneNote);
  if (edit.key) {
    keyId = edit.key;
    confident = true;
  }
  if (typeof edit.phaseDelta === "number") phase = Math.max(-8, Math.min(8, phase + edit.phaseDelta));
  if (typeof edit.octaveDelta === "number") octave += edit.octaveDelta;
  if (edit.dropSuspects) notes = notes.filter(function (note) { return !note.suspect; });
  if (edit.note) {
    const index = edit.note.index;
    const note = notes[index];
    if (!note) return tune;
    const key = keyOf(keyId);
    const heard = note.pitch + octave * 12;
    if (edit.note.op === "step") note.pitch = stepPitch(heard, key, edit.note.dir) - octave * 12;
    if (edit.note.op === "octave") note.pitch = Math.round(heard) + edit.note.dir * 12 - octave * 12;
    if (edit.note.op === "alt" && note.alt != null) {
      const swap = note.pitch;
      note.pitch = note.alt;
      note.alt = swap;
    }
    if (edit.note.op === "delete") notes.splice(index, 1);
    if (edit.note.op === "merge" && notes[index + 1]) {
      note.end = notes[index + 1].end;
      notes.splice(index + 1, 1);
    }
    if (note) {
      note.unsure = false;
      note.suspect = false;
      note.locked = true;
    }
    confident = true;
  }
  if (edit.tempoScale && grid && grid.period) {
    const period = Math.max(0.22, Math.min(2, grid.period * edit.tempoScale));
    const beats = trackBeats(legato(notes), period);
    if (beats && beats.length >= 2) {
      grid = {
        beats: beats,
        slotsPerBeat: grid.slotsPerBeat,
        slotsPerBar: grid.slotsPerBar,
        offsetBeats: grid.offsetBeats,
        period: period,
        info: grid.info
      };
    }
  }
  if (!notes.length) throw fail("silent");
  const structural = !!(
    edit.note || edit.meter || edit.tempoScale ||
    typeof edit.phaseDelta === "number" || edit.dropSuspects || edit.notes
  );
  if (edit.meter && grid && grid.beats && grid.beats.length >= 2) {
    const fresh = quantizeNotes(notes.map(function (note) {
      return {
        start: note.start,
        end: note.end,
        midi: note.pitch,
        roll: note.roll,
        graces: note.graces,
        slideFrom: note.slideFrom
      };
    }), grid.beats, { meter: edit.meter });
    if (!fresh) throw fail("silent");
    grid = fresh;
    phase = 0;
  } else if (structural) {
    grid = Object.assign({}, grid);
    delete grid.events;
  }
  const next = packageTune(
    notes,
    grid,
    { key: keyOf(keyId), confident: confident },
    whistleOf(draft.whistleId),
    phase,
    octave,
    tune.id,
    confident
  );
  if (edit.meter) next.draft.grid = grid;
  return carryDraftMeta(draft, next);
}

function gridOf(result) {
  return {
    beats: result.grid.beats,
    slotsPerBeat: result.grid.slotsPerBeat,
    slotsPerBar: result.grid.slotsPerBar,
    offsetBeats: result.grid.offsetBeats || 0,
    period: result.grid.period,
    info: result.grid.info,
    phase: result.grid.phase || 0,
    anacrusisSlots: result.grid.anacrusisSlots || 0,
    swing: result.grid.swing || 0,
    triplet: !!result.grid.triplet,
    events: result.grid.events || null
  };
}

function tuneFromResult(result, index) {
  const phase = result.grid.phase != null
    ? result.grid.phase
    : (result.anacrusisSlots ? result.anacrusisSlots / 2 : 0);
  const tune = packageTune(
    result.notes,
    gridOf(result),
    result.keyInfo,
    result.whistle,
    phase,
    0,
    null,
    result.keyInfo.confident
  );
  tune.id = tune.id + "-" + result.strategy + "-" + String(result.meter).replace("/", "") + "-" + index;
  tune.draft.backend = result.backend;
  tune.draft.strategy = result.strategy;
  tune.draft.quality = result.quality;
  tune.draft.overlap = result.overlap;
  tune.draft.beatScale = result.beatScale || 1;
  tune.draft.anacrusisSlots = result.anacrusisSlots || result.grid.anacrusisSlots || 0;
  tune.draft.ornaments = result.ornaments || [];
  const scaleMark = result.beatScale === 2 ? " ×2" : result.beatScale === 0.5 ? " ×½" : "";
  const swingMark = result.swing && result.swing > 0.15 ? " 摇摆" : "";
  const swingMarkEn = result.swing && result.swing > 0.15 ? " swing" : "";
  tune.draft.leadMode = result.leadMode || null;
  tune.draft.swing = result.swing || 0;
  tune.draft.variantLabel = strategyLabel(result.strategy, "zh") + " · " + result.meter + scaleMark + swingMark;
  tune.draft.variantLabelEn = strategyLabel(result.strategy, "en") + " · " + result.meter + scaleMark + swingMarkEn;
  return tune;
}

function withoutVariants(tune) {
  const copy = Object.assign({}, tune);
  copy.draft = Object.assign({}, tune.draft);
  delete copy.draft.variants;
  return copy;
}

async function analyze(samples, sampleRate, options) {
  const opts = options || {};
  const ranked = await analyzeCandidates(samples, sampleRate, opts);
  const tunes = ranked.map(function (result, index) {
    const tune = tuneFromResult(result, index);
    tune.draft.review = evaluateRanked(ranked, index);
    tune.draft.quantError = result.quantError;
    tune.draft.agreement = result.agreement;
    tune.draft.fingerCost = result.fingerCost;
    return tune;
  });
  const copies = tunes.map(withoutVariants);
  const winner = withoutVariants(tunes[0]);
  winner.draft.variants = copies;
  return winner;
}

export async function transcribeSamples(samples, sampleRate, options) {
  return analyze(samples, sampleRate, options);
}

export function transcribeAudioBuffer(audioBuffer, options) {
  return analyze(mixDown(audioBuffer), audioBuffer.sampleRate, options);
}

export async function retranscribeSpan(samples, sampleRate, tune, start, end, options) {
  const opts = options || {};
  const draft = tune.draft;
  if (!draft) throw fail("silent");
  const from = Math.max(0, Math.floor(start * sampleRate));
  const to = Math.min(samples.length, Math.ceil(end * sampleRate));
  if (to - from < sampleRate * 0.2) throw fail("silent");
  const slice = samples.subarray(from, to);
  const piece = await analyze(slice, sampleRate, {
    meter: tune.meter,
    key: tune.key,
    whistleId: draft.whistleId,
    strategy: draft.strategy || "solo",
    limit: 1,
    region: true,
    shouldAbort: opts.shouldAbort,
    onProgress: opts.onProgress
  });
  const offset = from / sampleRate;
  const fresh = piece.draft.notes.map(function (note) {
    return {
      pitch: note.pitch,
      start: note.start + offset,
      end: note.end + offset,
      alt: note.alt == null ? null : note.alt,
      unsure: !!note.unsure,
      suspect: !!note.suspect,
      locked: false,
      prob: note.prob || 0,
      roll: !!note.roll,
      graces: note.graces || [],
      slideFrom: note.slideFrom == null ? null : note.slideFrom
    };
  });
  const kept = draft.notes.filter(function (note) {
    return note.end <= start + 0.02 || note.start >= end - 0.02;
  }).map(cloneNote);
  const notes = kept.concat(fresh).sort(function (a, b) { return a.start - b.start; });
  const next = reviseDraft(tune, { notes: notes, key: tune.key, meter: tune.meter });
  next.draft.grid = draft.grid;
  next.draft.confident = draft.confident;
  return next;
}
