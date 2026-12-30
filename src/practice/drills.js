/* ABC drill bodies for whistle fundamentals.
   Notes are written MIDI; ABC is spelled in the mode's own key. */

import { fingeringFor } from "../fingering.js";
import {
  abcDuration,
  abcPitch,
  chromaticAccidentals,
  keyMap,
  keyNameFor,
  lowestDegree,
  naturalScale,
  pick,
  playable,
  scaleMidis,
  tonicMidi
} from "./pitch.js";

function ctxOf(opts) {
  const bell = opts.bell || 62;
  const degreeMode = opts.degreeMode === 5 || opts.degreeMode === 2 ? opts.degreeMode : 1;
  const keyName = keyNameFor(tonicMidi(bell, degreeMode), bell);
  return {
    bell: bell,
    degreeMode: degreeMode,
    keyName: keyName,
    key: keyMap(keyName),
    scale: scaleMidis(bell, degreeMode),
    seed: opts.seed || 0
  };
}

function noteToken(ctx, midi, units, marks) {
  const prefix = marks || "";
  return prefix + abcPitch(midi, ctx.key) + abcDuration(units);
}

function bar(ctx, notes) {
  return notes.map(function (item) {
    if (item.rest) return "z" + abcDuration(item.units);
    return noteToken(ctx, item.midi, item.units, item.marks);
  }).join(" ");
}

function joinBars(bars) {
  const lines = [];
  for (let i = 0; i < bars.length; i += 4) {
    lines.push(bars.slice(i, i + 4).join(" | "));
  }
  return lines.join(" |\n") + " |]";
}

function evenBar(ctx, midis, units) {
  const notes = [];
  let left = units;
  let i = 0;
  while (left > 0) {
    const take = Math.min(units === 6 ? 1 : 2, left);
    notes.push({ midi: midis[i % midis.length], units: take === 2 && left >= 2 ? 2 : 1 });
    left -= notes[notes.length - 1].units;
    i += 1;
  }
  return bar(ctx, notes);
}

function longTones(ctx) {
  const scale = ctx.scale;
  const bars = [];
  scale.forEach(function (midi, index) {
    if (index % 2 === 0) {
      const next = scale[index + 1] || midi;
      bars.push(bar(ctx, [
        { midi: midi, units: 4 },
        { midi: next, units: 4 }
      ]));
    }
  });
  const low = ctx.scale[0];
  const high = ctx.scale[ctx.scale.length - 1];
  bars.push(bar(ctx, [{ midi: low, units: 8 }]));
  bars.push(bar(ctx, [{ midi: high, units: 8 }]));
  return joinBars(bars);
}

function holdHoles(ctx) {
  const notes = naturalScale(ctx.bell).filter(function (midi) {
    return playable(midi, ctx.bell) && midi <= ctx.bell + 12;
  });
  const bars = [];
  for (let i = 0; i < notes.length; i += 2) {
    bars.push(bar(ctx, [
      { midi: notes[i], units: 4 },
      { midi: notes[i + 1] || notes[i], units: 4 }
    ]));
  }
  return joinBars(bars);
}

function scaleRun(ctx, eighths) {
  const scale = ctx.scale.slice();
  const down = scale.slice().reverse();
  const line = scale.concat(down.slice(1));
  const bars = [];
  const step = eighths ? 1 : 2;
  for (let i = 0; i < line.length; i += 8 / step) {
    const chunk = [];
    for (let j = 0; j < 8 / step && i + j < line.length; j++) {
      chunk.push({ midi: line[i + j], units: step });
    }
    while (chunk.reduce(function (sum, n) { return sum + n.units; }, 0) < 8) {
      chunk.push({ midi: line[line.length - 1], units: 1 });
    }
    bars.push(bar(ctx, chunk));
  }
  return joinBars(bars);
}

