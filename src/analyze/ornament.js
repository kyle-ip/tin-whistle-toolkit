/* Extract Irish whistle ornaments from monophonic notes and pYIN frames. */

const CUT_MAX = 0.055;
const GRACE_MAX = 0.07;
const FRAME_GRACE_MIN = 0.028;
const FRAME_GRACE_MAX = 0.06;

/**
 * Split melodic notes from cuts, taps, rolls, and slides.
 * notes: { start, end, midi, bend? }[]
 * returns { melody, ornaments } where ornaments attach to melody indices.
 */
export function extractOrnaments(notes, opts = {}) {
  const cutMax = opts.cutMax == null ? CUT_MAX : opts.cutMax;
  const graceMax = opts.graceMax == null ? GRACE_MAX : opts.graceMax;
  const list = notes.slice().sort((a, b) => a.start - b.start).map((n) => ({
    start: n.start,
    end: n.end,
    midi: n.midi,
    bend: n.bend || null,
    confidence: n.confidence == null ? 1 : n.confidence
  }));

  const melody = [];
  const ornaments = [];
  let i = 0;
  while (i < list.length) {
    const note = list[i];
    const dur = note.end - note.start;
    const prev = melody[melody.length - 1];
    const next = list[i + 1];
    const next2 = list[i + 2];

    if (note.bend && Math.abs(note.bend) >= 1) {
      melody.push({
        start: note.start,
        end: note.end,
        midi: note.midi,
        confidence: note.confidence,
        slideFrom: note.midi - note.bend
      });
      i += 1;
      continue;
    }

    // Roll: long (or previous) + short upper + short lower + same pitch continues.
    if (
      next && next2 &&
      dur <= graceMax &&
      (next.end - next.start) <= graceMax &&
      prev &&
      Math.round(prev.midi) === Math.round(next2.midi) &&
      (Math.round(note.midi) - Math.round(prev.midi) === 2 || Math.round(note.midi) - Math.round(prev.midi) === 1) &&
      (Math.round(next.midi) - Math.round(prev.midi) === -2 || Math.round(next.midi) - Math.round(prev.midi) === -1)
    ) {
      ornaments.push({
        type: "roll",
        at: melody.length - 1,
        midi: Math.round(note.midi),
        tapMidi: Math.round(next.midi),
        start: note.start,
        end: next.end
      });
      prev.end = Math.max(prev.end, next2.end);
      i += 3;
      continue;
    }

    // Cut/tap interrupting a held pitch, before the leading-grace rule,
    // so the two halves of the held note are joined back together.
    const neighborScale = Math.max(
      prev ? prev.end - prev.start : 0,
      next ? next.end - next.start : 0
    );
    const smearedGrace = neighborScale > 0 && dur <= Math.min(0.22, neighborScale * 0.45) && dur >= 0.03;
    const nextDur = next ? next.end - next.start : 0;
    const graceBeforeReturn = !!(
      next2 && next &&
      Math.round(next2.midi) === Math.round(note.midi) &&
      nextDur <= Math.max(graceMax, 0.05)
    );
    if (!graceBeforeReturn && (dur <= graceMax || smearedGrace) && prev && next && Math.round(prev.midi) === Math.round(next.midi)) {
      const interval = Math.round(note.midi) - Math.round(prev.midi);
      if (interval === 2 || interval === 1) {
        ornaments.push({ type: "cut", at: melody.length - 1, midi: Math.round(note.midi), start: note.start, end: note.end });
        prev.end = Math.max(prev.end, next.end);
        i += 2;
        continue;
      }
      if (interval === -2 || interval === -1) {
        ornaments.push({ type: "tap", at: melody.length - 1, midi: Math.round(note.midi), start: note.start, end: note.end });
        prev.end = Math.max(prev.end, next.end);
        i += 2;
        continue;
      }
    }

    if (dur <= cutMax && next) {
      const self = Math.round(note.midi);
      const nextMidi = Math.round(next.midi);
      const interval = self - nextMidi;
      if (interval === 2 || interval === 1) {
        ornaments.push({ type: "cut", at: melody.length, midi: self, start: note.start, end: note.end });
        i += 1;
        continue;
      }
      if (interval === -2 || interval === -1) {
        ornaments.push({ type: "tap", at: melody.length, midi: self, start: note.start, end: note.end });
        i += 1;
        continue;
      }
    }

    if (dur < 0.03) {
      i += 1;
      continue;
    }
    if (
      prev &&
      Math.round(prev.midi) === Math.round(note.midi) &&
      note.start - prev.end < 0.075 &&
      note.start >= prev.end - 0.02
    ) {
      prev.end = Math.max(prev.end, note.end);
      i += 1;
      continue;
    }
    melody.push({
      start: note.start,
      end: note.end,
      midi: note.midi,
      confidence: note.confidence
    });
    i += 1;
  }

  return { melody, ornaments };
}

