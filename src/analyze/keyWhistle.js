/* Joint whistle + key selection using fingering cost and modal pitch-class sets. */

import { fingeringFor } from "../fingering.js";

export const KEYS = [
  { id: "C", root: "C", mode: "major", minor: false, sig: {}, flats: false, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "G", root: "G", mode: "major", minor: false, sig: { F: 1 }, flats: false, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "D", root: "D", mode: "major", minor: false, sig: { F: 1, C: 1 }, flats: false, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "A", root: "A", mode: "major", minor: false, sig: { F: 1, C: 1, G: 1 }, flats: false, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "F", root: "F", mode: "major", minor: false, sig: { B: -1 }, flats: true, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "Bb", root: "B♭", mode: "major", minor: false, sig: { B: -1, E: -1 }, flats: true, steps: [0, 2, 4, 5, 7, 9, 11] },
  { id: "Em", root: "E", mode: "minor", minor: true, sig: { F: 1 }, flats: false, steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: "Am", root: "A", mode: "minor", minor: true, sig: {}, flats: false, steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: "Bm", root: "B", mode: "minor", minor: true, sig: { F: 1, C: 1 }, flats: false, steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: "Dm", root: "D", mode: "minor", minor: true, sig: { B: -1 }, flats: true, steps: [0, 2, 3, 5, 7, 8, 10] },
  { id: "Dmix", root: "D", mode: "mix", minor: false, sig: { F: 1 }, flats: false, steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: "Gmix", root: "G", mode: "mix", minor: false, sig: {}, flats: false, steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: "Amix", root: "A", mode: "mix", minor: false, sig: { F: 1, C: 1 }, flats: false, steps: [0, 2, 4, 5, 7, 9, 10] },
  { id: "Edor", root: "E", mode: "dor", minor: false, sig: { F: 1, C: 1 }, flats: false, steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: "Ador", root: "A", mode: "dor", minor: false, sig: { F: 1 }, flats: false, steps: [0, 2, 3, 5, 7, 9, 10] },
  { id: "Ddor", root: "D", mode: "dor", minor: false, sig: {}, flats: false, steps: [0, 2, 3, 5, 7, 9, 10] }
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

function pitchClass(midi) {
  return ((Math.round(midi) % 12) + 12) % 12;
}

function tonicOf(key) {
  const name = key.root || "C";
  const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[name[0]] || 0;
  const flat = name.indexOf("♭") >= 0 || name[1] === "b";
  return (base + (flat ? -1 : 0) + 12) % 12;
}

export function keyOf(id) {
  return KEYS.find((item) => item.id === id) || KEYS[2];
}

export function whistleOf(id) {
  return WHISTLES.find((item) => item.id === id) || WHISTLES[0];
}

export function scaleHas(key, midi) {
  const tonic = tonicOf(key);
  return key.steps.indexOf((pitchClass(midi) - tonic + 12) % 12) >= 0;
}

function foldWritten(midi, whistle) {
  if (midi == null) return null;
  let folded = midi;
  const low = whistle.sounding - 0.55;
  const high = whistle.sounding + 26.55;
  if (folded < low - 10.5 && folded + 12 >= low && folded + 12 <= high) folded += 12;
  else if (folded > high + 10.5 && folded - 12 >= low && folded - 12 <= high) folded -= 12;
  return whistle.register === "high" ? folded - 12 : folded;
}

function fingeringCost(writtenMidi, whistle) {
  const info = fingeringFor(Math.round(writtenMidi), whistle.bell, {});
  if (!info.playable) return 3.5;
  let cost = 0;
  if (info.half) cost += 1.2;
  if (info.cross) cost += 0.55;
  if (info.vented) cost += 0.15;
  return cost;
}

const MAJOR_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROFILE = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
const MIX_PROFILE = [6.35, 2.23, 3.48, 2.33, 4.38, 3.7, 2.2, 5.19, 2.39, 3.66, 4.5, 1.7];
const DOR_PROFILE = [6.35, 2.2, 3.5, 4.7, 2.4, 3.5, 2.2, 5.19, 2.2, 4.1, 3.4, 1.8];

function profileOf(key) {
  if (key.mode === "mix") return MIX_PROFILE;
  if (key.mode === "dor") return DOR_PROFILE;
  if (key.mode === "minor" || key.minor) return MINOR_PROFILE;
  return MAJOR_PROFILE;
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

function histOf(notes) {
  const hist = new Array(12).fill(0);
  notes.forEach((note) => {
    hist[pitchClass(note.midi)] += Math.max(0.05, note.end - note.start);
  });
  return hist;
}

/**
 * Choose whistle and key jointly.
 * notes use sounding MIDI.
 */
export function chooseWhistleAndKey(notes, opts = {}) {
  if (opts.whistleId && opts.key) {
    return { whistle: whistleOf(opts.whistleId), key: keyOf(opts.key), confident: true, margin: 1 };
  }
  const hist = histOf(notes);
  const last = notes[notes.length - 1];
  const lastPc = pitchClass(last.midi);
  const ranked = [];

  WHISTLES.forEach((whistle) => {
    if (opts.whistleId && whistle.id !== opts.whistleId) return;
    const low = whistle.sounding - 0.7;
    const high = whistle.sounding + 26.7;
    let inside = 0;
    let finger = 0;
    let total = 0;
    let outsideDur = 0;
    notes.forEach((note) => {
      const dur = Math.max(0.05, note.end - note.start);
      total += dur;
      if (note.midi >= low && note.midi <= high) inside += dur;
      finger += fingeringCost(foldWritten(note.midi, whistle), whistle) * dur;
    });
    const coverage = total ? inside / total : 0;
    const fingerMean = total ? finger / total : 3;

    KEYS.forEach((key) => {
      if (opts.key && key.id !== opts.key) return;
      const tonic = tonicOf(key);
      let inScale = 0;
      let weight = 0;
      hist.forEach((w, pc) => {
        weight += w;
        if (key.steps.indexOf((pc - tonic + 12) % 12) >= 0) inScale += w;
      });
      outsideDur = weight ? 1 - inScale / weight : 1;
      let score = coverage * 1.05 + pearson(hist, profileOf(key), tonic) * 1.2 - fingerMean * 0.35 - outsideDur * 0.55;
      if (lastPc === tonic) score += 0.08;
      if (whistle.prior.indexOf(key.id) >= 0) score += 0.04;
      if (key.mode === "mix" || key.mode === "dor") score += 0.02;
      ranked.push({
        whistle,
        key,
        score,
        coverage,
        inScale: weight ? inScale / weight : 0
      });
    });
  });

  ranked.sort((a, b) => b.score - a.score);
  const best = ranked[0] || null;
  const margin = best && ranked[1] ? best.score - ranked[1].score : (best ? 1 : 0);
  return {
    whistle: best ? best.whistle : WHISTLES[0],
    key: best ? best.key : KEYS[2],
    confident: margin >= 0.06,
    margin
  };
}

export function snapPitch(pitch, key, confident) {
  const semi = Math.round(pitch);
  const centsSemi = Math.abs(pitch - semi) * 100;
  if (!confident) return semi;
  let best = null;
  for (let midi = semi - 2; midi <= semi + 2; midi++) {
    if (!scaleHas(key, midi)) continue;
    const cents = Math.abs(pitch - midi) * 100;
    if (!best || cents < best.cents) best = { midi, cents };
  }
  const scaleCents = best ? best.cents : 999;
  if (centsSemi <= 25 && scaleCents > centsSemi + 5) return semi;
  if (best && scaleCents <= 45 && scaleCents + 8 < centsSemi) return best.midi;
  return semi;
}

export function writeNotes(notes, whistle, key, confident) {
  return notes.map((note) => {
    const written = foldWritten(note.midi, whistle);
    const midi = snapPitch(written, key, confident);
    return {
      pitch: written,
      start: note.start,
      end: note.end,
      midi,
      unsure: Math.abs(midi - written) * 100 > 30,
      suspect: false,
      locked: false,
      prob: note.confidence == null ? 1 : note.confidence,
      roll: !!note.roll,
      graces: note.graces || [],
      slideFrom: note.slideFrom
    };
  });
}

export { foldWritten, tonicOf, pitchClass };
