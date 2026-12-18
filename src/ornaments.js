/* Whistle ornaments on a numbered note.
   ABC only uses symbols abcjs keeps: ~, !roll!, !slide!, grace notes,
   and a "^@..." annotation for tongue, lower cut, tap, fall, crann, and breath.
   A grace from below with no @s is a slide, so older tunes keep their meaning. */

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
const MARK_LETTERS = "tlsfcb";

function emptyOrnaments() {
  return {
    tongue: false,
    upperCut: null,
    lowerCut: false,
    tap: null,
    slide: null,
    fall: false,
    breath: false,
    roll: null,
    crann: false
  };
}

function cloneOrnaments(ornaments) {
  return JSON.parse(JSON.stringify(ornaments || emptyOrnaments()));
}

function barePitch() {
  return { midi: null, num: "", acc: "", oct: 0 };
}

function annotationLetters(chords) {
  let letters = "";
  (chords || []).forEach(function (chord) {
    const name = String(chord && chord.name || "");
    const at = name.indexOf("@");
    if (at < 0) return;
    letters += name.slice(at + 1).toLowerCase().replace(new RegExp("[^" + MARK_LETTERS + "]", "g"), "");
  });
  return letters;
}

function nearest(list, midi, dir) {
  let best = null;
  let bestDist = Infinity;
  list.forEach(function (grace) {
    const dist = dir * (grace.midi - midi);
    if (dist > 0 && dist < bestDist) {
      best = grace;
      bestDist = dist;
    }
  });
  return best;
}

function without(list, grace) {
  return list.filter(function (item) { return item !== grace; });
}

/**
 * graces: { midi, num, acc, oct }[] already spelled in the current key.
 * decorations: abcjs decoration names. chords: { name }[].
 */
function classifyOrnaments(input) {
  const midi = input.midi;
  const decorations = input.decorations || [];
  const letters = annotationLetters(input.chords);
  const graces = (input.graces || []).filter(function (grace) {
    return grace && typeof grace.midi === "number";
  });
  const ornaments = emptyOrnaments();
  if (decorations.indexOf("irishroll") >= 0) ornaments.roll = "long";
  else if (decorations.indexOf("roll") >= 0) ornaments.roll = "short";
  ornaments.tongue = letters.indexOf("t") >= 0;
  ornaments.lowerCut = letters.indexOf("l") >= 0;
  ornaments.fall = letters.indexOf("f") >= 0;
  ornaments.breath = letters.indexOf("b") >= 0;
  ornaments.crann = letters.indexOf("c") >= 0;

  if (midi == null) return ornaments;

  const above = nearest(graces, midi, 1);
  const belowPool = without(graces, above);
  let below = nearest(belowPool, midi, -1);
  const slideMarked = decorations.indexOf("slide") >= 0;
  if (above) ornaments.upperCut = pitchOf(above);
  if (letters.indexOf("s") >= 0) {
    ornaments.tap = below ? pitchOf(below) : barePitch();
    below = null;
  }
  if (slideMarked || below) {
    ornaments.slide = below ? pitchOf(below) : barePitch();
  }
  return ornaments;
}

function pitchOf(grace) {
  return {
    midi: grace.midi,
    num: grace.num || "",
    acc: grace.acc || "",
    oct: grace.oct || 0
  };
}

function deriveOrnamentFields(ornaments) {
  const marks = ornaments || emptyOrnaments();
  const graces = [];
  if (marks.upperCut && marks.upperCut.midi != null) {
    graces.push(Object.assign({ type: "cut" }, marks.upperCut));
  }
  if (marks.tap && marks.tap.midi != null) {
    graces.push(Object.assign({ type: "tap" }, marks.tap));
  }
  if (marks.slide && marks.slide.midi != null) {
    graces.push(Object.assign({ type: "slide" }, marks.slide));
  }
  return {
    roll: marks.roll === "long" || marks.roll === "short",
    graces: graces,
    slideFrom: marks.slide && marks.slide.midi != null ? marks.slide.midi : null
  };
}

function applyDerived(note) {
  const derived = deriveOrnamentFields(note.ornaments);
  note.roll = derived.roll;
  note.graces = derived.graces;
  note.slideFrom = derived.slideFrom;
  return note;
}

