import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scoreCandidate, rankCandidates, pickVariants } from "../src/analyze/rank.js";

function draft(strategy, meter, quantError, confidence) {
  // quantError is in beats after tempo normalization.
  return { strategy, meter, beatScale: 1, quantError, confidence, fingerCost: 0 };
}

describe("scoreCandidate", () => {
  it("prefers solo when notes do not overlap", () => {
    const solo = scoreCandidate(draft("solo", "4/4", 0.03, 0.8), 0.02);
    const lead = scoreCandidate(draft("lead", "4/4", 0.03, 0.8), 0.02);
    assert.ok(solo > lead);
  });

  it("prefers the lead line when notes overlap", () => {
    const solo = scoreCandidate(draft("solo", "4/4", 0.03, 0.8), 0.75);
    const lead = scoreCandidate(draft("lead", "4/4", 0.03, 0.8), 0.75);
    assert.ok(lead > solo);
  });

  it("penalizes half-speed beat grids enough to need a clear quant win", () => {
    const natural = scoreCandidate({ ...draft("solo", "6/8", 0.06, 0.8), beatScale: 1 }, 0.05);
    const half = scoreCandidate({ ...draft("solo", "6/8", 0.04, 0.8), beatScale: 0.5 }, 0.05);
    assert.ok(natural > half);
  });

  it("prefers the meter that lands closer to the note attacks", () => {
    const tight = scoreCandidate(draft("solo", "6/8", 0.01, 0.8), 0);
    const loose = scoreCandidate(draft("solo", "4/4", 0.12, 0.8), 0);
    assert.ok(tight > loose);
  });
});

describe("pickVariants", () => {
  it("keeps the best of each pitch strategy", () => {
    const ranked = rankCandidates([
      draft("solo", "4/4", 0.02, 0.9),
      draft("solo", "6/8", 0.04, 0.9),
      draft("lead", "4/4", 0.05, 0.7)
    ], 0.05);
    const picked = pickVariants(ranked, 4);
    assert.equal(picked[0].strategy, "solo");
    assert.ok(picked.some((item) => item.strategy === "lead"));
  });
});
