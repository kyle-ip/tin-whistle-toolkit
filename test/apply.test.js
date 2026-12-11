import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { reviseDraft } from "../src/transcribe.js";
import { buildPayload, parseLlmResponse } from "../src/llm/prompt.js";
import { preparePlan, applyPrepared } from "../src/llm/apply.js";

function grid() {
  return {
    beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4],
    slotsPerBeat: 4,
    slotsPerBar: 16,
    offsetBeats: 0,
    period: 0.5,
    info: { beats: 4, beatLen: 0.25, compound: false, meter: "4/4" }
  };
}

function packaged(notes, review) {
  const tune = reviseDraft({
    id: "draft-test",
    key: "D",
    meter: "4/4",
    bell: 62,
    draft: {
      notes: notes,
      whistleId: "high-d",
      whistleBell: 62,
      phase: 0,
      octave: 0,
      confident: true,
      grid: grid(),
      review: review
    }
  }, {});
  tune.bell = 62;
  return tune;
}

const QUARTERS = [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) {
  return { pitch: 62 + (i % 4) * 2, start: i * 0.5, end: (i + 1) * 0.5, prob: 1 };
});

function review(extra) {
  return Object.assign({
    verdict: "ask",
    axes: [
      { id: "pitch", ok: true },
      { id: "rhythm", ok: true },
      { id: "meter", ok: false },
      { id: "finger", ok: true },
      { id: "marks", ok: true },
      { id: "overlap", ok: true }
    ],
    flagged: [0],
    sentNotes: [0],
    omitted: 0,
    alts: [
      { axis: "meter", options: ["6/8"] },
      { note: 0, options: [62, 64], why: "tracker" },
      { note: 0, options: ["roll", "none"], why: "ornament" }
    ]
  }, extra || {});
}

describe("notation", () => {
  it("writes a roll into the ABC", () => {
    const notes = QUARTERS.map(function (note) { return Object.assign({}, note); });
    notes[0].roll = true;
    const tune = packaged(notes, review());
    const abc = tune.lines.map(function (line) { return line.abc; }).join(" ");
    assert.match(abc, /~D/);
  });
});

describe("llm contract", () => {
  it("sends the score, the note table, the review, and the alternatives", () => {
    const tune = packaged(QUARTERS, review());
    const payload = buildPayload(tune, "en");
    assert.match(payload.score, /^X:1\nM:4\/4\n/);
    assert.equal(payload.notes[0][0], 0);
    assert.equal(payload.notes[0][3], 62);
    assert.equal(payload.review.verdict, "ask");
    assert.equal(payload.review.flagged[0], 0);
    assert.ok(payload.alts.some(function (alt) { return alt.axis === "meter"; }));
  });

  it("rejects prose and a keep verdict that still edits", () => {
    assert.throws(function () { parseLlmResponse("please fix the jig"); }, /parse/);
    assert.throws(function () {
      parseLlmResponse(JSON.stringify({
        verdict: "keep",
        summary: "Fine.",
        findings: [],
        plan: { ops: [{ op: "drop", note: 0 }] }
      }));
    }, /shape/);
  });
});

describe("applyPrepared", () => {
  it("changes the meter and marks a roll in one step", () => {
    const tune = packaged(QUARTERS, review());
    const parsed = parseLlmResponse(JSON.stringify({
      verdict: "revise",
      summary: "The bar feels like a jig, and the first note is a roll.",
      findings: [
        { axis: "meter", status: "fix", detail: "6/8 fits the pairs." },
        { axis: "ornament", status: "fix", detail: "Roll the opening D." }
      ],
      plan: {
        ops: [
          { op: "setMeter", meter: "6/8" },
          { op: "markOrnament", note: 0, kind: "roll" }
        ]
      }
    }));
    const prepared = preparePlan(tune, parsed);
    assert.equal(prepared.applicable, true);
    assert.equal(prepared.rejected.length, 0);
    const next = applyPrepared(tune, prepared);
    assert.equal(next.meter, "6/8");
    const abc = next.lines.map(function (line) { return line.abc; }).join(" ");
    assert.match(abc, /~D/);
    assert.equal(tune.meter, "4/4");
  });

  it("drops a pitch the trackers did not hear", () => {
    const tune = packaged(QUARTERS, review());
    const parsed = parseLlmResponse(JSON.stringify({
      verdict: "revise",
      summary: "No.",
      findings: [],
      plan: { ops: [{ op: "setPitch", note: 0, midi: 80 }] }
    }));
    const prepared = preparePlan(tune, parsed);
    assert.equal(prepared.applicable, false);
    assert.equal(prepared.rejected[0].reason, "pitch-far");
    assert.equal(tune.draft.notes[0].pitch, 62);
  });

  it("drops an edit to a note the review did not name", () => {
    const tune = packaged(QUARTERS, review());
    const parsed = parseLlmResponse(JSON.stringify({
      verdict: "revise",
      summary: "No.",
      findings: [],
      plan: { ops: [{ op: "drop", note: 3 }] }
    }));
    const prepared = preparePlan(tune, parsed);
    assert.equal(prepared.applicable, false);
    assert.equal(prepared.rejected[0].reason, "not-flagged");
  });
});