function ornamentPrefix(ornaments, nameOf) {
  const marks = ornaments || emptyOrnaments();
  let anno = "";
  if (marks.tongue) anno += "t";
  if (marks.lowerCut) anno += "l";
  if (marks.tap) anno += "s";
  if (marks.fall) anno += "f";
  if (marks.crann) anno += "c";
  if (marks.breath) anno += "b";
  let prefix = "";
  if (anno) prefix += "\"^@" + anno + "\"";
  if (marks.slide) prefix += "!slide!";
  const graceBits = [];
  if (marks.slide && marks.slide.midi != null) graceBits.push(nameOf(marks.slide.midi));
  if (marks.tap && marks.tap.midi != null) graceBits.push(nameOf(marks.tap.midi));
  if (marks.upperCut && marks.upperCut.midi != null) graceBits.push("/" + nameOf(marks.upperCut.midi));
  if (graceBits.length) prefix += "{" + graceBits.join("") + "}";
  if (marks.roll === "long") prefix += "~";
  if (marks.roll === "short") prefix += "!roll!";
  return prefix;
}

function prefixForFlags(flags, nameOf) {
  const ornaments = emptyOrnaments();
  if (flags.roll) ornaments.roll = "long";
  if (flags.slideFrom != null) ornaments.slide = { midi: flags.slideFrom, num: "", acc: "", oct: 0 };
  (flags.graces || []).forEach(function (grace) {
    const pitch = { midi: grace.midi, num: grace.num || "", acc: grace.acc || "", oct: grace.oct || 0 };
    if (grace.type === "tap") ornaments.tap = pitch;
    else if (grace.type === "slide") ornaments.slide = pitch;
    else ornaments.upperCut = pitch;
  });
  return ornamentPrefix(ornaments, nameOf);
}

function toggleOrnament(ornaments, kind, pitchFor) {
  const next = cloneOrnaments(ornaments);
  if (kind === "tongue") next.tongue = !next.tongue;
  else if (kind === "lowerCut") next.lowerCut = !next.lowerCut;
  else if (kind === "fall") next.fall = !next.fall;
  else if (kind === "breath") next.breath = !next.breath;
  else if (kind === "upperCut") next.upperCut = next.upperCut ? null : pitchFor(1);
  else if (kind === "tap") next.tap = next.tap ? null : pitchFor(-1);
  else if (kind === "slide") next.slide = next.slide ? null : pitchFor(-1);
  else if (kind === "long" || kind === "short" || kind === "crann") {
    const on = kind === "crann" ? next.crann : next.roll === kind;
    next.roll = null;
    next.crann = false;
    if (!on) {
      if (kind === "crann") next.crann = true;
      else next.roll = kind;
    }
  }
  return next;
}

function neighborMidi(midi, keyInfo, dir) {
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const map = keyInfo.map || {};
  let best = 0;
  let bestDist = 99;
  for (let i = 0; i < 7; i++) {
    const spelled = (NATURAL[i] + (map[LETTERS[i]] || 0) + 12) % 12;
    const dist = Math.min((spelled - pc + 12) % 12, (pc - spelled + 12) % 12);
    if (dist < bestDist) {
      bestDist = dist;
      best = i;
    }
  }
  const next = (best + (dir > 0 ? 1 : 6)) % 7;
  const nextPc = (NATURAL[next] + (map[LETTERS[next]] || 0) + 12) % 12;
  let cursor = rounded;
  if (dir > 0) {
    do { cursor += 1; } while (((cursor % 12) + 12) % 12 !== nextPc);
  } else {
    do { cursor -= 1; } while (((cursor % 12) + 12) % 12 !== nextPc);
  }
  return cursor;
}

function abcPitch(midi, keyInfo) {
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const map = keyInfo.map || {};
  let choice = null;
  for (let i = 0; i < 7; i++) {
    const keyAcc = map[LETTERS[i]] || 0;
    if ((NATURAL[i] + keyAcc + 12) % 12 === pc) {
      choice = { letter: LETTERS[i], explicit: keyAcc, keyAcc: keyAcc };
      break;
    }
  }
  if (!choice) {
    const prefer = keyInfo.flats ? [0, -1, 1, -2, 2] : [0, 1, -1, 2, -2];
    for (let p = 0; p < prefer.length && !choice; p++) {
      const explicit = prefer[p];
      for (let i = 0; i < 7; i++) {
        if ((NATURAL[i] + explicit + 12) % 12 !== pc) continue;
        choice = { letter: LETTERS[i], explicit: explicit, keyAcc: map[LETTERS[i]] || 0 };
        break;
      }
    }
  }
  if (!choice) return "C";
  const naturalMidi = rounded - choice.explicit;
  return accidentalPrefix(choice.explicit, choice.keyAcc) + letterName(choice.letter, naturalMidi);
}

