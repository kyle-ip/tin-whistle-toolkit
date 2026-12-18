import { describe, it } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
import {
  classifyOrnaments,
  ornamentPrefix,
  prefixForFlags,
  toggleOrnament,
  neighborMidi,
  abcPitch,
  formatScore,
  deriveOrnamentFields,
  emptyOrnaments
} from "../src/ornaments.js";
import { perform } from "../src/melody.js";
import { keyInfoFrom, parseLine } from "../src/numbered.js";

const D = {
  map: { C: 1, D: 0, E: 0, F: 1, G: 0, A: 0, B: 0 },
  flats: false,
  tonicPc: 2
};

function loadAbc() {
  const code = fs.readFileSync(new URL("../public/vendor/abcjs-basic-min.js", import.meta.url), "utf8");
  const context = { console, document: {}, navigator: { userAgent: "node" } };
  context.window = context;
  context.self = context;
  vm.createContext(context);
  vm.runInContext(code, context);
  return context.ABCJS;
}

describe("classifyOrnaments", () => {
  it("reads an upper grace and a long roll", () => {
    const marks = classifyOrnaments({
      midi: 62,
      decorations: ["irishroll"],
      chords: [],
      graces: [{ midi: 64, num: "2", acc: "", oct: 0 }]
    });
    assert.equal(marks.roll, "long");
    assert.equal(marks.upperCut.midi, 64);
    assert.equal(marks.slide, null);
    const prefix = ornamentPrefix(marks, function () { return "E"; });
    assert.match(prefix, /\{\/E\}/);
    assert.match(prefix, /~$/);
  });

  it("keeps a grace from below as a slide", () => {
    const marks = classifyOrnaments({
      midi: 67,
      decorations: [],
      chords: [],
      graces: [{ midi: 65, num: "6", acc: "", oct: 0 }]
    });
    assert.equal(marks.slide.midi, 65);
    assert.equal(marks.tap, null);
    assert.equal(marks.upperCut, null);
    const prefix = ornamentPrefix(marks, function () { return "F"; });
    assert.match(prefix, /!slide!\{F\}/);
    assert.doesNotMatch(prefix, /\//);
  });

  it("reads @ letters and a tap grace", () => {
    const marks = classifyOrnaments({
      midi: 62,
      decorations: [],
      chords: [{ name: "@tlfc" }, { name: "@s" }],
      graces: [{ midi: 60, num: "7", acc: "♯", oct: 0 }]
    });
    assert.equal(marks.tongue, true);
    assert.equal(marks.lowerCut, true);
    assert.equal(marks.fall, true);
    assert.equal(marks.crann, true);
    assert.equal(marks.tap.midi, 60);
    assert.equal(marks.slide, null);
    const prefix = ornamentPrefix(marks, function () { return "C"; });
    assert.match(prefix, /"\^@tlsfc"/);
    assert.match(prefix, /\{C\}/);
    assert.doesNotMatch(prefix, /!slide!/);
  });

  it("reads a breath and keeps it beside a tongue", () => {
    const breath = classifyOrnaments({ midi: 62, decorations: [], chords: [{ name: "@b" }], graces: [] });
    assert.equal(breath.breath, true);
    assert.equal(ornamentPrefix(breath, function () { return "D"; }), "\"^@b\"");
    const both = classifyOrnaments({ midi: 62, decorations: [], chords: [{ name: "@tb" }], graces: [] });
    assert.equal(both.tongue, true);
    assert.equal(both.breath, true);
    assert.equal(ornamentPrefix(both, function () { return "D"; }), "\"^@tb\"");
    const toggled = toggleOrnament(breath, "breath", function () { return null; });
    assert.equal(toggled.breath, false);
  });

  it("uses !roll! as a short roll and prefers a long roll when both are present", () => {
    const short = classifyOrnaments({ midi: 69, decorations: ["roll"], chords: [], graces: [] });
    assert.equal(short.roll, "short");
    assert.match(ornamentPrefix(short, function () { return "A"; }), /!roll!/);
    const both = classifyOrnaments({
      midi: 69,
      decorations: ["irishroll", "roll"],
      chords: [],
      graces: []
    });
    assert.equal(both.roll, "long");
  });
});

describe("ornament edits", () => {
  it("lets long roll, short roll, and crann replace each other", () => {
    let marks = emptyOrnaments();
    marks = toggleOrnament(marks, "long", function () { return null; });
    assert.equal(marks.roll, "long");
    marks = toggleOrnament(marks, "short", function () { return null; });
    assert.equal(marks.roll, "short");
    assert.equal(marks.crann, false);
    marks = toggleOrnament(marks, "crann", function () { return null; });
    assert.equal(marks.roll, null);
    assert.equal(marks.crann, true);
    marks = toggleOrnament(marks, "crann", function () { return null; });
    assert.equal(marks.crann, false);
  });

  it("fills a diatonic neighbor for a cut and clears it", () => {
    const up = { midi: 64, num: "2", acc: "", oct: 0 };
    let marks = toggleOrnament(emptyOrnaments(), "upperCut", function () { return up; });
    assert.equal(marks.upperCut.midi, 64);
    marks = toggleOrnament(marks, "upperCut", function () { return up; });
    assert.equal(marks.upperCut, null);
    assert.equal(neighborMidi(62, D, 1), 64);
    assert.equal(neighborMidi(62, D, -1), 61);
  });
});

describe("abc spelling", () => {
  it("spells notes inside D major without an accidental", () => {
    assert.equal(abcPitch(62, D), "D");
    assert.equal(abcPitch(66, D), "F");
    assert.equal(abcPitch(74, D), "d");
    assert.equal(abcPitch(60, D), "=C");
  });

  it("writes transcription flags with the same prefix", () => {
    const prefix = prefixForFlags({
      roll: true,
      slideFrom: 60,
      graces: [{ midi: 64, type: "cut" }, { midi: 59, type: "tap" }]
    }, function (midi) { return String(midi); });
    assert.equal(prefix, "\"^@s\"!slide!{6059/64}~");
  });
});

describe("playback", () => {
  it("starts the main note on the beat and keeps the cut inside it", () => {
    const note = {
      midi: 62,
      ornaments: Object.assign(emptyOrnaments(), {
        tongue: true,
        upperCut: { midi: 64, num: "2", acc: "", oct: 0 }
      })
    };
    const plan = perform(note, 0.5, D);
    assert.ok(plan.mainAt < 0.03);
    const cut = plan.pitch.find(function (point) { return point.midi === 64; });
    const back = plan.pitch.find(function (point) { return point.at > cut.at && point.midi === 62; });
    assert.ok(cut);
    assert.ok(back.at - cut.at <= 0.04);
    const derived = deriveOrnamentFields(note.ornaments);
    assert.equal(derived.roll, false);
    assert.equal(derived.graces[0].type, "cut");
  });

  it("glides a slide into the main pitch", () => {
    const note = {
      midi: 62,
      ornaments: Object.assign(emptyOrnaments(), {
        slide: { midi: 60, num: "7", acc: "", oct: -1 }
      })
    };
    const plan = perform(note, 0.5, D);
    assert.equal(plan.pitch[0].midi, 60);
    const landed = plan.pitch.find(function (point) { return point.midi === 62 && point.glide; });
    assert.ok(landed);
    assert.ok(landed.at > plan.pitch[0].at);
    assert.ok(landed.at < 0.08);
  });

  it("uses diatonic neighbors for a roll", () => {
    const note = {
      midi: 62,
      ornaments: Object.assign(emptyOrnaments(), { roll: "long" })
    };
    const plan = perform(note, 0.5, D);
    const midis = plan.pitch.map(function (point) { return point.midi; });
    assert.ok(midis.indexOf(64) >= 0);
    assert.ok(midis.indexOf(61) >= 0);
    assert.equal(midis.indexOf(60), -1);
  });

  it("flicks a lower cut and three crann cuts inside the note", () => {
    const lower = perform({
      midi: 62,
      ornaments: Object.assign(emptyOrnaments(), { lowerCut: true })
    }, 0.5, D);
    assert.ok(lower.pitch.some(function (point) { return point.midi === 61; }));
    const crann = perform({
      midi: 62,
      ornaments: Object.assign(emptyOrnaments(), { crann: true })
    }, 0.5, D);
    const midis = crann.pitch.map(function (point) { return point.midi; });
    assert.ok(midis.indexOf(64) >= 0);
    assert.ok(midis.indexOf(61) >= 0);
    assert.ok(midis.indexOf(59) >= 0);
  });
});

describe("abc round trip", () => {
  it("parses the dialect and writes it back", () => {
    const abcjs = loadAbc();
    const quote = String.fromCharCode(34);
    const body = [
      quote + "^@t" + quote + "{/E}D",
      "{B}c",
      quote + "^@s" + quote + "{G}A",
      "~B",
      "!roll!A",
      "!slide!{c}d",
      quote + "^@lf" + quote + "E",
      quote + "^@c" + quote + "D"
    ].join(" | ");
    const source = "X:1\nT:Marks\nM:4/4\nL:1/4\nQ:1/4=80\nK:D\n" + body + " |]";
    const tune = abcjs.parseOnly(source)[0];
    const keyInfo = keyInfoFrom(tune);
    const bars = parseLine(tune, keyInfo);
    bars.forEach(function (bar, index) {
      bar.number = index + 1;
      bar.notes.forEach(function (note) { note.bar = bar.number; });
    });
    const notes = bars.reduce(function (all, bar) { return all.concat(bar.notes); }, []);
    assert.equal(notes.length, 8);
    assert.equal(notes[0].ornaments.tongue, true);
    assert.ok(notes[0].ornaments.upperCut);
    assert.ok(notes[0].ornaments.upperCut.midi > notes[0].midi);
    assert.ok(notes[1].ornaments.slide);
    assert.ok(notes[1].ornaments.slide.midi < notes[1].midi);
    assert.equal(notes[1].ornaments.tap, null);
    assert.equal(notes[2].ornaments.tap.midi < notes[2].midi, true);
    assert.equal(notes[2].ornaments.slide, null);
    assert.equal(notes[3].ornaments.roll, "long");
    assert.equal(notes[4].ornaments.roll, "short");
    assert.ok(notes[5].ornaments.slide);
    assert.equal(notes[6].ornaments.lowerCut, true);
    assert.equal(notes[6].ornaments.fall, true);
    assert.equal(notes[7].ornaments.crann, true);

    const again = formatScore({
      title: "Marks",
      meter: "4/4",
      unit: "1/4",
      tempo: "1/4=80",
      key: "D",
      keyInfo: keyInfo,
      bars: bars
    });
    assert.match(again, /"\^@t"/);
    assert.match(again, /\{\//);
    assert.match(again, /!slide!/);
    assert.match(again, /~/);
    assert.match(again, /!roll!/);
    assert.match(again, /"\^@s"/);
    assert.match(again, /"\^@lf"/);
    assert.match(again, /"\^@c"/);
    const retune = abcjs.parseOnly(again)[0];
    const rebars = parseLine(retune, keyInfoFrom(retune));
    const renotes = rebars.reduce(function (all, bar) { return all.concat(bar.notes); }, []);
    assert.equal(renotes.length, 8);
    assert.equal(renotes[0].ornaments.tongue, true);
    assert.ok(renotes[0].ornaments.upperCut);
    assert.equal(renotes[3].ornaments.roll, "long");
    assert.equal(renotes[4].ornaments.roll, "short");
    assert.equal(renotes[7].ornaments.crann, true);
    assert.equal(renotes[2].ornaments.slide, null);
    assert.ok(renotes[2].ornaments.tap);
  });
});
