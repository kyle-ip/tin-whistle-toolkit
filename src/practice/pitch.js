/* Pitch helpers for practice drills.
   Written MIDI matches the rest of the site: D whistle bell is 62.
   Degree modes follow the practice tunes: all closed is 1, 5, or 2. */

import { whistleUsesFlats } from "../fingering.js";

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const SHARP_KEYS = { 0: "C", 1: "C#", 2: "D", 4: "E", 6: "F#", 7: "G", 9: "A", 11: "B" };
const FLAT_KEYS = { 0: "C", 1: "Db", 3: "Eb", 5: "F", 6: "Gb", 7: "G", 8: "Ab", 10: "Bb" };
const MAJOR_SHARPS = {
  C: [],
  G: ["F"],
  D: ["F", "C"],
  A: ["F", "C", "G"],
  E: ["F", "C", "G", "D"],
  B: ["F", "C", "G", "D", "A"],
  "F#": ["F", "C", "G", "D", "A", "E"],
  "C#": ["F", "C", "G", "D", "A", "E", "B"]
};
const MAJOR_FLATS = {
  F: ["B"],
  Bb: ["B", "E"],
  Eb: ["B", "E", "A"],
  Ab: ["B", "E", "A", "D"],
  Db: ["B", "E", "A", "D", "G"],
  Gb: ["B", "E", "A", "D", "G", "C"],
  Cb: ["B", "E", "A", "D", "G", "C", "F"]
};

function tonicMidi(bell, degreeMode) {
  if (degreeMode === 5) return bell + 5;
  if (degreeMode === 2) return bell + 10;
  return bell;
}

function playable(midi, bell) {
  const interval = midi - bell;
  return interval >= 0 && interval <= 24;
}

function keyNameFor(tonic, bell) {
  const pc = ((tonic % 12) + 12) % 12;
  const flats = whistleUsesFlats(bell) || pc === 5 || pc === 10 || pc === 3 || pc === 8 || pc === 1;
  if (flats && FLAT_KEYS[pc]) return FLAT_KEYS[pc];
  return SHARP_KEYS[pc] || "C";
}

function keyMap(keyName) {
  const map = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  const sharps = MAJOR_SHARPS[keyName];
  const flats = MAJOR_FLATS[keyName];
  if (sharps) sharps.forEach(function (letter) { map[letter] = 1; });
  if (flats) flats.forEach(function (letter) { map[letter] = -1; });
  return { name: keyName, map: map, flats: !!flats };
}

function spellMidi(midi, flats) {
  const pc = ((midi % 12) + 12) % 12;
  if (flats) {
    const flat = [
      ["C", 0], ["D", -1], ["D", 0], ["E", -1], ["E", 0], ["F", 0],
      ["G", -1], ["G", 0], ["A", -1], ["A", 0], ["B", -1], ["B", 0]
    ][pc];
    return { letter: flat[0], acc: flat[1] };
  }
  const sharp = [
    ["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0],
    ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]
  ][pc];
  return { letter: sharp[0], acc: sharp[1] };
}

function abcPitch(midi, key) {
  const spelled = spellMidi(midi, key.flats);
  const inKey = key.map[spelled.letter] || 0;
  let prefix = "";
  if (spelled.acc !== inKey) {
    if (spelled.acc === 1) prefix = "^";
    else if (spelled.acc === -1) prefix = "_";
    else prefix = "=";
  }
  const octave = Math.floor(midi / 12) - 1;
  let body = spelled.letter;
  if (octave >= 5) {
    body = spelled.letter.toLowerCase();
    for (let i = 5; i < octave; i++) body += "'";
  } else {
    for (let i = octave; i < 4; i++) body += ",";
  }
  return prefix + body;
}

function abcDuration(units) {
  if (units === 1) return "";
  return String(units);
}

function scaleMidis(bell, degreeMode) {
  const tonic = tonicMidi(bell, degreeMode);
  const notes = [];
  for (let midi = bell; midi <= bell + 24; midi++) {
    const pc = ((midi - tonic) % 12 + 12) % 12;
    if (MAJOR.indexOf(pc) >= 0) notes.push(midi);
  }
  return notes;
}

function degreeMidi(bell, degreeMode, degree, octave) {
  const tonic = tonicMidi(bell, degreeMode);
  const step = MAJOR[(degree - 1 + 70) % 7];
  const oct = octave || 0;
  let midi = tonic + step + oct * 12;
  while (midi < bell) midi += 12;
  while (midi > bell + 24) midi -= 12;
  return midi;
}

function lowestDegree(bell, degreeMode, degree) {
  const tonic = tonicMidi(bell, degreeMode);
  const step = MAJOR[(degree - 1 + 70) % 7];
  let midi = tonic + step;
  while (midi < bell) midi += 12;
  while (midi - 12 >= bell) midi -= 12;
  return midi;
}

function naturalScale(bell) {
  return [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24].map(function (n) {
    return bell + n;
  });
}

function chromaticAccidentals(bell, degreeMode) {
  const scale = scaleMidis(bell, degreeMode);
  const inScale = {};
  scale.forEach(function (midi) { inScale[midi] = true; });
  const found = [];
  for (let midi = bell; midi <= bell + 24; midi++) {
    if (inScale[midi]) continue;
    found.push(midi);
  }
  return found;
}

function dayStamp(date) {
  const d = date || new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  return y * 10000 + m * 100 + day;
}

function pick(list, seed) {
  if (!list.length) return null;
  return list[Math.abs(seed) % list.length];
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return function () {
    t += 0x6D2B79F5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export {
  MAJOR,
  tonicMidi,
  playable,
  keyNameFor,
  keyMap,
  abcPitch,
  abcDuration,
  scaleMidis,
  degreeMidi,
  lowestDegree,
  naturalScale,
  chromaticAccidentals,
  dayStamp,
  pick,
  mulberry32
};
