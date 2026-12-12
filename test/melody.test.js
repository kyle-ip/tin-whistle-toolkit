import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { secondsOf, takePass } from "../src/melody.js";

function note(index, bar, duration, extra) {
  return Object.assign({
    i: index,
    bar: bar,
    duration: duration,
    midi: 62,
    rest: false,
    tieTo: false,
    tieFrom: false
  }, extra || {});
}

describe("beat timing", () => {
  it("turns a quarter note at 60 into one second", () => {
    assert.equal(secondsOf(0.25, 60, 0.25), 1);
    assert.equal(secondsOf(0.5, 60, 0.25), 2);
  });

  it("counts a 6/8 beat as a dotted quarter", () => {
    assert.ok(Math.abs(secondsOf(0.375, 60, 0.375) - 1) < 1e-9);
  });
});

describe("timeline", () => {
  it("gives a rest time and no voice", () => {
    const notes = [
      note(0, 1, 0.25, { rest: true, midi: null }),
      note(1, 1, 0.25, { midi: 64 })
    ];
    const pass = takePass(notes, 0, { bpm: 60, beatLen: 0.25, loop: null });
    assert.equal(pass.events.length, 2);
    assert.equal(pass.events[0].sound, false);
    assert.equal(pass.events[0].rest, true);
    assert.equal(pass.events[0].grid, 1);
    assert.equal(pass.events[1].at, 1);
    assert.equal(pass.events[1].sound, true);
    assert.equal(pass.next, null);
  });

  it("merges a tie into one voice", () => {
    const notes = [
      note(0, 1, 0.25, { tieTo: true, midi: 62 }),
      note(1, 1, 0.25, { tieFrom: true, midi: 62 }),
      note(2, 1, 0.25, { midi: 64 })
    ];
    const pass = takePass(notes, 0, { bpm: 60, beatLen: 0.25, loop: null });
    const sounded = pass.events.filter(function (ev) { return ev.sound; });
    assert.equal(sounded.length, 2);
    assert.equal(sounded[0].hold, 2);
    assert.equal(sounded[0].grid, 1);
    assert.equal(pass.events[1].sound, false);
    assert.equal(pass.events[1].at, 1);
    assert.equal(pass.events[2].at, 2);
    assert.equal(pass.events[2].midi, 64);
  });

  it("returns to the loop start after the lead-in", () => {
    const notes = [
      note(0, 1, 0.25),
      note(1, 2, 0.25, { midi: 64 }),
      note(2, 3, 0.25, { midi: 66 })
    ];
    const loop = { start: 2, end: 2 };
    const first = takePass(notes, 0, { bpm: 60, beatLen: 0.25, loop: loop });
    assert.deepEqual(first.events.map(function (ev) { return ev.bar; }), [1, 2]);
    assert.equal(first.next, 1);
    const again = takePass(notes, first.next, { bpm: 60, beatLen: 0.25, loop: loop });
    assert.deepEqual(again.events.map(function (ev) { return ev.bar; }), [2]);
    assert.equal(again.next, 1);
    const past = takePass(notes, 2, { bpm: 60, beatLen: 0.25, loop: loop });
    assert.deepEqual(past.events.map(function (ev) { return ev.bar; }), [2]);
  });
});
