import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  quantizeNotes,
  chooseMeter,
  guessMeter,
  estimateSwing,
  quantError,
  tempoFit,
  preferredBeatPeriod,
  downbeatFit,
  bestDownbeatShift
} from "../src/analyze/quantize.js";

describe("quantizeNotes", () => {
  it("places even eighths on a 4/4 grid", () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
    const notes = [];
    for (let i = 0; i < 8; i++) {
      notes.push({ start: i * 0.25, end: i * 0.25 + 0.2, midi: 62 + (i % 4) });
    }
    const grid = quantizeNotes(notes, beats, { meter: "4/4" });
    assert.equal(grid.meter, "4/4");
    assert.equal(grid.events.length, 8);
    assert.equal(grid.events[0].a, 0);
    assert.ok(grid.events.every((e, i) => i === 0 || e.a >= grid.events[i - 1].b));
  });

  it("guesses 6/8 when the median IOI is a third of the beat", () => {
    const beats = [0, 0.6, 1.2, 1.8, 2.4];
    const notes = [];
    for (let i = 0; i < 9; i++) {
      notes.push({ start: i * 0.2, end: i * 0.2 + 0.15, midi: 74 });
    }
    assert.equal(guessMeter(notes, beats), "6/8");
  });

  it("guesses 6/8 for a 9-note jig when the tracker hears the eighth as the beat", () => {
    const beats = [0, 0.4, 0.8, 1.2, 1.6, 2.0];
    const notes = [];
    for (let i = 0; i < 9; i++) {
      notes.push({ start: 0.2 + i * 0.2, end: 0.2 + i * 0.2 + 0.15, midi: 74 });
    }
    assert.equal(guessMeter(notes, beats), "6/8");
  });

  it("guesses 4/4 for an even eight-note reel", () => {
    const beats = [0, 0.4, 0.8, 1.2, 1.6];
    const notes = [];
    for (let i = 0; i < 8; i++) {
      notes.push({ start: i * 0.2, end: i * 0.2 + 0.15, midi: 74 });
    }
    assert.equal(guessMeter(notes, beats), "4/4");
  });

  it("guesses 3/4 when long notes land every three beats", () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    const durs = [0.45, 0.18, 0.18];
    const notes = [];
    for (let i = 0; i < 9; i++) {
      const start = i * 0.5;
      notes.push({ start, end: start + durs[i % 3], midi: 74 });
    }
    assert.equal(guessMeter(notes, beats), "3/4");
  });

  it("guesses 2/4 when accents alternate strong-weak", () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    const notes = [];
    for (let i = 0; i < 8; i++) {
      const start = i * 0.5;
      notes.push({ start, end: start + (i % 2 === 0 ? 0.42 : 0.16), midi: 74 });
    }
    assert.equal(guessMeter(notes, beats), "2/4");
  });
});

describe("chooseMeter", () => {
  it("honors a forced meter", () => {
    const beats = [0, 0.5, 1, 1.5, 2];
    const notes = [
      { start: 0, end: 0.4, midi: 74 },
      { start: 0.5, end: 0.9, midi: 76 }
    ];
    assert.equal(chooseMeter(notes, beats, "3/4"), "3/4");
  });
});

describe("estimateSwing", () => {
  it("is near zero for even eighths", () => {
    const beats = [0, 0.5, 1, 1.5, 2];
    const notes = [];
    for (let i = 0; i < 8; i++) notes.push({ start: i * 0.25, end: i * 0.25 + 0.2, midi: 74 });
    assert.ok(estimateSwing(notes, beats) < 0.2);
  });

  it("rises when long-short pairs dominate", () => {
    const beats = [0, 0.5, 1, 1.5, 2];
    const notes = [];
    let t = 0;
    for (let i = 0; i < 4; i++) {
      notes.push({ start: t, end: t + 0.2, midi: 74 });
      t += 0.33;
      notes.push({ start: t, end: t + 0.12, midi: 76 });
      t += 0.17;
    }
    assert.ok(estimateSwing(notes, beats) > 0.25);
  });
});

describe("quantError", () => {
  it("reports error in beats", () => {
    const beats = [0, 0.5, 1, 1.5, 2];
    const notes = [
      { start: 0, end: 0.4, midi: 74 },
      { start: 0.5, end: 0.9, midi: 76 }
    ];
    const grid = quantizeNotes(notes, beats, { meter: "4/4" });
    const err = quantError(notes, beats, grid);
    assert.ok(err < 0.15);
  });
});

describe("downbeatFit", () => {
  it("scores only the phase it is given", () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    const energies = [1, 0.2, 0.2, 0.2, 1, 0.2, 0.2, 0.2];
    const onBeat = downbeatFit(beats, energies, "4/4", 0);
    const offBeat = downbeatFit(beats, energies, "4/4", 1);
    assert.ok(onBeat > offBeat);
    assert.equal(bestDownbeatShift(beats, energies, "4/4").shift, 0);
  });

  it("rotates the search onto a later strong beat", () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5];
    const energies = [0.2, 1, 0.2, 0.2, 0.2, 1, 0.2, 0.2];
    assert.equal(bestDownbeatShift(beats, energies, "4/4").shift, 1);
  });
});

describe("tempoFit", () => {
  it("prefers a compound beat near three eighths", () => {
    const notes = [];
    for (let i = 0; i < 9; i++) notes.push({ start: 0.2 + i * 0.2, end: 0.35 + i * 0.2, midi: 74 });
    assert.ok(Math.abs(preferredBeatPeriod(notes, "6/8") - 0.6) < 0.05);
    assert.ok(tempoFit(0.6, notes, "6/8") > tempoFit(0.3, notes, "6/8"));
  });
});
