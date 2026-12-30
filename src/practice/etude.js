/* Date-seeded eight-bar transfer etude.
   Same day, whistle, and degree mode always give the same line. */

import {
  abcDuration,
  abcPitch,
  chromaticAccidentals,
  keyMap,
  keyNameFor,
  lowestDegree,
  mulberry32,
  playable,
  scaleMidis,
  tonicMidi
} from "./pitch.js";
import { fingeringFor } from "../fingering.js";

function pickScale(rng, scale) {
  return scale[Math.floor(rng() * scale.length)];
}

function clampToScale(midi, scale, bell) {
  if (scale.indexOf(midi) >= 0 && playable(midi, bell)) return midi;
  let best = scale[0];
  let dist = 99;
  scale.forEach(function (tone) {
    const d = Math.abs(tone - midi);
    if (d < dist) {
      dist = d;
      best = tone;
    }
  });
  return best;
}

function buildEtude(opts) {
  const bell = opts.bell || 62;
  const degreeMode = opts.degreeMode === 5 || opts.degreeMode === 2 ? opts.degreeMode : 1;
  const seed = (opts.seed || 0) + bell * 17 + degreeMode * 31;
  const rng = mulberry32(seed);
  const tonic = tonicMidi(bell, degreeMode);
  const keyName = keyNameFor(tonic, bell);
  const key = keyMap(keyName);
  const scale = scaleMidis(bell, degreeMode);
  const extras = chromaticAccidentals(bell, degreeMode).filter(function (midi) {
    const info = fingeringFor(midi, bell, { flats: key.flats, sameHoles: true });
    return info.playable && (info.half || info.cross);
  });
  const one = lowestDegree(bell, degreeMode, 1);
  const bars = [];

  for (let b = 0; b < 8; b++) {
    const notes = [];
    let left = 8;
    while (left > 0) {
      const units = left >= 2 && rng() > 0.35 ? 2 : 1;
      let midi = pickScale(rng, scale);
      if (b === 2 && left === 8) {
        const leap = scale[Math.min(scale.length - 1, 4)];
        midi = leap;
      }
      if (b === 4 && left === 8 && playable(one + 12, bell)) midi = one;
      if (b === 4 && left === 6 && playable(one + 12, bell)) midi = one + 12;
      if (b === 5 && extras.length && left === 8) midi = extras[Math.floor(rng() * extras.length)];
      midi = playable(midi, bell) ? midi : clampToScale(midi, scale, bell);
      let marks = "";
      if (b === 6 && left === 8) {
        const up = scale.find(function (tone) { return tone > midi; }) || midi + 2;
        marks = "{/" + abcPitch(up, key) + "}";
      }
      notes.push(marks + abcPitch(midi, key) + abcDuration(units));
      left -= units;
    }
    if (b === 7) {
      bars.push(abcPitch(one, key) + "8 |");
    } else {
      bars.push(notes.join(" ") + " |");
    }
  }

  const lines = [];
  for (let i = 0; i < bars.length; i += 4) {
    lines.push(bars.slice(i, i + 4).join(" "));
  }
  const abc = lines.join("\n") + "]";
  const drill = {
    id: "etude",
    specialty: "etude",
    titleZh: "今日迁移练习",
    titleEn: "Today's transfer study",
    hintZh: "这是一段新旋律。把前面练过的跳进、八度和装饰音用进去。",
    hintEn: "This is a new line. Use the leaps, octaves, and ornaments from the earlier drills.",
    fluteZh: "这是一段新旋律。先把吹口稳住，再把前面的技术用进去。",
    fluteEn: "This is a new line. Settle the embouchure, then use the earlier techniques.",
    meter: "4/4",
    unit: "1/8",
    key: keyName,
    bpm: 72,
    minutes: 3,
    abc: abc
  };
  drill.source = "X:1\nT:Transfer\nM:4/4\nL:1/8\nQ:1/4=72\nK:" + keyName + "\n" + abc;
  return drill;
}

export { buildEtude };
