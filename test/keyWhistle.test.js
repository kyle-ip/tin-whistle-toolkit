import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { chooseWhistleAndKey, snapPitch, keyOf, scaleHas } from "../src/analyze/keyWhistle.js";

function note(midi, start, end) {
  return { midi, start, end };
}

describe("chooseWhistleAndKey", () => {
  it("prefers high-d and D major for a D-whistle scale", () => {
    const notes = [74, 76, 78, 79, 81, 83, 85, 86].map((m, i) => note(m, i * 0.4, i * 0.4 + 0.35));
    const choice = chooseWhistleAndKey(notes);
    assert.equal(choice.whistle.id, "high-d");
    assert.ok(["D", "Dmix", "Bm", "Edor"].includes(choice.key.id));
  });

  it("does not snap C natural to C# in D mixolydian when confident", () => {
    const key = keyOf("Dmix");
    assert.equal(scaleHas(key, 72), true); // C5 natural written relative... sounding C
    // sounding: high D whistle written C natural is midi 72 sounding / 60 written
    const snapped = snapPitch(71.9, key, true);
    assert.equal(snapped, 72);
  });
});

describe("snapPitch", () => {
  it("keeps a clear accidental when scale snap is farther", () => {
    const key = keyOf("D");
    // 73 is C# — in D major; 72 is C natural out of scale
    assert.equal(snapPitch(72.05, key, true), 72);
  });
});