/**
 * Find cut/tap/roll blips inside held notes using a frame-level f0 track.
 * track: { times, f0, voiced } from pYIN track().
 * Returns notes with short neighbors split out so extractOrnaments can mark them.
 */
export function splitGracesFromTrack(notes, track, opts = {}) {
  if (!notes.length || !track || !track.times || !track.times.length) {
    return notes.map((n) => ({ ...n }));
  }
  const hop = track.times.length > 1 ? track.times[1] - track.times[0] : 0.01;
  const out = [];
  notes.forEach((note) => {
    const pieces = splitOneNote(note, track, hop, opts);
    pieces.forEach((p) => out.push(p));
  });
  return out;
}

function splitOneNote(note, track, hop, opts) {
  const i0 = frameIndex(track.times, note.start);
  const i1 = frameIndex(track.times, note.end);
  if (i1 - i0 < 4) return [{ ...note }];

  const midis = [];
  for (let i = i0; i <= i1; i++) {
    const f0 = track.f0[i];
    const voiced = track.voiced ? track.voiced[i] : f0 > 0;
    midis.push(voiced && f0 > 0 ? 69 + 12 * Math.log2(f0 / 440) : NaN);
  }

  const main = Math.round(note.midi);
  const blips = [];
  let runStart = -1;
  let runMidi = null;
  for (let k = 0; k < midis.length; k++) {
    const m = midis[k];
    if (!Number.isFinite(m)) {
      if (runStart >= 0) {
        maybePushBlip(blips, runStart, k - 1, runMidi, main, hop, note.start + runStart * hop, opts);
        runStart = -1;
        runMidi = null;
      }
      continue;
    }
    const rounded = Math.round(m);
    const interval = rounded - main;
    if (interval === 1 || interval === 2 || interval === -1 || interval === -2) {
      if (runStart < 0) {
        runStart = k;
        runMidi = rounded;
      } else if (runMidi !== rounded) {
        maybePushBlip(blips, runStart, k - 1, runMidi, main, hop, note.start + runStart * hop, opts);
        runStart = k;
        runMidi = rounded;
      }
    } else if (runStart >= 0) {
      maybePushBlip(blips, runStart, k - 1, runMidi, main, hop, note.start + runStart * hop, opts);
      runStart = -1;
      runMidi = null;
    }
  }
  if (runStart >= 0) {
    maybePushBlip(blips, runStart, midis.length - 1, runMidi, main, hop, note.start + runStart * hop, opts);
  }

  if (!blips.length) return [{ ...note }];

  // Keep every short neighbor. extractOrnaments decides cut, tap, or roll.
  const use = blips;
  const parts = [];
  let cursor = note.start;
  use.forEach((blip) => {
    if (blip.start > cursor + 0.02) {
      parts.push({
        start: cursor,
        end: blip.start,
        midi: note.midi,
        confidence: note.confidence,
        bend: null
      });
    }
    parts.push({
      start: blip.start,
      end: blip.end,
      midi: blip.midi,
      confidence: Math.min(0.85, note.confidence == null ? 0.8 : note.confidence),
      bend: null
    });
    cursor = blip.end;
  });
  if (note.end > cursor + 0.02) {
    parts.push({
      start: cursor,
      end: note.end,
      midi: note.midi,
      confidence: note.confidence,
      bend: note.bend || null
    });
  }
  return parts.length ? parts : [{ ...note }];
}

function maybePushBlip(blips, k0, k1, midi, main, hop, start, opts = {}) {
  const dur = (k1 - k0 + 1) * hop;
  const minDur = opts.frameGraceMin == null ? FRAME_GRACE_MIN : opts.frameGraceMin;
  const maxDur = opts.frameGraceMax == null ? FRAME_GRACE_MAX : opts.frameGraceMax;
  if (dur < minDur || dur > maxDur) return;
  // Skip only the first frame (attack noise); onset cuts of a few frames are kept.
  if (k0 < 1) return;
  const interval = midi - main;
  if (Math.abs(interval) < 1 || Math.abs(interval) > 2) return;
  blips.push({ start, end: start + dur, midi, interval });
}

function frameIndex(times, t) {
  let best = 0;
  for (let i = 0; i < times.length; i++) {
    if (times[i] <= t) best = i;
    else break;
  }
  return best;
}

/** Attach ornament flags onto melody notes for draft packaging. */
export function applyOrnamentFlags(melody, ornaments) {
  return melody.map((note, index) => {
    const own = ornaments.filter((o) => o.at === index);
    const roll = own.find((o) => o.type === "roll");
    const cuts = own.filter((o) => o.type === "cut");
    const taps = own.filter((o) => o.type === "tap");
    return {
      pitch: note.midi,
      start: note.start,
      end: note.end,
      confidence: note.confidence,
      roll: !!roll,
      graces: cuts.concat(taps).map((o) => ({ midi: o.midi, type: o.type })),
      slideFrom: note.slideFrom == null ? null : note.slideFrom
    };
  });
}
