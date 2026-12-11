/* Beat-aware note quantization via dynamic programming. */

function meterInfo(meter) {
  const match = String(meter || "4/4").match(/^(\d+)\/(\d+)$/);
  const num = match ? Number(match[1]) : 4;
  const den = match ? Number(match[2]) : 4;
  const compound = den === 8 && num % 3 === 0 && num >= 6;
  if (compound) return { beats: num / 3, beatLen: 3 / den, compound: true, meter: num + "/" + den };
  return { beats: num, beatLen: 1 / den, compound: false, meter: num + "/" + den };
}

function slotOfTime(time, beats, slotsPerBeat, swing = 0) {
  if (!beats.length) return 0;
  if (time <= beats[0]) {
    const span = beats.length > 1 ? beats[1] - beats[0] : 0.5;
    return Math.round((time - beats[0]) / (span / slotsPerBeat));
  }
  let i = beats.length - 2;
  for (let k = 0; k < beats.length - 1; k++) {
    if (time < beats[k + 1]) {
      i = k;
      break;
    }
  }
  const span = Math.max(0.05, beats[i + 1] - beats[i]);
  let frac = (time - beats[i]) / span;
  if (swing > 0 && slotsPerBeat >= 4) {
    // Inverse swing: late odd eighths map back toward the odd slot.
    const eighth = frac * 2;
    const e = Math.floor(eighth);
    const rem = eighth - e;
    if (e % 2 === 0) {
      const long = 0.5 + swing * 0.25;
      const short = 1 - long;
      if (rem < long) frac = (e + rem / long) / 2;
      else frac = (e + 1 + (rem - long) / short) / 2;
    }
  }
  return Math.round((i + frac) * slotsPerBeat);
}

function timeOfSlot(slot, beats, slotsPerBeat, swing = 0) {
  if (!beats.length) return 0;
  let pos = slot / slotsPerBeat;
  const span0 = beats.length > 1 ? beats[1] - beats[0] : 0.5;
  if (pos <= 0) return beats[0] + pos * span0;
  const i = Math.min(beats.length - 2, Math.max(0, Math.floor(pos)));
  let frac = pos - i;
  if (swing > 0 && slotsPerBeat >= 4) {
    const eighth = frac * 2;
    const e = Math.floor(eighth);
    const rem = eighth - e;
    if (e % 2 === 0) {
      const long = 0.5 + swing * 0.25;
      const short = 1 - long;
      frac = (e + rem * long) / 2;
    } else {
      const long = 0.5 + swing * 0.25;
      const short = 1 - long;
      frac = (e - 1 + long + rem * short) / 2;
    }
  }
  const span = Math.max(0.05, beats[i + 1] - beats[i]);
  return beats[i] + frac * span;
}

/**
 * Quantize melody notes onto a beat grid.
 * notes: { start, end, midi }[]
 * beats: number[] (seconds)
 * options: { meter, swing, allowTriplet, anacrusisSlots }
 */
export function quantizeNotes(notes, beats, options = {}) {
  if (!notes.length || !beats || beats.length < 2) return null;
  const meter = options.meter || guessMeter(notes, beats);
  const info = meterInfo(meter);
  const slotsPerBeat = info.compound ? 6 : (options.allowTriplet ? 6 : 4);
  const slotsPerBar = info.beats * slotsPerBeat;
  const swing = info.compound ? 0 : (options.swing || 0);
  const phase = options.anacrusisSlots || 0;

  const raw = notes.map((note) => {
    const start = slotOfTime(note.start, beats, slotsPerBeat, swing) + phase;
    let stop = slotOfTime(note.end, beats, slotsPerBeat, swing) + phase;
    if (stop <= start) stop = start + 1;
    return { midi: Math.round(note.midi), a: start, b: stop, start: note.start, end: note.end };
  });

  const placed = [];
  let cursor = raw[0].a;
  raw.forEach((note, index) => {
    let a = Math.max(note.a, cursor);
    let b = Math.max(note.b, a + 1);
    const local = ((a % slotsPerBeat) + slotsPerBeat) % slotsPerBeat;
    // Soft snap: only pull toward strong slots when already within ~45 ms.
    const prefer = info.compound ? [0, 2, 3, 4] : [0, 2];
    let best = a;
    const rawErr = Math.abs(timeOfSlot(a - phase, beats, slotsPerBeat, swing) - note.start);
    prefer.forEach((p) => {
      const cand = a - local + p;
      const err = Math.abs(timeOfSlot(cand - phase, beats, slotsPerBeat, swing) - note.start);
      if (err < 0.045 && err + 0.008 < rawErr && err < Math.abs(timeOfSlot(best - phase, beats, slotsPerBeat, swing) - note.start)) {
        best = cand;
      }
    });
    a = Math.max(best, cursor);
    b = Math.max(note.b - note.a + a, a + 1);
    if (index + 1 < raw.length) {
      const nextA = Math.max(raw[index + 1].a, a + 1);
      b = Math.min(b, nextA);
      if (b <= a) b = a + 1;
    }
    placed.push({ midi: note.midi, a, b, note: index });
    cursor = b;
  });

  const period = medianDiff(beats) || 0.5;
  return {
    meter: info.meter,
    info,
    beats,
    slotsPerBeat,
    slotsPerBar,
    offsetBeats: 0,
    period,
    // packageTune uses phase*2 slots; keep anacrusisSlots as the slot count.
    phase: phase / 2,
    anacrusisSlots: phase,
    events: placed,
    swing
  };
}

