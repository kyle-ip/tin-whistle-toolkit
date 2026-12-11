import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractOrnaments, applyOrnamentFlags, splitGracesFromTrack } from "../src/analyze/ornament.js";

describe("extractOrnaments", () => {
  it("marks a short upper neighbor as a cut", () => {
    const notes = [
      { start: 0.0, end: 0.04, midi: 78 },
      { start: 0.04, end: 0.5, midi: 76 }
    ];
    const { melody, ornaments } = extractOrnaments(notes);
    assert.equal(melody.length, 1);
    assert.equal(Math.round(melody[0].midi), 76);
    assert.equal(ornaments[0].type, "cut");
  });

  it("marks a short lower neighbor as a tap", () => {
    const notes = [
      { start: 0.0, end: 0.04, midi: 74 },
      { start: 0.04, end: 0.5, midi: 76 }
    ];
    const { melody, ornaments } = extractOrnaments(notes);
    assert.equal(melody.length, 1);
    assert.equal(ornaments[0].type, "tap");
  });

  it("folds cut+tap on a long note into a roll", () => {
    const notes = [
      { start: 0.0, end: 0.4, midi: 76 },
      { start: 0.4, end: 0.44, midi: 78 },
      { start: 0.44, end: 0.48, midi: 74 },
      { start: 0.48, end: 0.9, midi: 76 }
    ];
    const { melody, ornaments } = extractOrnaments(notes);
    assert.equal(melody.length, 1);
    assert.equal(Math.round(melody[0].midi), 76);
    assert.ok(ornaments.some((o) => o.type === "roll"));
  });

  it("attaches ornament flags for drafting", () => {
    const notes = [
      { start: 0.0, end: 0.04, midi: 78 },
      { start: 0.04, end: 0.5, midi: 76 }
    ];
    const { melody, ornaments } = extractOrnaments(notes);
    const flagged = applyOrnamentFlags(melody, ornaments);
    assert.equal(flagged[0].graces.length, 1);
    assert.equal(flagged[0].graces[0].type, "cut");
  });

  it("splits a mid-note cut from a frame track", () => {
    const note = { start: 0, end: 0.5, midi: 76, confidence: 0.9 };
    const hop = 0.01;
    const times = [];
    const f0 = [];
    const voiced = [];
    for (let i = 0; i < 50; i++) {
      times.push(i * hop);
      const t = i * hop;
      const midi = t >= 0.2 && t < 0.24 ? 78 : 76;
      f0.push(440 * Math.pow(2, (midi - 69) / 12));
      voiced.push(1);
    }
    const split = splitGracesFromTrack([note], { times, f0, voiced });
    assert.ok(split.length >= 3);
    assert.ok(split.some((n) => Math.round(n.midi) === 78));
  });
});