function accidentalPrefix(explicit, keyAcc) {
  if (explicit === keyAcc) return "";
  if (explicit === 0) return "=";
  if (explicit === 1) return "^";
  if (explicit === -1) return "_";
  if (explicit === 2) return "^^";
  if (explicit === -2) return "__";
  return "";
}

function letterName(letter, naturalMidi) {
  const oct = Math.floor(naturalMidi / 12) - 1;
  if (oct >= 5) return letter.toLowerCase() + "'".repeat(oct - 5);
  if (oct <= 3) return letter + ",".repeat(4 - oct);
  return letter;
}

function parseUnit(unit) {
  const match = /^(\d+)\/(\d+)$/.exec(unit || "1/8");
  if (!match) return 0.125;
  return Number(match[1]) / Number(match[2]);
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function durationSuffix(duration, unitWhole) {
  const slots = duration / unitWhole;
  if (!isFinite(slots) || slots <= 0) return "";
  if (Math.abs(slots - 1) < 0.02) return "";
  if (Math.abs(slots - Math.round(slots)) < 0.02) return String(Math.round(slots));
  for (let den = 2; den <= 16; den++) {
    const num = Math.round(slots * den);
    if (Math.abs(slots - num / den) < 0.02) {
      const g = gcd(num, den);
      return (num / g) + "/" + (den / g);
    }
  }
  return String(Math.max(1, Math.round(slots)));
}

function formatNote(note, ctx) {
  const suffix = durationSuffix(note.duration, ctx.unitWhole);
  const tie = note.tieTo ? "-" : "";
  if (note.rest || note.midi == null) {
    return (note.slurTo ? "(" : "") + "z" + suffix + tie + (note.slurFrom ? ")" : "");
  }
  let token = "";
  if (note.slurTo) token += "(";
  token += ornamentPrefix(note.ornaments, ctx.nameOf);
  token += ctx.nameOf(note.midi);
  token += suffix + tie;
  if (note.slurFrom) token += ")";
  return token;
}

function openBar(type) {
  if (type === "bar_left_repeat") return "|:";
  if (type === "bar_thick_thin") return "[|";
  if (type === "bar_dbl_repeat" || type === "bar_right_left_repeat" || type === "bar_double_repeat") return ":|:";
  return "";
}

function closeBar(type, next) {
  const ending = next && next.ending ? String(next.ending) : "";
  let mark = "|";
  if (type === "bar_right_repeat") mark = ":|";
  else if (type === "bar_left_repeat") mark = "|:";
  else if (type === "bar_dbl_repeat" || type === "bar_right_left_repeat" || type === "bar_double_repeat") mark = ":|:";
  else if (type === "bar_thin_thin") mark = "||";
  else if (type === "bar_thin_thick" || type === "bar_right_end") mark = "|]";
  else if (type === "bar_thick_thin") mark = "[|";
  return mark + ending;
}

function formatScore(opts) {
  const unitWhole = parseUnit(opts.unit);
  const keyInfo = opts.keyInfo;
  const nameOf = function (midi) { return abcPitch(midi, keyInfo); };
  const lines = [
    "X:1",
    "T:" + (opts.title || "Tune"),
    "M:" + (opts.meter || "4/4"),
    "L:" + (opts.unit || "1/8"),
    "Q:" + (opts.tempo || "1/4=90"),
    "K:" + (opts.key || "C")
  ];
  (opts.bars || []).forEach(function (bar, index) {
    if (bar.part) lines.push("P:" + bar.part);
    const next = opts.bars[index + 1];
    const notes = (bar.notes || []).map(function (note) {
      return formatNote(note, { unitWhole: unitWhole, nameOf: nameOf });
    }).join(" ");
    const open = openBar(bar.left);
    lines.push((open ? open + " " : "") + notes + " " + closeBar(bar.right, next));
  });
  return lines.join("\n") + "\n";
}

function collectMarks(notes) {
  const found = {
    tongue: false,
    upperCut: false,
    lowerCut: false,
    tap: false,
    slide: false,
    fall: false,
    breath: false,
    longRoll: false,
    shortRoll: false,
    crann: false,
    slur: false
  };
  (notes || []).forEach(function (note) {
    const marks = note.ornaments;
    if (note.slurTo || note.slurFrom) found.slur = true;
    if (!marks) return;
    if (marks.tongue) found.tongue = true;
    if (marks.upperCut) found.upperCut = true;
    if (marks.lowerCut) found.lowerCut = true;
    if (marks.tap) found.tap = true;
    if (marks.slide) found.slide = true;
    if (marks.fall) found.fall = true;
    if (marks.breath) found.breath = true;
    if (marks.roll === "long") found.longRoll = true;
    if (marks.roll === "short") found.shortRoll = true;
    if (marks.crann) found.crann = true;
  });
  return found;
}

function span(className, text) {
  const node = document.createElement("span");
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function graceText(pitch) {
  if (!pitch || pitch.midi == null) return "";
  return (pitch.acc || "") + (pitch.num || "");
}

function appendHighMarks(high, note) {
  const marks = note && note.ornaments;
  if (!marks) return;
  if (marks.tongue) high.appendChild(span("orn orn-tongue", "T"));
  if (marks.crann) high.appendChild(span("orn orn-crann", "cr"));
  if (marks.roll === "long") high.appendChild(span("roll", "~"));
  if (marks.roll === "short") high.appendChild(span("roll roll-short", "~"));
}

function appendBeforeMarks(fig, note) {
  const marks = note && note.ornaments;
  if (!marks) return;
  if (marks.lowerCut) fig.appendChild(span("orn orn-lcut", "↓"));
  if (marks.upperCut) {
    const grace = span("grace grace-cut");
    grace.appendChild(span("grace-slash"));
    const label = graceText(marks.upperCut);
    if (label) grace.appendChild(document.createTextNode(label));
    fig.appendChild(grace);
  }
  if (marks.tap) fig.appendChild(span("grace grace-tap", graceText(marks.tap) || "·"));
  if (marks.slide) {
    const slide = span("orn orn-slide");
    const label = graceText(marks.slide);
    if (label) slide.appendChild(span("grace grace-slide", label));
    slide.appendChild(span("orn-stroke"));
    fig.appendChild(slide);
  }
}

function appendAfterMarks(fig, note) {
  const marks = note && note.ornaments;
  if (!marks) return;
  if (marks.fall) {
    const fall = span("orn orn-fall");
    fall.appendChild(span("orn-stroke"));
    fig.appendChild(fall);
  }
  if (marks.breath) fig.appendChild(span("orn orn-breath", ","));
}

function appendPrivateMarks(parent, note) {
  const marks = note && note.ornaments;
  if (!marks) return;
  if (marks.tongue) parent.appendChild(span("orn orn-tongue", "T"));
  if (marks.crann) parent.appendChild(span("orn orn-crann", "cr"));
  if (marks.lowerCut) parent.appendChild(span("orn orn-lcut", "↓"));
  if (marks.fall) {
    const fall = span("orn orn-fall");
    fall.appendChild(span("orn-stroke"));
    parent.appendChild(fall);
  }
  if (marks.breath) parent.appendChild(span("orn orn-breath", ","));
}

function hasPrivateMark(note) {
  const marks = note && note.ornaments;
  return !!(marks && (marks.tongue || marks.lowerCut || marks.fall || marks.crann || marks.breath));
}

function ornamentCellClass(note) {
  const marks = note && note.ornaments;
  if (!marks) return "";
  const bits = [];
  if (marks.upperCut || marks.tap || marks.slide || marks.lowerCut) bits.push("has-grace");
  if (marks.roll) bits.push("has-roll");
  if (marks.fall) bits.push("has-fall");
  if (marks.breath) bits.push("has-breath");
  return bits.length ? " " + bits.join(" ") : "";
}

export {
  emptyOrnaments,
  cloneOrnaments,
  classifyOrnaments,
  deriveOrnamentFields,
  applyDerived,
  ornamentPrefix,
  prefixForFlags,
  toggleOrnament,
  neighborMidi,
  abcPitch,
  durationSuffix,
  formatNote,
  formatScore,
  collectMarks,
  appendHighMarks,
  appendBeforeMarks,
  appendAfterMarks,
  appendPrivateMarks,
  hasPrivateMark,
  ornamentCellClass
};
