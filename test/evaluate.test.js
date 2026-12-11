import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { evaluateRanked } from "../src/analyze/evaluate.js";

function cand(extra) {
  return Object.assign({
    strategy: "solo",
    meter: "4/4",
    quantError: 0.04,
    agreement: 0.92,
    fingerCost: 0.1,
    overlap: 0.02,
    quality: 2,
    keyInfo: { key: { id: "D" }, confident: true, margin: 0.2 },
    notes: [
      { midi: 74, start: 0, end: 0.4 },
      { midi: 76, start: 0.4, end: 0.8 },
      { midi: 78, start: 0.8, end: 1.2 },
      { midi: 79, start: 1.2, end: 1.6 }
    ]
  }, extra || {});
}

function axis(review, id) {
  return review.axes.find(function (item) { return item.id === id; });
}

describe("evaluateRanked", () => {
  it("calls a clean solo line stable", () => {
    const review = evaluateRanked([cand()], 0);
    assert.equal(review.verdict, "stable");
    review.axes.forEach(function (item) { assert.equal(item.ok, true, item.id); });
  });

  it("flags a close second meter as a local choice", () => {
    const review = evaluateRanked([
      cand({ meter: "6/8", quality: 2 }),
      cand({ meter: "4/4", quality: 1.95, strategy: "solo" })
    ], 0);
    assert.equal(review.verdict, "local");
    assert.equal(axis(review, "meter").ok, false);
    const meter = review.alts.find(function (item) { return item.axis === "meter"; });
    assert.deepEqual(meter.options, ["4/4"]);
  });

  it("blocks a muddy accompaniment when the trackers disagree", () => {
    const review = evaluateRanked([cand({ overlap: 0.5, agreement: 0.4 })], 0);
    assert.equal(review.verdict, "blocked");
    assert.equal(axis(review, "overlap").ok, false);
    assert.equal(axis(review, "pitch").ok, false);
  });

  it("asks about a short stepwise note that may be an ornament", () => {
    const review = evaluateRanked([cand({
      notes: [
        { midi: 74, start: 0, end: 0.4 },
        { midi: 76, start: 0.4, end: 0.45 },
        { midi: 74, start: 0.45, end: 0.9 },
        { midi: 76, start: 0.9, end: 1.3 }
      ]
    })], 0);
    assert.equal(review.verdict, "ask");
    assert.ok(review.flagged.indexOf(1) >= 0);
    const ornament = review.alts.find(function (item) { return item.note === 1 && item.why === "ornament"; });
    assert.ok(ornament);
    assert.ok(ornament.options.indexOf("roll") >= 0);
  });
});
