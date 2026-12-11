import { reviseDraft } from "../transcribe.js";
import { fingeringFor } from "../fingering.js";

const ORNAMENTS = ["cut", "tap", "roll", "none"];

function cloneNotes(notes) {
  return notes.map(function (note) {
    return {
      pitch: note.pitch,
      start: note.start,
      end: note.end,
      alt: note.alt == null ? null : note.alt,
      unsure: !!note.unsure,
      suspect: !!note.suspect,
      locked: !!note.locked,
      prob: note.prob || 0,
      roll: !!note.roll,
      graces: (note.graces || []).map(function (grace) {
        return { midi: grace.midi, type: grace.type || "cut" };
      }),
      slideFrom: note.slideFrom == null ? null : note.slideFrom
    };
  });
}

function sheetMidi(tune, index) {
  const tokens = tune.draft.tokens || [];
  const token = tokens.find(function (item) { return item.note === index && item.midi != null; });
  if (token) return token.midi;
  const note = tune.draft.notes[index];
  return Math.round(note.pitch + (tune.draft.octave || 0) * 12);
}

function slotsOf(tune, index) {
  const tokens = tune.draft.tokens || [];
  const sum = tokens.reduce(function (acc, token) {
    return token.note === index ? acc + token.slots : acc;
  }, 0);
  return sum || 1;
}

function hypotheses(tune, index) {
  const values = [sheetMidi(tune, index)];
  const alts = tune.draft.review && tune.draft.review.alts || [];
  alts.forEach(function (alt) {
    if (alt.note !== index || !Array.isArray(alt.options)) return;
    alt.options.forEach(function (option) {
      if (typeof option === "number" && Number.isFinite(option)) values.push(Math.round(option));
    });
  });
  return values;
}

function nearHypothesis(tune, index, midi) {
  return hypotheses(tune, index).some(function (value) {
    return Math.abs(value - midi) <= 2;
  });
}

function axisOk(tune, id) {
  const axes = tune.draft.review && tune.draft.review.axes || [];
  const axis = axes.find(function (item) { return item.id === id; });
  return !axis || !!axis.ok;
}

function altOptions(tune, axis) {
  const alts = tune.draft.review && tune.draft.review.alts || [];
  const found = alts.find(function (item) { return item.axis === axis; });
  return found && Array.isArray(found.options) ? found.options : [];
}

function sent(tune) {
  const review = tune.draft.review || {};
  return new Set(review.sentNotes || review.flagged || []);
}

function reject(list, op, reason) {
  list.push({ op: op, reason: reason });
}

/**
 * Drop illegal ops. The returned plan is safe to apply in one step.
 */
