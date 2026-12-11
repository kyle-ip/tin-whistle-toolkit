import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasAccompaniment, pickLead, leadHypotheses, overlapShare } from "../src/analyze/lead.js";

describe("overlapShare", () => {
  it("stays at most 1 when three notes stack", () => {
    const notes = [
      { start: 0, end: 1, midi: 60 },
      { start: 0, end: 1, midi: 64 },
      { start: 0, end: 1, midi: 67 }
    ];
    assert.ok(overlapShare(notes) <= 1);
    assert.ok(overlapShare(notes) >= 0.9);
  });
});

describe("hasAccompaniment", () => {
  it("is false for a monophonic line", () => {
    const notes = [
      { start: 0, end: 0.4, midi: 74 },
      { start: 0.4, end: 0.8, midi: 76 },
      { start: 0.8, end: 1.2, midi: 78 }
    ];
    assert.equal(hasAccompaniment(notes), false);
  });

  it("is true when a drone overlaps the melody", () => {
    const notes = [
      { start: 0, end: 2.0, midi: 50 },
      { start: 0.1, end: 0.4, midi: 74 },
      { start: 0.4, end: 0.8, midi: 76 },
      { start: 0.8, end: 1.2, midi: 78 },
      { start: 1.2, end: 1.6, midi: 79 }
    ];
    assert.equal(hasAccompaniment(notes), true);
  });
});

describe("pickLead", () => {
  it("keeps only the upper melody over a sustained bass", () => {
    const notes = [
      { start: 0, end: 2.0, midi: 50 },
      { start: 0.1, end: 0.45, midi: 74 },
      { start: 0.5, end: 0.85, midi: 76 },
      { start: 0.9, end: 1.25, midi: 78 }
    ];
    const lead = pickLead(notes);
    assert.ok(lead.every((n) => n.midi >= 74));
    assert.equal(lead.length, 3);
  });
});

describe("leadHypotheses", () => {
  it("returns whistle-band and agree modes when chords overlap", () => {
    const poly = [];
    for (let i = 0; i < 4; i++) {
      const start = i * 0.5;
      poly.push({ start, end: start + 0.45, midi: 62, confidence: 0.4 });
      poly.push({ start, end: start + 0.45, midi: 67, confidence: 0.45 });
      poly.push({ start, end: start + 0.45, midi: 74 + i, confidence: 0.8 });
    }
    const mono = poly.filter((n) => n.midi >= 74).map((n) => ({ ...n }));
    const hyps = leadHypotheses(poly, mono);
    assert.ok(hyps.length >= 2);
    assert.ok(hyps.every((h) => h.notes.every((n) => n.midi >= 62)));
    assert.ok(hyps.some((h) => h.mode === "whistle" || h.mode === "agree"));
  });
});