function leaps(ctx, kind) {
  const scale = ctx.scale;
  const bars = [];
  if (kind === "thirds") {
    for (let i = 0; i + 2 < scale.length; i++) {
      bars.push(bar(ctx, [
        { midi: scale[i], units: 2 },
        { midi: scale[i + 2], units: 2 },
        { midi: scale[i + 1], units: 2 },
        { midi: scale[i + 3] || scale[i + 2], units: 2 }
      ]));
    }
  } else if (kind === "fourths") {
    for (let i = 0; i + 3 < Math.min(scale.length, 10); i++) {
      bars.push(bar(ctx, [
        { midi: scale[i], units: 2 },
        { midi: scale[i + 3], units: 2 },
        { midi: scale[i], units: 2 },
        { midi: scale[i + 3], units: 2 }
      ]));
    }
  } else if (kind === "fifths") {
    for (let i = 0; i + 4 < Math.min(scale.length, 10); i++) {
      bars.push(bar(ctx, [
        { midi: scale[i], units: 2 },
        { midi: scale[i + 4], units: 2 },
        { midi: scale[i + 2] || scale[i], units: 2 },
        { midi: scale[i + 4], units: 2 }
      ]));
    }
  } else {
    const one = lowestDegree(ctx.bell, ctx.degreeMode, 1);
    const three = lowestDegree(ctx.bell, ctx.degreeMode, 3);
    const five = lowestDegree(ctx.bell, ctx.degreeMode, 5);
    const eight = one + 12 <= ctx.bell + 24 ? one + 12 : one;
    const fiveHigh = five + 12 <= ctx.bell + 24 ? five + 12 : five;
    bars.push(bar(ctx, [
      { midi: one, units: 2 }, { midi: three, units: 2 },
      { midi: five, units: 2 }, { midi: eight, units: 2 }
    ]));
    bars.push(bar(ctx, [
      { midi: eight, units: 2 }, { midi: five, units: 2 },
      { midi: three, units: 2 }, { midi: one, units: 2 }
    ]));
    bars.push(bar(ctx, [
      { midi: five, units: 2 }, { midi: fiveHigh, units: 2 },
      { midi: five, units: 2 }, { midi: lowestDegree(ctx.bell, ctx.degreeMode, 2), units: 2 }
    ]));
    bars.push(bar(ctx, [
      { midi: one, units: 2 }, { midi: five, units: 2 },
      { midi: one, units: 4 }
    ]));
  }
  if (!bars.length) bars.push(evenBar(ctx, scale, 8));
  return joinBars(bars.slice(0, 8));
}

function octaves(ctx) {
  const bars = [];
  const lows = [];
  for (let midi = ctx.bell; midi <= ctx.bell + 12; midi++) {
    if (ctx.scale.indexOf(midi) >= 0 && playable(midi + 12, ctx.bell)) lows.push(midi);
  }
  lows.slice(0, 8).forEach(function (low) {
    bars.push(bar(ctx, [
      { midi: low, units: 2 },
      { midi: low + 12, units: 2 },
      { midi: low, units: 2 },
      { midi: low + 12, units: 2 }
    ]));
  });
  if (ctx.degreeMode === 2) {
    const low2 = ctx.bell;
    const high2 = ctx.bell + 12;
    const high1 = lowestDegree(ctx.bell, 2, 1);
    bars.unshift(bar(ctx, [
      { midi: low2, units: 2 },
      { midi: high2, units: 2 },
      { midi: high1, units: 2 },
      { midi: high2, units: 2 }
    ]));
  }
  return joinBars(bars);
}

function neighborOf(midi, scale) {
  let best = scale[0];
  let dist = 99;
  scale.forEach(function (tone) {
    const d = Math.abs(tone - midi);
    if (d < dist && d > 0) {
      dist = d;
      best = tone;
    }
  });
  return best;
}

