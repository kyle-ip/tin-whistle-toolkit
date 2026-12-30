import { classifyOrnaments, applyDerived, appendHighMarks, appendBeforeMarks, appendAfterMarks, ornamentCellClass } from "./ornaments.js";

/* Movable-do numbered notation from an abcjs tune object.
   The unmarked octave is the one whose tonic sits between C4 and B4.
   A dot above is an octave higher; a dot below is an octave lower. */
const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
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
  const SHARP_SPELL = [
    [1, ""], [1, "♯"], [2, ""], [2, "♯"], [3, ""], [4, ""],
    [4, "♯"], [5, ""], [5, "♯"], [6, ""], [6, "♯"], [7, ""]
  ];
  const FLAT_SPELL = [
    [1, ""], [2, "♭"], [2, ""], [3, "♭"], [3, ""], [4, ""],
    [5, "♭"], [5, ""], [6, "♭"], [6, ""], [7, "♭"], [7, ""]
  ];

  function pretty(name) {
    return name.replace("#", "♯").replace("b", "♭");
  }

  function keyInfoFrom(tune) {
    const sig = tune.getKeySignature();
    const acc = sig.acc === "sharp" || sig.acc === "#" ? "#"
      : sig.acc === "flat" || sig.acc === "b" ? "b" : "";
    let name = (sig.root || "C") + acc;
    const mode = String(sig.mode || "").toLowerCase();
    const minor = mode === "m" || mode === "min" || mode === "minor";
    const mix = mode === "mix" || mode === "mixolydian";
    const dor = mode === "dor" || mode === "dorian";
    let majorName = name;
    if (minor) majorName = relativeMajor(name);
    else if (mix) majorName = transposeMajor(name, -7);
    else if (dor) majorName = transposeMajor(name, -2);
    const map = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
    const sharps = MAJOR_SHARPS[majorName];
    const flats = MAJOR_FLATS[majorName];
    if (sharps) sharps.forEach(function (n) { map[n] = 1; });
    if (flats) flats.forEach(function (n) { map[n] = -1; });
    return {
      map: map,
      flats: !!flats,
      tonicPc: tonicPc(name),
      tonicLabel: pretty(name),
      raw: sig
    };
  }

  function tonicPc(name) {
    const match = /^([A-G])(#|b)?$/.exec(name);
    if (!match) return 0;
    let pc = PC[match[1]];
    if (match[2] === "#") pc += 1;
    if (match[2] === "b") pc -= 1;
    return (pc + 12) % 12;
  }

  function transposeMajor(name, semis) {
    const pc = (tonicPc(name) + semis + 120) % 12;
    const sharpKeys = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    const spelled = sharpKeys[pc];
    if (spelled === "D#") return "Eb";
    if (spelled === "A#") return "Bb";
    if (spelled === "G#") return "Ab";
    if (spelled === "C#") return "Db";
    return spelled;
  }

  function relativeMajor(minorName) {
    const pc = (tonicPc(minorName) + 3) % 12;
    const sharpKeys = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
    return sharpKeys[pc] === "D#" ? "Eb"
      : sharpKeys[pc] === "A#" ? "Bb"
      : sharpKeys[pc] === "G#" ? "Ab"
      : sharpKeys[pc];
  }

  function voiceOf(tune) {
    const items = [];
    (tune.lines || []).forEach(function (line) {
      (line.staff || []).forEach(function (staff) {
        const voice = (staff.voices && staff.voices[0]) || [];
        voice.forEach(function (el) { items.push(el); });
      });
    });
    return items;
  }

  function stepOf(diatonic) {
    const oct = Math.floor(diatonic / 7);
    const step = diatonic - oct * 7;
    return { oct: oct, step: step };
  }

  function accOffset(name) {
    if (name === "sharp") return 1;
    if (name === "flat") return -1;
    if (name === "natural") return 0;
    if (name === "dblsharp") return 2;
    if (name === "dblflat") return -2;
    return null;
  }

  function midiOf(pitchObj, keyInfo, memory) {
    const placed = stepOf(pitchObj.pitch);
    const letter = LETTERS[placed.step];
    let delta = null;
    const explicit = accOffset(pitchObj.accidental);
    if (explicit !== null) {
      delta = explicit;
      memory.set(pitchObj.pitch, delta);
    } else if (memory.has(pitchObj.pitch)) {
      delta = memory.get(pitchObj.pitch);
    } else {
      delta = keyInfo.map[letter] || 0;
    }
    return 60 + placed.oct * 12 + NATURAL[placed.step] + delta;
  }

  function jianpuOf(midi, keyInfo) {
    const pc = ((midi % 12) + 12) % 12;
    const rel = (pc - keyInfo.tonicPc + 12) % 12;
    const spelled = (keyInfo.flats ? FLAT_SPELL : SHARP_SPELL)[rel];
    const ref = 60 + keyInfo.tonicPc;
    const oct = Math.floor((midi - ref) / 12);
    return { num: String(spelled[0]), acc: spelled[1], oct: oct };
  }

  function shapeOf(duration, tuplet) {
    const q = duration / 0.25;
    const near = function (n) { return Math.abs(q - n) < 0.02; };
    if (tuplet) {
      // Jianpu writes the tuplet with the note value it replaces: triplet eighths keep one underline.
      if (near(2 / 3)) return { dashes: 0, aug: false, under: 0, kind: "q" };
      if (near(1 / 3)) return { dashes: 0, aug: false, under: 1, kind: "e" };
      if (near(1 / 6)) return { dashes: 0, aug: false, under: 2, kind: "s" };
      if (near(4 / 3)) return { dashes: 1, aug: false, under: 0, kind: "q" };
    }
    if (near(Math.round(q)) && q >= 0.99) {
      return { dashes: Math.round(q) - 1, aug: false, under: 0, kind: "q" };
    }
    if (near(1.5)) return { dashes: 0, aug: true, under: 0, kind: "dq" };
    if (near(0.75)) return { dashes: 0, aug: true, under: 1, kind: "de" };
    if (near(0.5)) return { dashes: 0, aug: false, under: 1, kind: "e" };
    if (near(0.25)) return { dashes: 0, aug: false, under: 2, kind: "s" };
    if (q < 0.4) return { dashes: 0, aug: false, under: 2, kind: "s" };
    if (q < 0.9) return { dashes: 0, aug: false, under: 1, kind: "e" };
    return { dashes: 0, aug: false, under: 0, kind: "q" };
  }

  function noteFrom(el, keyInfo, memory) {
    const duration = Array.isArray(el.duration) ? el.duration[0] : el.duration;
    const rest = !!el.rest;
    const pitch = !rest && el.pitches && el.pitches[0];
    const midi = pitch ? midiOf(pitch, keyInfo, memory) : null;
    const jp = midi === null ? { num: "0", acc: "", oct: 0 } : jianpuOf(midi, keyInfo);
    const shape = shapeOf(duration || 0, !!el.tuplet);
    const rawDuration = el.rawDuration == null ? (duration || 0) : el.rawDuration;
    if (pitch) el._midi = midi;
    const scratch = new Map(memory);
    const gracePitches = (el.gracenotes || []).map(function (g) {
      const gMidi = midiOf({ pitch: g.pitch, accidental: g.accidental }, keyInfo, scratch);
      const gJp = jianpuOf(gMidi, keyInfo);
      return { midi: gMidi, num: gJp.num, acc: gJp.acc, oct: gJp.oct };
    });
    const ornaments = classifyOrnaments({
      midi: midi,
      decorations: el.decoration || [],
      chords: el.chord || [],
      graces: gracePitches
    });
    const note = {
      el: el,
      rest: rest,
      midi: midi,
      duration: duration || 0,
      rawDuration: rawDuration,
      tuplet: !!el.tuplet,
      num: jp.num,
      acc: jp.acc,
      oct: jp.oct,
      dashes: shape.dashes,
      aug: shape.aug,
      under: shape.under,
      kind: shape.kind,
      ornaments: ornaments,
      graces: [],
      roll: false,
      tieFrom: !!(pitch && pitch.endTie),
      tieTo: !!(pitch && pitch.startTie),
      slurFrom: !!(pitch && pitch.endSlur),
      slurTo: !!(pitch && (pitch.startSlur || el.startSlur)),
      svg: null,
      i: -1,
      bar: 0
    };
    return applyDerived(note);
  }

  function parseLine(tune, keyInfo) {
    const memory = new Map();
    const bars = [];
    let notes = [];
    let left = null;
    let ending = null;

    function flush() {
      if (!notes.length && !left && !ending) return;
      bars.push({ notes: notes, left: left, ending: ending, right: null, number: 0, pickup: false });
      notes = [];
      left = null;
      ending = null;
    }

    let tupletLeft = 0;
    let tupletMult = 1;
    voiceOf(tune).forEach(function (el) {
      if (el.el_type === "bar") {
        memory.clear();
        if (notes.length) {
          bars.push({
            notes: notes,
            left: left,
            ending: ending,
            right: el.type || "bar_thin",
            number: 0,
            pickup: false
          });
          notes = [];
          left = null;
          ending = el.startEnding ? String(el.startEnding) : null;
          return;
        }
        left = el.type || left;
        if (el.startEnding) ending = String(el.startEnding);
        return;
      }
      if (el.el_type === "note") {
        if (el.startTriplet && el.tripletMultiplier) {
          tupletLeft = el.tripletR || el.startTriplet || 0;
          tupletMult = el.tripletMultiplier;
        }
        let played = el;
        if (tupletLeft > 0) {
          const raw = Array.isArray(el.duration) ? el.duration[0] : el.duration;
          played = Object.assign({}, el, { duration: (raw || 0) * tupletMult, rawDuration: raw || 0, tuplet: true });
          tupletLeft -= 1;
          if (el.endTriplet || tupletLeft === 0) {
            tupletLeft = 0;
            tupletMult = 1;
          }
        }
        notes.push(noteFrom(played, keyInfo, memory));
      }
    });
    flush();
    const barEighths = typeof tune.getBarLength === "function" ? tune.getBarLength() / 0.125 : 0;
    if (barEighths > 0) {
      bars.forEach(function (bar) {
        const scaled = bar.notes.reduce(function (sum, note) { return sum + (note.duration || 0) / 0.125; }, 0);
        const raw = bar.notes.reduce(function (sum, note) { return sum + (note.rawDuration || note.duration || 0) / 0.125; }, 0);
        if (Math.abs(raw - barEighths) < 0.08 && Math.abs(scaled - barEighths) >= 0.08) {
          bar.notes.forEach(function (note) {
            note.duration = note.rawDuration || note.duration;
            note.tuplet = false;
            const shape = shapeOf(note.duration || 0, false);
            note.dashes = shape.dashes;
            note.aug = shape.aug;
            note.under = shape.under;
            note.kind = shape.kind;
          });
        }
      });
    }
    return bars;
  }

  function dotString(count) {
    if (count <= 0) return "";
    return new Array(count + 1).join("·");
  }

  function degreeOf(midi, keyInfo) {
    const jp = jianpuOf(midi, keyInfo);
    return jp.acc + jp.num;
  }

  function renderCell(note, options) {
    options = options || {};
    const cell = document.createElement("div");
    cell.className = "cell " + note.kind + (note.rest ? " rest" : "") + ornamentCellClass(note);
    cell.dataset.i = String(note.i);

    const stack = document.createElement("div");
    stack.className = "stack";
    const high = document.createElement("div");
    high.className = "hidots";
    appendHighMarks(high, note);
    high.appendChild(document.createTextNode(dotString(note.oct)));
    const fig = document.createElement("div");
    fig.className = "fig";
    appendBeforeMarks(fig, note);
    if (note.acc) {
      const acc = document.createElement("span");
      acc.className = "acc";
      acc.textContent = note.acc;
      fig.appendChild(acc);
    }
    const num = document.createElement("span");
    num.className = "num";
    num.textContent = note.num;
    fig.appendChild(num);
    appendAfterMarks(fig, note);
    if (note.aug) {
      const aug = document.createElement("span");
      aug.className = "aug";
      aug.textContent = "·";
      fig.appendChild(aug);
    }
    const low = document.createElement("div");
    low.className = "lodots";
    low.textContent = dotString(note.oct < 0 ? -note.oct : 0);
    stack.appendChild(high);
    stack.appendChild(fig);
    stack.appendChild(low);
    cell.appendChild(stack);

    if (options.fingers !== false && !note.rest) {
      const finger = document.createElement("div");
      finger.className = "finger";
      finger.dataset.midi = String(note.midi);
      cell.appendChild(finger);
    }
    return cell;
  }

  function dashCell() {
    const cell = document.createElement("div");
    cell.className = "cell dash";
    const stack = document.createElement("div");
    stack.className = "stack";
    const high = document.createElement("div");
    high.className = "hidots";
    const fig = document.createElement("div");
    fig.className = "fig";
    const num = document.createElement("span");
    num.className = "num dash-mark";
    num.textContent = "—";
    fig.appendChild(num);
    const low = document.createElement("div");
    low.className = "lodots";
    stack.appendChild(high);
    stack.appendChild(fig);
    stack.appendChild(low);
    cell.appendChild(stack);
    return cell;
  }

  function glyph(type) {
    switch (type) {
      case "bar_left_repeat": return "|:";
      case "bar_right_repeat": return ":|";
      case "bar_dbl_repeat":
      case "bar_double_repeat":
      case "bar_right_left_repeat": return ":|:";
      case "bar_thin_thin": return "||";
      case "bar_thin_thick":
      case "bar_right_end": return "|]";
      case "bar_thick_thin": return "[|";
      case "bar_thin": return "|";
      default: return type ? "|" : "";
    }
  }

  function renderBars(bars, beatLen, options) {
    options = options || {};
    const line = document.createElement("div");
    line.className = "jianpu-line";
    bars.forEach(function (bar) {
      const el = document.createElement("div");
      el.className = "bar" + (bar.pickup ? " pickup" : "");
      el.dataset.bar = String(bar.number);

      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "barno";
      mark.textContent = bar.pickup ? (options.pickupLabel || "弱起") : String(bar.number);
      el.appendChild(mark);

      if (bar.ending) {
        const ending = document.createElement("div");
        ending.className = "ending";
        ending.textContent = bar.ending + ".";
        el.appendChild(ending);
      }

      const left = glyph(bar.left);
      if (left) {
        const g = document.createElement("div");
        g.className = "glyph";
        g.textContent = left;
        el.appendChild(g);
      }

      const cells = document.createElement("div");
      cells.className = "cells";
      appendGroups(cells, bar.notes, beatLen, options);
      el.appendChild(cells);

      const right = glyph(bar.right);
      if (right) {
        const g = document.createElement("div");
        g.className = "glyph end";
        g.textContent = right;
        el.appendChild(g);
      }
      line.appendChild(el);
    });
    return line;
  }

  function appendGroups(parent, notes, beatLen, options) {
    const groups = [];
    let group = [];
    let acc = 0;
    notes.forEach(function (note) {
      if (group.length && acc >= beatLen - 0.015) {
        groups.push(group);
        group = [];
        acc = 0;
      }
      group.push(note);
      acc += note.duration;
    });
    if (group.length) groups.push(group);

    groups.forEach(function (items) {
      const under = items.reduce(function (max, note) { return Math.max(max, note.under); }, 0);
      let host = parent;
      if (under > 0) {
        host = document.createElement("div");
        host.className = "run";
        host.dataset.under = String(under);
        parent.appendChild(host);
      }
      items.forEach(function (note) {
        host.appendChild(renderCell(note, options));
        if (under > 0) {
          for (let d = 0; d < note.dashes; d++) parent.appendChild(dashCell());
        } else {
          for (let d = 0; d < note.dashes; d++) host.appendChild(dashCell());
        }
      });
    });
  }

  /* Collect slur/tie spans from the parsed note list. A slur starts on a note
     flagged slurTo and ends on the next note flagged slurFrom (LIFO stack, so
     nested slurs pair correctly). A tie runs from a tieTo note to the next
     tieFrom note (always adjacent, same pitch). */
  function slurSpans(notes) {
    const spans = [];
    const stack = [];
    notes.forEach(function (note, i) {
      if (note.slurTo) stack.push(i);
      if (note.slurFrom) {
        const start = stack.pop();
        if (start !== undefined && start < i) spans.push({ from: start, to: i, type: "slur" });
      }
    });
    for (let i = 0; i < notes.length - 1; i++) {
      if (notes[i].tieTo && notes[i + 1].tieFrom) {
        spans.push({ from: i, to: i + 1, type: "tie" });
      }
    }
    spans.sort(function (a, b) { return a.from - b.from || a.to - b.to; });
    return spans;
  }

  function makeSlurOverlay(line) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "slur-overlay");
    svg.setAttribute("aria-hidden", "true");
    const w = Math.max(line.scrollWidth, line.clientWidth);
    const h = Math.max(line.scrollHeight, line.clientHeight);
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.style.position = "absolute";
    svg.style.left = "0";
    svg.style.top = "0";
    svg.style.overflow = "visible";
    line.appendChild(svg);
    return svg;
  }

  /* Draw slur/tie arcs over the cells of one view. host is the view container
     (#jianpu or #holes), selector picks its note cells (.cell / .hcell).
     Each arc is drawn into an SVG overlay anchored to the line that holds both
     endpoints, so it scrolls with the line. Hidden views are left untouched. */
  function slurAnchor(cell) {
    return cell.querySelector(".num") ||
      cell.querySelector(".fig") ||
      cell.querySelector(".hnum") ||
      cell;
  }

  function drawSlurs(host, selector, spans) {
    if (!host || host.offsetParent === null) return;
    host.querySelectorAll(".slur-overlay").forEach(function (o) { o.remove(); });
    const cells = host.querySelectorAll(selector);
    const byIndex = new Map();
    cells.forEach(function (c) { byIndex.set(Number(c.dataset.i), c); });
    const svgByLine = new Map();
    spans.forEach(function (span) {
      const a = byIndex.get(span.from);
      const b = byIndex.get(span.to);
      if (!a || !b) return;
      if (a.offsetParent === null || b.offsetParent === null) return;
      const line = a.closest(".jianpu-line, .hline");
      if (!line || b.closest(".jianpu-line, .hline") !== line) return;
      const ar = slurAnchor(a).getBoundingClientRect();
      const br = slurAnchor(b).getBoundingClientRect();
      if (Math.abs(ar.top - br.top) > 48) return;
      const lr = line.getBoundingClientRect();
      let svg = svgByLine.get(line);
      if (!svg) {
        svg = makeSlurOverlay(line);
        svgByLine.set(line, svg);
      }
      const ns = "http://www.w3.org/2000/svg";
      const path = document.createElementNS(ns, "path");
      const x1 = ar.left - lr.left + line.scrollLeft + ar.width / 2;
      const x2 = br.left - lr.left + line.scrollLeft + br.width / 2;
      const top = Math.min(ar.top, br.top) - lr.top + line.scrollTop;
      const hasHighMark = !!(a.querySelector(".hidots, .roll, .hplus") ||
        b.querySelector(".hidots, .roll, .hplus"));
      const lift = (span.type === "slur" ? 26 : 20) + (hasHighMark ? 10 : 0);
      const y = top - lift;
      const dist = Math.max(1, Math.abs(x2 - x1));
      const base = span.type === "slur" ? 20 : 13;
      const h = Math.max(12, base * Math.min(1.25, dist / 32));
      const midX = (x1 + x2) / 2;
      path.setAttribute("d", "M " + x1.toFixed(1) + " " + y.toFixed(1) +
        " Q " + midX.toFixed(1) + " " + (y - h).toFixed(1) +
        " " + x2.toFixed(1) + " " + y.toFixed(1));
      path.setAttribute("class", "slur-arc slur-" + span.type);
      svg.appendChild(path);
    });
  }

export {
  keyInfoFrom,
  parseLine,
  renderBars,
  degreeOf,
  jianpuOf,
  glyph,
  slurSpans,
  drawSlurs
};
