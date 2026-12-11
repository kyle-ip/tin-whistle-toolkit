/* Reference-free review of a finished draft. No audio, no model. */

const PITCH_OK = 0.75;
const QUANT_OK = 0.12;
const METER_GAP = 0.08;
const FINGER_OK = 0.45;
const MARK_OK = 0.15;
const MARK_BLOCK = 0.35;
const SUSPECT_BLOCK = 0.2;
const OVERLAP_MUD = 0.35;
const AGREE_MUD = 0.6;
const ORNAMENT_SEC = 0.09;
const SEND_CAP = 12;

const KEY_PAIRS = {
  D: "Ador",
  Ador: "D",
  G: "Em",
  Em: "G",
  C: "Am",
  Am: "C",
  A: "Bm",
  Bm: "D",
  Dmix: "G",
  Gmix: "Ddor",
  Ddor: "Gmix",
  Edor: "D",
  Amix: "D"
};

function keyIdOf(candidate) {
  const info = candidate.keyInfo || {};
  if (info.key && typeof info.key === "object" && info.key.id) return info.key.id;
  if (typeof info.key === "string") return info.key;
  return null;
}

function noteCount(candidate) {
  return candidate.notes ? candidate.notes.length : 0;
}

function ratio(candidate, pred) {
  const notes = candidate.notes || [];
  if (!notes.length) return 0;
  let n = 0;
  notes.forEach(function (note) {
    if (pred(note)) n += 1;
  });
  return n / notes.length;
}

function isOrnamentCandidate(notes, index) {
  const note = notes[index];
  if (!note || note.suspect) return false;
  const dur = note.end - note.start;
  if (!(dur > 0 && dur < ORNAMENT_SEC)) return false;
  if (note.roll) return false;
  if (note.graces && note.graces.length) return false;
  function stepFrom(other) {
    if (!other) return false;
    const gap = Math.abs(Math.round(other.midi) - Math.round(note.midi));
    return gap >= 1 && gap <= 2;
  }
  return stepFrom(notes[index - 1]) || stepFrom(notes[index + 1]);
}

function pitchAt(notes, time) {
  if (!notes) return null;
  for (let i = 0; i < notes.length; i++) {
    const note = notes[i];
    if (time >= note.start - 0.03 && time <= note.end + 0.03) return note;
  }
  return null;
}

/**
 * Review ranked candidates, treating `index` as the draft on screen.
 * Returns axes, a verdict, and the local alternatives an editor may use.
 */