function accidentals(ctx) {
  const extras = chromaticAccidentals(ctx.bell, ctx.degreeMode).filter(function (midi) {
    const info = fingeringFor(midi, ctx.bell, { flats: ctx.key.flats, sameHoles: true });
    return info.playable && (info.half || info.cross);
  });
  const chosen = extras.length ? extras : chromaticAccidentals(ctx.bell, ctx.degreeMode).slice(0, 4);
  const bars = [];
  chosen.slice(0, 6).forEach(function (midi) {
    const near = neighborOf(midi, ctx.scale);
    bars.push(bar(ctx, [
      { midi: near, units: 2 },
      { midi: midi, units: 2 },
      { midi: near, units: 2 },
      { midi: midi, units: 2 }
    ]));
    bars.push(bar(ctx, [
      { midi: midi, units: 4 },
      { midi: near, units: 4 }
    ]));
  });
  if (!bars.length) {
    bars.push(bar(ctx, [
      { midi: ctx.scale[0], units: 8 }
    ]));
  }
  return joinBars(bars);
}

function tonguing(ctx) {
  const notes = ctx.scale.slice(0, 8);
  const bars = notes.map(function (midi) {
    return bar(ctx, [
      { midi: midi, units: 1, marks: '"^@t"' },
      { midi: midi, units: 1, marks: '"^@t"' },
      { midi: midi, units: 1, marks: '"^@t"' },
      { midi: midi, units: 1, marks: '"^@t"' },
      { midi: midi, units: 2 },
      { midi: midi, units: 2 }
    ]);
  });
  const slur = ctx.scale.slice(0, 8);
  bars.push("(" + slur.map(function (midi) { return noteToken(ctx, midi, 1); }).join(" ") + ") |");
  return joinBars(bars);
}

function cutAbove(ctx, midi) {
  const up = ctx.scale.find(function (tone) { return tone > midi; }) || midi + 2;
  return "{/" + abcPitch(up, ctx.key) + "}";
}

function tapBelow(ctx, midi) {
  const down = ctx.scale.slice().reverse().find(function (tone) { return tone < midi; }) || midi - 2;
  return '"^@s"{' + abcPitch(down, ctx.key) + "}";
}

function ornaments(ctx, only) {
  const tones = ctx.scale.filter(function (midi) {
    return midi >= ctx.bell + 2 && midi <= ctx.bell + 16;
  }).slice(0, 6);
  const bars = [];
  const kinds = only ? [only] : ["cut", "tap", "short", "long", "slide", "crann"];
  kinds.forEach(function (kind) {
    tones.slice(0, 2).forEach(function (midi) {
      if (kind === "cut") {
        bars.push(bar(ctx, [
          { midi: midi, units: 2, marks: cutAbove(ctx, midi) },
          { midi: midi, units: 2 },
          { midi: midi, units: 2, marks: cutAbove(ctx, midi) },
          { midi: midi, units: 2 }
        ]));
      } else if (kind === "tap") {
        bars.push(bar(ctx, [
          { midi: midi, units: 2, marks: tapBelow(ctx, midi) },
          { midi: midi, units: 2 },
          { midi: midi, units: 2, marks: tapBelow(ctx, midi) },
          { midi: midi, units: 2 }
        ]));
      } else if (kind === "short") {
        bars.push(bar(ctx, [
          { midi: midi, units: 4, marks: "!roll!" },
          { midi: midi, units: 4 }
        ]));
      } else if (kind === "long") {
        bars.push(bar(ctx, [
          { midi: midi, units: 4, marks: "~" },
          { midi: midi, units: 4 }
        ]));
      } else if (kind === "slide") {
        const down = ctx.scale.slice().reverse().find(function (tone) { return tone < midi; }) || midi - 2;
        bars.push(bar(ctx, [
          { midi: midi, units: 4, marks: "!slide!{" + abcPitch(down, ctx.key) + "}" },
          { midi: midi, units: 4 }
        ]));
      } else if (kind === "crann") {
        const low = ctx.bell;
        bars.push(bar(ctx, [
          { midi: low, units: 4, marks: '"^@c"' },
          { midi: low, units: 4 }
        ]));
      }
    });
  });
  return joinBars(bars);
}