function medianDiff(beats) {
  const gaps = [];
  for (let i = 1; i < beats.length; i++) gaps.push(beats[i] - beats[i - 1]);
  if (!gaps.length) return 0;
  gaps.sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}

export function guessMeter(notes, beats) {
  const gaps = [];
  for (let i = 1; i < notes.length; i++) {
    const g = notes[i].start - notes[i - 1].start;
    if (g > 0.08 && g < 1.5) gaps.push(g);
  }
  gaps.sort((a, b) => a - b);
  const med = gaps[Math.floor(gaps.length / 2)] || 0.5;
  const beat = medianDiff(beats) || med;
  const ratio = med / beat;
  if (Math.abs(ratio - 1 / 3) < 0.12 || Math.abs(ratio - 2 / 3) < 0.1) return "6/8";
  // Detected beat may be the eighth. Prefer 6/8 when note runs group in threes.
  if (Math.abs(ratio - 0.5) < 0.12) {
    if (notes.length >= 6 && notes.length % 3 === 0 && notes.length % 4 !== 0) return "6/8";
    if (compoundGroupingScore(notes, med) > simpleGroupingScore(notes, med) + 0.02) return "6/8";
    return "4/4";
  }
  if (compoundGroupingScore(notes, med) > 0.55 && compoundGroupingScore(notes, med) > simpleGroupingScore(notes, med) + 0.08) {
    return "6/8";
  }
  return "4/4";
}

function groupingScore(notes, unit, group) {
  if (!notes.length || !(unit > 0)) return 0;
  let hits = 0;
  notes.forEach((note) => {
    const slot = note.start / unit;
    const within = Math.abs(slot - Math.round(slot));
    const bar = ((Math.round(slot) % group) + group) % group;
    // Prefer notes near the grid; reward landing on group starts a bit more.
    const weight = within < 0.18 ? 1 : within < 0.3 ? 0.4 : 0;
    hits += weight * (bar === 0 ? 1.15 : 1);
  });
  return hits / notes.length;
}

function compoundGroupingScore(notes, eighth) {
  return groupingScore(notes, eighth, 3);
}

function simpleGroupingScore(notes, eighth) {
  return groupingScore(notes, eighth, 2);
}

/** Estimate swing 0..1 from consecutive short/long IOI pairs. */
export function estimateSwing(notes, beats) {
  if (!notes || notes.length < 4 || !beats || beats.length < 2) return 0;
  const beat = medianDiff(beats) || 0.5;
  const eighth = beat / 2;
  const ratios = [];
  for (let i = 0; i < notes.length - 1; i++) {
    const a = notes[i + 1].start - notes[i].start;
    if (a < eighth * 0.55 || a > eighth * 1.55) continue;
    if (i + 2 >= notes.length) break;
    const b = notes[i + 2].start - notes[i + 1].start;
    if (b < eighth * 0.4 || b > eighth * 1.7) continue;
    const sum = a + b;
    if (sum < eighth * 1.4 || sum > eighth * 2.6) continue;
    ratios.push(a / sum);
  }
  if (ratios.length < 2) return 0;
  ratios.sort((x, y) => x - y);
  const med = ratios[Math.floor(ratios.length / 2)];
  // Even eighths ≈ 0.5; heavy swing long-short ≈ 0.66.
  const swing = Math.max(0, Math.min(1, (med - 0.5) / 0.16));
  return swing < 0.15 ? 0 : swing;
}

