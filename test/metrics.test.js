import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  melodyMetrics,
  noteMetrics,
  beatMetrics,
  beatMetricsTempoOctave,
  pitchSequenceAccuracy
} from "./metrics.js";

describe("melodyMetrics", () => {
  it("scores identical tracks as perfect", () => {
    const times = [0, 0.01, 0.02, 0.03];
    const midis = [62, 64, null, 67];
    const m = melodyMetrics({ times, midis }, { times, midis });
    assert.equal(m.rawPitchAccuracy, 1);
    assert.equal(m.chromaAccuracy, 1);
    assert.equal(m.voicingRecall, 1);
    assert.equal(m.voicingFalseAlarm, 0);
  });

  it("fails raw pitch but passes chroma across an octave", () => {
    const times = [0, 0.01, 0.02];
    const ref = { times, midis: [62, 64, 67] };
    const est = { times, midis: [74, 76, 79] };
    const m = melodyMetrics(ref, est);
    assert.equal(m.rawPitchAccuracy, 0);
    assert.equal(m.chromaAccuracy, 1);
  });
});

describe("noteMetrics", () => {
  const ref = [
    { start: 0.0, end: 0.4, midi: 62 },
    { start: 0.5, end: 0.9, midi: 64 },
    { start: 1.0, end: 1.4, midi: 67 }
  ];

  it("scores an exact match as F1 = 1", () => {
    const m = noteMetrics(ref, ref.map((n) => ({ ...n })));
    assert.equal(m.f1, 1);
    assert.equal(m.tp, 3);
  });

  it("rejects an onset 60 ms late under a 50 ms tolerance", () => {
    const est = [
      { start: 0.06, end: 0.4, midi: 62 },
      { start: 0.5, end: 0.9, midi: 64 },
      { start: 1.0, end: 1.4, midi: 67 }
    ];
    const m = noteMetrics(ref, est);
    assert.equal(m.tp, 2);
    assert.equal(m.fp, 1);
    assert.equal(m.fn, 1);
    assert.ok(Math.abs(m.precision - 2 / 3) < 1e-9);
  });

  it("accepts octave-shifted estimates when asked", () => {
    const est = ref.map((n) => ({ ...n, midi: n.midi + 12 }));
    const plain = noteMetrics(ref, est);
    const oct = noteMetrics(ref, est, { octaveInvariant: true });
    assert.equal(plain.f1, 0);
    assert.equal(oct.f1, 1);
  });
});

describe("beatMetrics", () => {
  it("scores aligned beats as F1 = 1", () => {
    const beats = [0, 0.5, 1, 1.5];
    assert.equal(beatMetrics(beats, beats).f1, 1);
  });

  it("accepts double-tempo estimates under tempo-octave matching", () => {
    const ref = [0, 0.5, 1, 1.5];
    const est = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5];
    const plain = beatMetrics(ref, est);
    const flex = beatMetricsTempoOctave(ref, est);
    assert.ok(plain.f1 < 1);
    assert.equal(flex.f1, 1);
  });
});

describe("pitchSequenceAccuracy", () => {
  it("is 1 for identical chroma sequences", () => {
    assert.equal(pitchSequenceAccuracy([62, 64, 67], [74, 76, 79]), 1);
  });

  it("drops with substitutions", () => {
    assert.ok(pitchSequenceAccuracy([62, 64, 67], [62, 65, 67]) < 1);
  });
});