export function evaluateRanked(ranked, index) {
  const list = ranked || [];
  const winner = list[index] || list[0];
  if (!winner) {
    return {
      verdict: "blocked",
      axes: [],
      flagged: [],
      sentNotes: [],
      omitted: 0,
      alts: []
    };
  }

  const notes = winner.notes || [];
  const agreement = winner.agreement == null ? null : winner.agreement;
  const quant = winner.quantError == null ? 0.08 : winner.quantError;
  const finger = winner.fingerCost || 0;
  const overlap = winner.overlap || 0;
  const unsureRatio = ratio(winner, function (note) { return note.unsure || note.suspect; });
  const suspectRatio = ratio(winner, function (note) { return note.suspect; });

  const others = list.filter(function (item) { return item && item.meter !== winner.meter; });
  others.sort(function (a, b) { return (b.quality || 0) - (a.quality || 0); });
  const bestOther = others[0] || null;
  const gap = bestOther ? (winner.quality || 0) - (bestOther.quality || 0) : null;
  const closeMeters = [];
  others.forEach(function (item) {
    if ((winner.quality || 0) - (item.quality || 0) < METER_GAP && closeMeters.indexOf(item.meter) < 0) {
      closeMeters.push(item.meter);
    }
  });

  const pitchOk = agreement == null ? overlap <= 0.2 : agreement >= PITCH_OK;
  const rhythmOk = quant < QUANT_OK;
  const meterOk = !bestOther || gap >= METER_GAP;
  const fingerOk = finger <= FINGER_OK;
  const marksOk = unsureRatio <= MARK_OK;
  const keyId = keyIdOf(winner);
  const keyUnsure = !!(winner.keyInfo && winner.keyInfo.confident === false && keyId && KEY_PAIRS[keyId]);
  const ornamentIndexes = [];
  notes.forEach(function (note, i) {
    if (isOrnamentCandidate(notes, i)) ornamentIndexes.push(i);
  });

  const muddy = overlap > OVERLAP_MUD && (agreement == null || agreement < AGREE_MUD);
  const blocked = muddy || suspectRatio > SUSPECT_BLOCK || unsureRatio > MARK_BLOCK;

  const axes = [
    {
      id: "pitch",
      ok: pitchOk,
      value: agreement == null ? null : round3(agreement),
      reason: pitchOk ? "pitchOk" : "pitchUnsure"
    },
    {
      id: "rhythm",
      ok: rhythmOk,
      value: round3(quant),
      reason: rhythmOk ? "rhythmOk" : (quant > 0.25 ? "rhythmBad" : "rhythmMid")
    },
    {
      id: "meter",
      ok: meterOk,
      value: gap == null ? null : round3(gap),
      reason: meterOk ? "meterOk" : "meterClose"
    },
    {
      id: "finger",
      ok: fingerOk,
      value: round3(finger),
      reason: fingerOk ? "fingerOk" : "fingerHard"
    },
    {
      id: "marks",
      ok: marksOk,
      value: round3(unsureRatio),
      reason: marksOk ? "marksOk" : "marksMany"
    },
    {
      id: "overlap",
      ok: !muddy,
      value: round3(overlap),
      reason: muddy ? "overlapMud" : "overlapOk"
    }
  ];

  const flagged = [];
  function flag(i) {
    if (i >= 0 && i < notes.length && flagged.indexOf(i) < 0) flagged.push(i);
  }
  notes.forEach(function (note, i) {
    if (note.unsure || note.suspect) flag(i);
  });
  ornamentIndexes.forEach(flag);

  const other = list.find(function (item) {
    return item && item !== winner && item.strategy && item.strategy !== winner.strategy && noteCount(item);
  });
  const alts = [];
  if (!meterOk && closeMeters.length) alts.push({ axis: "meter", options: closeMeters.slice() });
  if (keyUnsure) alts.push({ axis: "key", options: [KEY_PAIRS[keyId]] });
  if (!fingerOk) alts.push({ axis: "octave", options: [-1, 1] });

  flagged.forEach(function (i) {
    const note = notes[i];
    const mid = (note.start + note.end) / 2;
    const options = [Math.round(note.midi)];
    if (other) {
      const peer = pitchAt(other.notes, mid);
      if (peer && Math.round(peer.midi) !== options[0]) options.push(Math.round(peer.midi));
    }
    if (ornamentIndexes.indexOf(i) >= 0) {
      alts.push({ note: i, options: ["cut", "tap", "roll", "none"], why: "ornament" });
    }
    if (options.length > 1 || note.unsure || note.suspect) {
      alts.push({ note: i, options: options, why: other && options.length > 1 ? "tracker" : "unsure" });
    }
  });

  let verdict = "stable";
  if (blocked) verdict = "blocked";
  else {
    const problems = [];
    if (!pitchOk) problems.push("pitch");
    if (!rhythmOk) problems.push("rhythm");
    if (!meterOk) problems.push("meter");
    if (!fingerOk) problems.push("octave");
    if (!marksOk) problems.push("marks");
    if (ornamentIndexes.length) problems.push("ornament");
    if (keyUnsure) problems.push("key");
    const localKinds = { meter: true, octave: true };
    if (!meterOk) localKinds.rhythm = true;
    if (!problems.length) verdict = "stable";
    else if (problems.every(function (item) { return localKinds[item]; })) verdict = "local";
    else verdict = "ask";
  }

  const sentNotes = flagged.slice(0, SEND_CAP);
  return {
    verdict: verdict,
    axes: axes,
    flagged: flagged,
    sentNotes: sentNotes,
    omitted: Math.max(0, flagged.length - sentNotes.length),
    alts: alts
  };
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}