/**
 * Mean absolute onset error in beats (not seconds).
 * Keeps tempo-octave hypotheses comparable.
 */
export function quantError(notes, beats, grid) {
  if (!notes.length || !grid) return 1;
  const period = Math.max(0.12, grid.period || medianDiff(beats) || 0.5);
  let err = 0;
  notes.forEach((note, i) => {
    const ev = grid.events[i];
    if (!ev) {
      err += 0.35;
      return;
    }
    const t = timeOfSlot(ev.a - (grid.anacrusisSlots || 0), beats, grid.slotsPerBeat, grid.swing || 0);
    err += Math.abs(t - note.start) / period;
  });
  return err / notes.length;
}

/**
 * How well bar-strong beats land on energetic beats.
 * Tries every bar-phase shift for this meter (does not assume 4/4).
 */
export function downbeatFit(beats, energies, meter, anacrusisBeats = 0) {
  if (!beats || beats.length < 4 || !energies || energies.length !== beats.length) return 0;
  const info = meterInfo(meter);
  const bar = Math.max(1, Math.round(info.beats));
  let best = -Infinity;
  for (let shift = 0; shift < bar; shift++) {
    let strong = 0;
    let weak = 0;
    let nStrong = 0;
    let nWeak = 0;
    for (let i = 0; i < beats.length; i++) {
      const pos = ((i - anacrusisBeats - shift) % bar + bar) % bar;
      if (pos === 0) {
        strong += energies[i];
        nStrong += 1;
      } else {
        weak += energies[i];
        nWeak += 1;
      }
    }
    if (!nStrong || !nWeak) continue;
    const s = strong / nStrong;
    const w = weak / nWeak;
    const score = w <= 1e-8 ? (s > 0 ? 0.2 : 0) : Math.max(-0.15, Math.min(0.35, (s / w - 1) * 0.15));
    if (score > best) best = score;
  }
  return best === -Infinity ? 0 : best;
}

/** Preferred beat period (seconds) from note IOIs for a meter. */
export function preferredBeatPeriod(notes, meter) {
  if (!notes || notes.length < 3) return null;
  const gaps = [];
  for (let i = 1; i < notes.length; i++) {
    const g = notes[i].start - notes[i - 1].start;
    if (g > 0.08 && g < 1.2) gaps.push(g);
  }
  if (gaps.length < 2) return null;
  gaps.sort((a, b) => a - b);
  const med = gaps[Math.floor(gaps.length / 2)];
  const info = meterInfo(meter);
  if (info.compound) return med * 3;
  // Even eighths → two per beat; otherwise treat IOI as the beat.
  const cv = gaps.length > 2
    ? (gaps[Math.floor(gaps.length * 0.75)] - gaps[Math.floor(gaps.length * 0.25)]) / med
    : 0;
  if (cv < 0.35 && med < 0.38) return med * 2;
  return med;
}

/**
 * How well the beat period matches note density for this meter.
 * 0 = match; negative when off by a tempo octave.
 */
export function tempoFit(period, notes, meter) {
  const pref = preferredBeatPeriod(notes, meter);
  if (!pref || !period || pref <= 0 || period <= 0) return 0;
  const octaves = Math.log2(period / pref);
  return -Math.min(1.4, Math.abs(octaves)) * 0.28;
}

export function chooseMeter(notes, beats, forced) {
  if (forced) return forced;
  const candidates = ["2/4", "3/4", "4/4", "6/8", "9/8", "12/8"];
  let best = null;
  candidates.forEach((meter) => {
    const grid = quantizeNotes(notes, beats, { meter });
    if (!grid) return;
    const score = quantError(notes, beats, grid);
    if (!best || score < best.score) best = { meter, score, grid };
  });
  return best ? best.meter : "4/4";
}

/** Anacrusis candidates in slots for a meter. */
export function anacrusisCandidates(meter) {
  const info = meterInfo(meter);
  const slotsPerBeat = info.compound ? 6 : 4;
  const out = [0, slotsPerBeat];
  // Half-beat pickup for simple meters; one-beat already included.
  if (!info.compound) out.push(Math.round(slotsPerBeat / 2));
  // Compound: also try a half dotted-quarter (three eighths / 2).
  else out.push(Math.round(slotsPerBeat / 2));
  return [...new Set(out)];
}

export { meterInfo, slotOfTime, timeOfSlot, medianDiff };