function rhythm(ctx, kind) {
  const scale = ctx.scale;
  const a = scale[0];
  const b = scale[1] || a;
  const c = scale[2] || b;
  const d = scale[4] || c;
  if (kind === "jig") {
    const bars = [];
    for (let i = 0; i < 8; i++) {
      bars.push(bar(ctx, [
        { midi: scale[i % scale.length], units: 1 },
        { midi: scale[(i + 1) % scale.length], units: 1 },
        { midi: scale[(i + 2) % scale.length], units: 1 },
        { midi: scale[(i + 1) % scale.length], units: 1 },
        { midi: scale[i % scale.length], units: 1 },
        { midi: scale[(i + 2) % scale.length], units: 1 }
      ]));
    }
    return { meter: "6/8", abc: joinBars(bars) };
  }
  if (kind === "hornpipe") {
    return {
      meter: "4/4",
      abc: joinBars([
        bar(ctx, [{ midi: a, units: 3 }, { midi: b, units: 1 }, { midi: c, units: 3 }, { midi: d, units: 1 }]),
        bar(ctx, [{ midi: d, units: 3 }, { midi: c, units: 1 }, { midi: b, units: 3 }, { midi: a, units: 1 }]),
        bar(ctx, [{ midi: a, units: 3 }, { midi: c, units: 1 }, { midi: b, units: 3 }, { midi: d, units: 1 }]),
        bar(ctx, [{ midi: d, units: 2 }, { midi: c, units: 2 }, { midi: b, units: 2 }, { midi: a, units: 2 }])
      ])
    };
  }
  if (kind === "slip") {
    const bars = [];
    for (let i = 0; i < 8; i++) {
      bars.push(bar(ctx, [
        { midi: scale[i % scale.length], units: 1 },
        { midi: scale[(i + 1) % scale.length], units: 1 },
        { midi: scale[(i + 2) % scale.length], units: 1 },
        { midi: scale[(i + 3) % scale.length], units: 1 },
        { midi: scale[(i + 2) % scale.length], units: 1 },
        { midi: scale[(i + 1) % scale.length], units: 1 },
        { midi: scale[i % scale.length], units: 1 },
        { midi: scale[(i + 2) % scale.length], units: 1 },
        { midi: scale[(i + 4) % scale.length], units: 1 }
      ]));
    }
    return { meter: "9/8", abc: joinBars(bars) };
  }
  if (kind === "air") {
    return {
      meter: "4/4",
      abc: joinBars([
        bar(ctx, [{ midi: a, units: 4 }, { midi: b, units: 2 }, { midi: c, units: 2 }]),
        bar(ctx, [{ midi: d, units: 6 }, { midi: c, units: 2 }]),
        bar(ctx, [{ midi: b, units: 4 }, { midi: a, units: 4 }]),
        bar(ctx, [{ midi: a, units: 8 }])
      ])
    };
  }
  const bars = [];
  for (let i = 0; i < 8; i++) {
    bars.push(bar(ctx, [
      { midi: scale[i % scale.length], units: 1 },
      { midi: scale[(i + 1) % scale.length], units: 1 },
      { midi: scale[(i + 2) % scale.length], units: 1 },
      { midi: scale[(i + 1) % scale.length], units: 1 },
      { midi: scale[(i + 2) % scale.length], units: 1 },
      { midi: scale[(i + 3) % scale.length], units: 1 },
      { midi: scale[(i + 2) % scale.length], units: 1 },
      { midi: scale[i % scale.length], units: 1 }
    ]));
  }
  return { meter: "4/4", abc: joinBars(bars) };
}

function fullAbc(drill) {
  return (
    "X:1\nT:" + drill.titleEn + "\nM:" + drill.meter +
    "\nL:1/8\nQ:1/4=" + drill.bpm + "\nK:" + drill.key + "\n" + drill.abc
  );
}

