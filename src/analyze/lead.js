/* Pick monophonic lead lines from overlapping note events. */

const OVERLAP_SHARE = 0.18;
const WHISTLE_LO = 67; // ~G4
const WHISTLE_HI = 98; // ~D7

function overlap(a, b) {
  const start = Math.max(a.start, b.start);
  const end = Math.min(a.end, b.end);
  return Math.max(0, end - start);
}

/**
 * Fraction of the timeline where two or more notes sound at once.
 * Capped at 1 — pairwise sums used to go above 1 on chords.
 */
export function overlapShare(notes) {
  if (!notes.length) return 0;
  const t0 = Math.min(...notes.map((n) => n.start));
  const t1 = Math.max(...notes.map((n) => n.end));
  const span = t1 - t0;
  if (span <= 0) return 0;
  const edges = [];
  notes.forEach((note) => {
    edges.push({ t: note.start, d: 1 });
    edges.push({ t: note.end, d: -1 });
  });
  edges.sort((a, b) => a.t - b.t || b.d - a.d);
  let active = 0;
  let covered = 0;
  let last = t0;
  edges.forEach((edge) => {
    if (active >= 2 && edge.t > last) covered += edge.t - last;
    active += edge.d;
    last = edge.t;
  });
  return Math.max(0, Math.min(1, covered / span));
}

/** True when overlapping note pairs cover enough of the timeline to treat as accompanied. */
export function hasAccompaniment(notes, share = OVERLAP_SHARE) {
  return overlapShare(notes) >= share;
}

/**
 * Keep the uppermost short/melodic notes; drop low sustained pads that overlap them.
 */
export function pickLead(notes) {
  return pickLeadByMode(notes, "highest");
}

/**
 * Several lead hypotheses from the same polyphonic note list.
 * modes: highest | whistle | stable | agree
 * agree uses optional monoNotes (pYIN) to keep pitches whose chroma match.
 */
export function leadHypotheses(polyNotes, monoNotes) {
  if (!polyNotes.length) return [];
  if (!hasAccompaniment(polyNotes)) {
    return [{ mode: "highest", notes: mergeSamePitch(polyNotes.map(cloneNote)) }];
  }
  const modes = ["highest", "whistle", "stable"];
  if (monoNotes && monoNotes.length) modes.push("agree");
  const out = [];
  modes.forEach((mode) => {
    const notes = pickLeadByMode(polyNotes, mode, monoNotes);
    if (!notes.length) return;
    out.push({ mode, notes: smoothOctaves(notes) });
  });
  return out.length ? out : [{ mode: "highest", notes: smoothOctaves(pickLeadByMode(polyNotes, "highest")) }];
}

function pickLeadByMode(notes, mode, monoNotes) {
  if (!notes.length) return [];
  const sorted = notes.slice().sort((a, b) => a.start - b.start || b.midi - a.midi);
  if (!hasAccompaniment(sorted)) {
    return mergeSamePitch(sorted.map(cloneNote));
  }

  const kept = [];
  sorted.forEach((note) => {
    const dur = note.end - note.start;
    const overlappers = sorted.filter((other) => other !== note && overlap(note, other) > 0.02);
    if (!overlappers.length) {
      if (mode !== "whistle" || inWhistleBand(note.midi)) kept.push(cloneNote(note));
      return;
    }

    if (mode === "whistle") {
      if (!inWhistleBand(note.midi)) return;
      const bandPeers = overlappers.filter((o) => inWhistleBand(o.midi));
      if (bandPeers.some((o) => o.midi > note.midi + 0.5 && (o.confidence || 0) >= (note.confidence || 0) - 0.05)) {
        return;
      }
      kept.push(cloneNote(note));
      return;
    }

    if (mode === "stable") {
      const conf = note.confidence == null ? 0.5 : note.confidence;
      const better = overlappers.some((o) => {
        const oc = o.confidence == null ? 0.5 : o.confidence;
        return oc > conf + 0.08 || (Math.abs(oc - conf) < 0.05 && o.midi > note.midi + 0.5);
      });
      if (better && note.midi < medianMidi(overlappers.concat([note]))) return;
      if (dur > 1.4 && overlappers.some((o) => o.midi > note.midi + 2 && (o.end - o.start) < dur * 0.7)) return;
      kept.push(cloneNote(note));
      return;
    }

    if (mode === "agree") {
      if (!agreesWithMono(note, monoNotes)) {
        const peer = overlappers.find((o) => agreesWithMono(o, monoNotes));
        if (peer) return;
      }
      const higherAgree = overlappers.some((o) => o.midi > note.midi + 0.5 && agreesWithMono(o, monoNotes));
      if (higherAgree) return;
      kept.push(cloneNote(note));
      return;
    }

    // highest (default): drop clear pads; avoid keeping both chord tones in-band.
    const higher = overlappers.some((other) => other.midi > note.midi + 0.5);
    const longLow = dur > 0.9 && overlappers.some((other) => {
      const oDur = other.end - other.start;
      return other.midi > note.midi + 2 && oDur < dur * 0.7;
    });
    if (higher && (longLow || note.midi + 5 < medianMidi(overlappers))) return;
    if (higher && dur > 1.2) return;
    // Same-register chord: keep only the top short-ish note.
    if (higher && Math.abs(note.midi - medianMidi(overlappers)) < 5) return;
    kept.push(cloneNote(note));
  });

  return mergeSamePitch(kept);
}