export function preparePlan(tune, parsed) {
  const rejected = [];
  const notes = tune.draft && tune.draft.notes || [];
  const allowed = sent(tune);
  const accepted = [];
  const slotNow = notes.map(function (note, index) { return slotsOf(tune, index); });
  const slotSum = slotNow.reduce(function (sum, value) { return sum + value; }, 0);
  let nextSum = slotSum;
  const alive = notes.map(function () { return true; });

  (parsed.plan && parsed.plan.ops || []).forEach(function (op) {
    if (!op || typeof op.op !== "string") {
      reject(rejected, op, "bad-op");
      return;
    }
    if (op.op === "setMeter") {
      const options = altOptions(tune, "meter").map(String);
      if (axisOk(tune, "meter") || options.indexOf(String(op.meter)) < 0) {
        reject(rejected, op, "meter-locked");
        return;
      }
      accepted.push({ op: "setMeter", meter: String(op.meter) });
      return;
    }
    if (op.op === "setKey") {
      const options = altOptions(tune, "key").map(String);
      if (options.indexOf(String(op.key)) < 0) {
        reject(rejected, op, "key-locked");
        return;
      }
      accepted.push({ op: "setKey", key: String(op.key) });
      return;
    }
    if (op.op === "setOctave") {
      const delta = Number(op.delta);
      const options = altOptions(tune, "octave");
      if (axisOk(tune, "finger") || options.indexOf(delta) < 0 || (delta !== -1 && delta !== 0 && delta !== 1)) {
        reject(rejected, op, "octave-locked");
        return;
      }
      accepted.push({ op: "setOctave", delta: delta });
      return;
    }
    const index = op.note;
    if (!Number.isInteger(index) || index < 0 || index >= notes.length) {
      reject(rejected, op, "bad-index");
      return;
    }
    if (!allowed.has(index) || !alive[index]) {
      reject(rejected, op, "not-flagged");
      return;
    }
    if (op.op === "setPitch") {
      const midi = Math.round(Number(op.midi));
      if (!Number.isFinite(midi) || !nearHypothesis(tune, index, midi)) {
        reject(rejected, op, "pitch-far");
        return;
      }
      const info = fingeringFor(midi, tune.bell || tune.draft.whistleBell || 62, {});
      if (!info.playable) {
        reject(rejected, op, "unplayable");
        return;
      }
      accepted.push({ op: "setPitch", note: index, midi: midi });
      return;
    }
    if (op.op === "setDuration") {
      const slots = Math.round(Number(op.slots));
      if (!Number.isFinite(slots) || slots < 1) {
        reject(rejected, op, "duration");
        return;
      }
      const current = slotNow[index];
      const proposed = nextSum - current + slots;
      if (slotSum > 0 && (proposed < slotSum * 0.6 || proposed > slotSum * 1.6)) {
        reject(rejected, op, "duration");
        return;
      }
      slotNow[index] = slots;
      nextSum = proposed;
      accepted.push({ op: "setDuration", note: index, slots: slots });
      return;
    }
    if (op.op === "drop" || (op.op === "markOrnament" && (op.kind === "cut" || op.kind === "tap"))) {
      const survivors = alive.filter(Boolean).length;
      if (survivors <= 1) {
        reject(rejected, op, "duration");
        return;
      }
      if (op.op === "markOrnament") {
        let later = false;
        for (let i = index + 1; i < alive.length; i++) if (alive[i]) later = true;
        if (!later) {
          reject(rejected, op, "no-next");
          return;
        }
      }
      alive[index] = false;
      if (op.op === "drop") accepted.push({ op: "drop", note: index });
      else accepted.push({ op: "markOrnament", note: index, kind: op.kind });
      return;
    }
    if (op.op === "markOrnament") {
      if (ORNAMENTS.indexOf(op.kind) < 0) {
        reject(rejected, op, "bad-op");
        return;
      }
      accepted.push({ op: "markOrnament", note: index, kind: op.kind });
      return;
    }
    reject(rejected, op, "bad-op");
  });

  return {
    verdict: parsed.verdict,
    summary: parsed.summary,
    findings: parsed.findings || [],
    ops: accepted,
    rejected: rejected,
    applicable: parsed.verdict === "revise" && accepted.length > 0
  };
}

export function applyPrepared(tune, prepared) {
  const work = cloneNotes(tune.draft.notes);
  const alive = work.map(function () { return true; });
  const octave = tune.draft.octave || 0;
  let meter = null;
  let key = null;
  let octaveDelta = 0;
  const slotNow = tune.draft.notes.map(function (note, index) { return slotsOf(tune, index); });

  prepared.ops.forEach(function (op) {
    if (op.op === "setMeter") meter = op.meter;
    else if (op.op === "setKey") key = op.key;
    else if (op.op === "setOctave") octaveDelta = op.delta;
    else if (op.op === "setPitch") {
      work[op.note].pitch = op.midi - octave * 12;
      work[op.note].locked = true;
      work[op.note].unsure = false;
      work[op.note].suspect = false;
    } else if (op.op === "setDuration") {
      const note = work[op.note];
      const current = Math.max(1, slotNow[op.note]);
      const dur = Math.max(0.03, note.end - note.start);
      note.end = note.start + dur * (op.slots / current);
      slotNow[op.note] = op.slots;
      note.locked = true;
    } else if (op.op === "drop") {
      alive[op.note] = false;
    } else if (op.op === "markOrnament") {
      const note = work[op.note];
      if (op.kind === "none") {
        note.roll = false;
        note.graces = [];
        note.slideFrom = null;
      } else if (op.kind === "roll") {
        note.roll = true;
      } else if (op.kind === "cut" || op.kind === "tap") {
        alive[op.note] = false;
      }
      note.locked = true;
      note.unsure = false;
    }
  });

  prepared.ops.forEach(function (op) {
    if (op.op !== "markOrnament" || (op.kind !== "cut" && op.kind !== "tap")) return;
    let target = -1;
    for (let i = op.note + 1; i < alive.length; i++) {
      if (alive[i]) {
        target = i;
        break;
      }
    }
    if (target < 0) {
      alive[op.note] = true;
      return;
    }
    const midi = Math.round(work[op.note].pitch + octave * 12);
    work[target].graces = (work[target].graces || []).concat([{ midi: midi, type: op.kind }]);
  });

  const notes = work.filter(function (note, index) { return alive[index]; });
  const change = { notes: notes };
  if (meter) change.meter = meter;
  if (key) change.key = key;
  if (octaveDelta) change.octaveDelta = octaveDelta;
  return reviseDraft(tune, change);
}