function makeDrill(ctx, spec) {
  const drill = {
    id: spec.id,
    specialty: spec.specialty,
    titleZh: spec.titleZh,
    titleEn: spec.titleEn,
    hintZh: spec.hintZh,
    hintEn: spec.hintEn,
    fluteZh: spec.fluteZh || spec.hintZh,
    fluteEn: spec.fluteEn || spec.hintEn,
    meter: spec.meter || "4/4",
    unit: "1/8",
    key: ctx.keyName,
    bpm: spec.bpm,
    minutes: spec.minutes,
    abc: spec.abc
  };
  drill.source = fullAbc(drill);
  return drill;
}

function buildDailyDrills(opts) {
  const ctx = ctxOf(opts);
  const leapKind = pick(["thirds", "fourths", "fifths", "arp"], ctx.seed);
  const rhythmKind = pick(["reel", "jig", "hornpipe"], ctx.seed + 3);
  const rhythmPack = rhythm(ctx, rhythmKind);
  return [
    makeDrill(ctx, {
      id: "tone",
      specialty: "tone",
      titleZh: "气息与长音",
      titleEn: "Long tones",
      hintZh: "每个音吹稳，句尾不要掉。低音轻，高音把气加快。",
      hintEn: "Hold each note steady. Keep the low notes light and speed the air for the high ones.",
      fluteZh: "先把吹口立住，再吹长音。低音要有气，不要挤。",
      fluteEn: "Settle the embouchure first, then hold the long notes. Give the low notes air without forcing.",
      bpm: 60,
      minutes: 4,
      abc: longTones(ctx)
    }),
    makeDrill(ctx, {
      id: "hold",
      specialty: "hold",
      titleZh: "持管与按孔",
      titleEn: "Covering the holes",
      hintZh: "逐孔开闭，手指盖严，不要漏气。",
      hintEn: "Open and close one hole at a time. Cover each hole fully so the note does not leak.",
      bpm: 56,
      minutes: 2,
      abc: holdHoles(ctx)
    }),
    makeDrill(ctx, {
      id: "scale",
      specialty: "scale",
      titleZh: "音阶",
      titleEn: "Scale",
      hintZh: "上下行手指同时起落，先慢后稍快。",
      hintEn: "Move the fingers together on the way up and down. Start slow, then a little faster.",
      bpm: 72,
      minutes: 3,
      abc: scaleRun(ctx, ctx.seed % 2 === 1)
    }),
    makeDrill(ctx, {
      id: "leaps",
      specialty: "leaps",
      titleZh: "跳进",
      titleEn: "Leaps",
      hintZh: "跳进时手指提前准备，不要一个一个摸过去。",
      hintEn: "Prepare the fingers for the leap. Do not walk to the next note one hole at a time.",
      bpm: 69,
      minutes: 3,
      abc: leaps(ctx, leapKind)
    }),
    makeDrill(ctx, {
      id: "octave",
      specialty: "octave",
      titleZh: "八度切换",
      titleEn: "Octaves",
      hintZh: "低音到高音立刻加快气流，回来时不要停气。",
      hintEn: "Speed the air as you go up the octave, and keep the air moving on the way down.",
      bpm: 66,
      minutes: 3,
      abc: octaves(ctx)
    }),
    makeDrill(ctx, {
      id: "accidentals",
      specialty: "accidentals",
      titleZh: "变化音",
      titleEn: "Accidentals",
      hintZh: "半孔和交叉指法先站稳，再和邻音来回。半孔要对着音准微调。",
      hintEn: "Settle each half-hole or cross-fingering, then move to the neighbour. Tune half-holes by ear.",
      bpm: 63,
      minutes: 3,
      abc: accidentals(ctx)
    }),
    makeDrill(ctx, {
      id: "tongue",
      specialty: "tongue",
      titleZh: "吐音与连奏",
      titleEn: "Tonguing and slurs",
      hintZh: "重复音用舌尖轻点，不要停气。连奏时气息不断。",
      hintEn: "Tongue repeated notes lightly without stopping the air. Keep the air moving through the slur.",
      bpm: 76,
      minutes: 2,
      abc: tonguing(ctx)
    }),
    makeDrill(ctx, {
      id: "ornaments",
      specialty: "ornaments",
      titleZh: "装饰音",
      titleEn: "Ornaments",
      hintZh: "装饰音要短，主音仍落在拍上。",
      hintEn: "Keep the ornament short so the main note still lands on the beat.",
      bpm: 66,
      minutes: 4,
      abc: ornaments(ctx)
    }),
    makeDrill(ctx, {
      id: "rhythm",
      specialty: "rhythm",
      titleZh: "节奏型",
      titleEn: "Rhythm",
      hintZh: "跟着拍子走。吉格要有摇摆，霍恩派普要有附点。",
      hintEn: "Stay with the beat. Give the jig its lilt and the hornpipe its dotted rhythm.",
      meter: rhythmPack.meter,
      bpm: rhythmKind === "jig" ? 84 : 80,
      minutes: 3,
      abc: rhythmPack.abc
    })
  ];
}