/** Fold isolated octave leaps toward the running median register. */
function smoothOctaves(notes) {
  if (notes.length < 3) return notes;
  const out = notes.map(cloneNote);
  for (let i = 1; i < out.length - 1; i++) {
    const prev = out[i - 1].midi;
    const next = out[i + 1].midi;
    const cur = out[i].midi;
    const mid = (prev + next) / 2;
    if (Math.abs(cur - mid) > 10) {
      const down = cur - 12;
      const up = cur + 12;
      const best = [cur, down, up].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid))[0];
      if (best !== cur && Math.abs(best - mid) + 4 < Math.abs(cur - mid)) out[i].midi = best;
    }
  }
  return out;
}

function inWhistleBand(midi) {
  return midi >= WHISTLE_LO && midi <= WHISTLE_HI;
}

function agreesWithMono(note, monoNotes) {
  if (!monoNotes || !monoNotes.length) return false;
  const mid = (note.start + note.end) / 2;
  let best = null;
  monoNotes.forEach((m) => {
    if (mid < m.start - 0.04 || mid > m.end + 0.04) return;
    const ov = overlap(note, m);
    if (!best || ov > best.ov) best = { note: m, ov };
  });
  if (!best || best.ov < 0.02) return false;
  const a = ((Math.round(note.midi) % 12) + 12) % 12;
  const b = ((Math.round(best.note.midi) % 12) + 12) % 12;
  return a === b;
}

function medianMidi(notes) {
  const vals = notes.map((n) => n.midi).sort((a, b) => a - b);
  return vals[Math.floor(vals.length / 2)];
}

function cloneNote(note) {
  return {
    start: note.start,
    end: note.end,
    midi: note.midi,
    confidence: note.confidence == null ? 1 : note.confidence,
    bend: note.bend || null
  };
}

function mergeSamePitch(notes) {
  const out = [];
  notes.forEach((note) => {
    const prev = out[out.length - 1];
    if (prev && Math.round(prev.midi) === Math.round(note.midi) && note.start - prev.end < 0.04) {
      prev.end = Math.max(prev.end, note.end);
      prev.confidence = Math.max(prev.confidence, note.confidence);
      return;
    }
    out.push(note);
  });
  return out;
}

/** Pitch-class agreement share between two monophonic lines. */
export function chromaAgreement(a, b) {
  if (!a.length || !b.length) return 0;
  let hits = 0;
  let octHits = 0;
  let n = 0;
  a.forEach((note) => {
    const mid = (note.start + note.end) / 2;
    const peer = b.find((other) => mid >= other.start - 0.03 && mid <= other.end + 0.03);
    if (!peer) return;
    n += 1;
    const pa = ((Math.round(note.midi) % 12) + 12) % 12;
    const pb = ((Math.round(peer.midi) % 12) + 12) % 12;
    if (pa === pb) {
      hits += 1;
      if (Math.abs(Math.round(note.midi) - Math.round(peer.midi)) <= 1) octHits += 1;
    }
  });
  if (!n) return 0;
  // Prefer same chroma; bonus when octave also matches.
  return hits / n * 0.7 + octHits / n * 0.3;
}

/** Mean leap penalty — large jumps look like mixed voices. */
export function jumpCost(notes) {
  if (!notes || notes.length < 2) return 0;
  let sum = 0;
  for (let i = 1; i < notes.length; i++) {
    const jump = Math.abs(Math.round(notes[i].midi) - Math.round(notes[i - 1].midi));
    if (jump > 14) sum += 1.2;
    else if (jump > 9) sum += 0.45;
    else if (jump > 7) sum += 0.12;
  }
  return sum / (notes.length - 1);
}

export { OVERLAP_SHARE };