function specialtyDrills(specialty, opts) {
  const ctx = ctxOf(opts);
  const daily = buildDailyDrills(opts);
  const byId = {};
  daily.forEach(function (drill) { byId[drill.id] = drill; });

  if (specialty === "tone") {
    return [
      byId.tone,
      makeDrill(ctx, {
        id: "tone-low",
        specialty: "tone",
        titleZh: "低音区长音",
        titleEn: "Low long tones",
        hintZh: "低音气要轻，孔要盖严。",
        hintEn: "Keep the low notes light and the holes fully covered.",
        fluteZh: "低音要有足够的气，吹口不要夹紧。",
        fluteEn: "Give the low notes enough air, and do not pinch the embouchure.",
        bpm: 56,
        minutes: 3,
        abc: joinBars(ctx.scale.slice(0, 4).map(function (midi) {
          return bar(ctx, [{ midi: midi, units: 8 }]);
        }))
      }),
      makeDrill(ctx, {
        id: "tone-high",
        specialty: "tone",
        titleZh: "高音区长音",
        titleEn: "High long tones",
        hintZh: "高音把气加快、收细，不要喊。",
        hintEn: "Speed and thin the air for the high notes. Do not force them.",
        bpm: 56,
        minutes: 3,
        abc: joinBars(ctx.scale.slice(-4).map(function (midi) {
          return bar(ctx, [{ midi: midi, units: 8 }]);
        }))
      })
    ];
  }
  if (specialty === "hold") return [byId.hold, makeDrill(ctx, {
    id: "hold-slow",
    specialty: "hold",
    titleZh: "慢速按孔",
    titleEn: "Slow covering",
    hintZh: "更慢地逐孔开闭，听每个音是否干净。",
    hintEn: "Open and close even more slowly, and listen for a clean note each time.",
    bpm: 48,
    minutes: 4,
    abc: holdHoles(ctx)
  })];
  if (specialty === "scale") {
    return [
      makeDrill(ctx, {
        id: "scale-quarter",
        specialty: "scale",
        titleZh: "四分音阶",
        titleEn: "Quarter-note scale",
        hintZh: "四分音符上下行，手指同时起落。",
        hintEn: "Play the scale in quarters, fingers moving together.",
        bpm: 66,
        minutes: 3,
        abc: scaleRun(ctx, false)
      }),
      makeDrill(ctx, {
        id: "scale-eighth",
        specialty: "scale",
        titleZh: "八分音阶",
        titleEn: "Eighth-note scale",
        hintZh: "八分音符上下行，保持均匀。",
        hintEn: "Play the scale in eighths and keep them even.",
        bpm: 76,
        minutes: 3,
        abc: scaleRun(ctx, true)
      })
    ];
  }
  if (specialty === "leaps") {
    return ["thirds", "fourths", "fifths", "arp"].map(function (kind, index) {
      return makeDrill(ctx, {
        id: "leaps-" + kind,
        specialty: "leaps",
        titleZh: ["三度", "四度", "五度", "分解和弦"][index],
        titleEn: ["Thirds", "Fourths", "Fifths", "Arpeggios"][index],
        hintZh: "跳进时手指一起到位。",
        hintEn: "Land the fingers together on each leap.",
        bpm: 66,
        minutes: 2.5,
        abc: leaps(ctx, kind)
      });
    });
  }
  if (specialty === "octave") return [byId.octave, makeDrill(ctx, {
    id: "octave-slow",
    specialty: "octave",
    titleZh: "慢速八度",
    titleEn: "Slow octaves",
    hintZh: "每个八度先停在高音上听气息是否跟上。",
    hintEn: "Hold the upper note of each octave and check that the air arrived with it.",
    bpm: 56,
    minutes: 4,
    abc: octaves(ctx)
  })];
  if (specialty === "accidentals") {
    return [
      byId.accidentals,
      makeDrill(ctx, {
        id: "accidentals-hold",
        specialty: "accidentals",
        titleZh: "变化音长音",
        titleEn: "Accidental long tones",
        hintZh: "每个变化音先吹成长音，站稳再走。",
        hintEn: "Hold each accidental as a long tone before moving.",
        bpm: 56,
        minutes: 4,
        abc: accidentals(ctx)
      })
    ];
  }
  if (specialty === "tongue") return [byId.tongue, makeDrill(ctx, {
    id: "tongue-scale",
    specialty: "tongue",
    titleZh: "音阶吐音",
    titleEn: "Tongued scale",
    hintZh: "音阶每个音都轻吐，气息保持流动。",
    hintEn: "Tongue every note of the scale lightly, and keep the air moving.",
    bpm: 72,
    minutes: 4,
    abc: joinBars(ctx.scale.slice(0, 8).map(function (midi) {
      return bar(ctx, [
        { midi: midi, units: 1, marks: '"^@t"' },
        { midi: midi, units: 1, marks: '"^@t"' },
        { midi: midi, units: 1, marks: '"^@t"' },
        { midi: midi, units: 1, marks: '"^@t"' },
        { midi: midi, units: 2, marks: '"^@t"' },
        { midi: midi, units: 2 }
      ]);
    }))
  })];
  if (specialty === "ornaments") {
    return ["cut", "tap", "short", "long", "slide", "crann"].map(function (kind) {
      const titles = {
        cut: ["上切", "Cuts"],
        tap: ["打音", "Taps"],
        short: ["短滚", "Short rolls"],
        long: ["长滚", "Long rolls"],
        slide: ["滑音", "Slides"],
        crann: ["克兰", "Cranns"]
      };
      return makeDrill(ctx, {
        id: "orn-" + kind,
        specialty: "ornaments",
        titleZh: titles[kind][0],
        titleEn: titles[kind][1],
        hintZh: "装饰音要短，主音落在拍上。",
        hintEn: "Keep the ornament short so the main note lands on the beat.",
        bpm: 63,
        minutes: 1.5,
        abc: ornaments(ctx, kind)
      });
    });
  }
  if (specialty === "rhythm") {
    return ["reel", "jig", "hornpipe", "slip", "air"].map(function (kind) {
      const pack = rhythm(ctx, kind);
      const titles = {
        reel: ["里尔", "Reel"],
        jig: ["吉格", "Jig"],
        hornpipe: ["霍恩派普", "Hornpipe"],
        slip: ["滑吉格", "Slip jig"],
        air: ["慢板分句", "Air phrasing"]
      };
      return makeDrill(ctx, {
        id: "rhythm-" + kind,
        specialty: "rhythm",
        titleZh: titles[kind][0],
        titleEn: titles[kind][1],
        hintZh: "跟着拍子走，先求稳再求快。",
        hintEn: "Stay with the beat. Steady first, then faster.",
        meter: pack.meter,
        bpm: kind === "jig" || kind === "slip" ? 84 : 72,
        minutes: 2,
        abc: pack.abc
      });
    });
  }
  return daily.filter(function (drill) { return drill.specialty === specialty; });
}

export {
  ctxOf,
  buildDailyDrills,
  specialtyDrills,
  fullAbc,
  makeDrill,
  bar,
  joinBars
};
