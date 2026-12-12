/* End-to-end analysis: several pitch and meter drafts, ranked without a reference. */

import {
  prepareAudio,
  runPyin,
  runPyinTrack,
  runBasicPitchPacks,
  runBeats,
  beatEnergies,
  fminForWhistle,
  likelyAccompanied
} from "./front.js";
import { pickLead, leadHypotheses, overlapShare, chromaAgreement, jumpCost, OVERLAP_SHARE } from "./lead.js";
import { extractOrnaments, applyOrnamentFlags, splitGracesFromTrack } from "./ornament.js";
import { chooseWhistleAndKey, writeNotes } from "./keyWhistle.js";
import {
  quantizeNotes,
  quantError,
  estimateSwing,
  downbeatFit,
  anacrusisCandidates,
  guessMeter,
  meterInfo,
  tempoFit,
  bestDownbeatShift,
  rotateBeatGrid,
  tripletShare,
  medianDiff
} from "./quantize.js";
import { rankCandidates, pickVariants, preferNaturalScale } from "./rank.js";
import { fingeringFor } from "../fingering.js";

const MIN_NOTES = 4;
const METERS = ["2/4", "3/4", "4/4", "6/8", "9/8"];

function fail(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function meanConfidence(notes) {
  if (!notes.length) return 0;
  const sum = notes.reduce((acc, note) => acc + (note.confidence == null ? 0.7 : note.confidence), 0);
  return sum / notes.length;
}

function fingerCost(notes, bell) {
  if (!notes.length) return 0;
  let sum = 0;
  notes.forEach((note) => {
    const info = fingeringFor(Math.round(note.midi), bell, {});
    if (!info.playable) sum += 2;
    else sum += (info.half ? 1 : 0) + (info.cross ? 0.45 : 0);
  });
  return sum / notes.length;
}

/**
 * Tempo octaves stay on the original beat times.
 * Half tempo keeps every other beat. Double tempo inserts the midpoint.
 */
function tempoHypotheses(beats, energies) {
  const energyAt = (i) => (energies && energies[i]) || 0;
  const out = [{ scale: 1, beats, energies: energies || [] }];
  if (beats.length >= 6) {
    const halfBeats = [];
    const halfEnergy = [];
    for (let i = 0; i < beats.length; i += 2) {
      halfBeats.push(beats[i]);
      halfEnergy.push(energyAt(i));
    }
    if (halfBeats.length >= 2) out.push({ scale: 2, beats: halfBeats, energies: halfEnergy });
  }
  if (beats.length >= 3) {
    const fast = [beats[0]];
    const fastE = [energyAt(0)];
    for (let i = 0; i < beats.length - 1; i++) {
      fast.push((beats[i] + beats[i + 1]) / 2);
      fastE.push((energyAt(i) + energyAt(i + 1)) / 2);
      fast.push(beats[i + 1]);
      fastE.push(energyAt(i + 1));
    }
    out.push({ scale: 0.5, beats: fast, energies: fastE });
  }
  return out;
}

/** Isochronous grid at the note rate, used when the beat tracker locks onto a slower pulse. */
function ioiBeats(notes) {
  const gaps = [];
  for (let i = 1; i < notes.length; i++) {
    const g = notes[i].start - notes[i - 1].start;
    if (g > 0.12 && g < 1.2) gaps.push(g);
  }
  if (gaps.length < 3) return null;
  gaps.sort((a, b) => a - b);
  const med = gaps[Math.floor(gaps.length / 2)];
  const bpm = 60 / med;
  if (bpm < 40 || bpm > 220) return null;
  const spread = gaps[Math.floor(gaps.length * 0.75)] - gaps[Math.floor(gaps.length * 0.25)];
  if (spread / med > 0.45) return null;
  const beats = [];
  const end = notes[notes.length - 1].end + med;
  for (let t = notes[0].start; t <= end + 1e-6; t += med) beats.push(t);
  return beats.length >= 4 ? beats : null;
}

function ornamentLimits(beats) {
  const period = medianDiff(beats) || 0.5;
  const eighth = period / 2;
  const cutMax = Math.min(0.06, Math.max(0.028, eighth * 0.34));
  const graceMax = Math.min(0.075, Math.max(0.04, eighth * 0.45));
  return {
    cutMax,
    graceMax,
    frameGraceMin: Math.min(0.03, cutMax * 0.7),
    frameGraceMax: graceMax
  };
}

function materialize(rawNotes, options, track, limits) {
  const split = track ? splitGracesFromTrack(rawNotes, track, limits || {}) : rawNotes;
  const { melody, ornaments } = extractOrnaments(split, limits || {});
  const flagged = applyOrnamentFlags(melody, ornaments);
  if (!flagged.length) return null;
  const sounding = flagged.map((n) => ({ midi: n.pitch, start: n.start, end: n.end }));
  const choice = chooseWhistleAndKey(sounding, {
    whistleId: options.whistleId,
    key: options.key
  });
  let written = writeNotes(
    flagged.map((n) => ({
      midi: n.pitch,
      start: n.start,
      end: n.end,
      confidence: n.confidence,
      roll: n.roll,
      graces: n.graces,
      slideFrom: n.slideFrom
    })),
    choice.whistle,
    choice.key,
    choice.confident
  );
  let cost = fingerCost(written, choice.whistle.bell);
  let octaveShift = 0;

  // If written notes are awkward, try folding the sounding line ±12 before writing.
  if (cost > 0.55 && !options.whistleId) {
    [-12, 12].forEach((shift) => {
      const shifted = sounding.map((n) => ({ ...n, midi: n.midi + shift }));
      const alt = chooseWhistleAndKey(shifted, {});
      const altWritten = writeNotes(
        flagged.map((n) => ({
          midi: n.pitch + shift,
          start: n.start,
          end: n.end,
          confidence: n.confidence,
          roll: n.roll,
          graces: n.graces,
          slideFrom: n.slideFrom == null ? null : n.slideFrom + shift
        })),
        alt.whistle,
        alt.key,
        alt.confident
      );
      const altCost = fingerCost(altWritten, alt.whistle.bell);
      if (altCost < cost - 0.25) {
        cost = altCost;
        written = altWritten;
        choice.whistle = alt.whistle;
        choice.key = alt.key;
        choice.confident = alt.confident;
        choice.margin = alt.margin;
        octaveShift = shift;
      }
    });
  }

  return {
    notes: written,
    ornaments,
    whistle: choice.whistle,
    keyInfo: { key: choice.key, confident: choice.confident, margin: choice.margin },
    confidence: meanConfidence(flagged),
    fingerCost: cost,
    octaveShift
  };
}

function uniquePoly(packs) {
  const lists = [];
  const push = (notes, tag) => {
    if (!notes || !notes.length) return;
    const key = notes.map((n) => `${Math.round(n.midi)}:${n.start.toFixed(2)}`).join("|");
    if (lists.some((item) => item.key === key)) return;
    lists.push({ key, notes, tag });
  };
  push(packs.strict, "strict");
  push(packs.sensitive, "sensitive");
  return lists;
}

/**
 * Ranked drafts. Each item has notes, grid, whistle, keyInfo, strategy, meter, quality.
 */
export async function analyzeCandidates(samples, sampleRate, options = {}) {
  const opts = options || {};
  const minNotes = opts.region ? 1 : MIN_NOTES;
  if (opts.onProgress) opts.onProgress(0.02);

  const prepared = await prepareAudio(samples, sampleRate, { onProgress: opts.onProgress });
  if (opts.shouldAbort && opts.shouldAbort()) throw fail("abort");

  const wantSolo = !opts.strategy || opts.strategy === "solo";
  const wantLead = !opts.strategy || opts.strategy === "lead";

  const minFreq = fminForWhistle(opts.whistleId);
  const soloRaw = wantSolo ? runPyin(prepared.samples, prepared.sampleRate, minFreq) : [];
  // Frame track is optional and expensive; use it when we expect ornaments to be buried.
  const track = wantSolo && !opts.region && soloRaw.length >= MIN_NOTES
    ? runPyinTrack(prepared.samples, prepared.sampleRate, minFreq)
    : null;
  if (opts.onProgress) opts.onProgress(0.3);

  const needLead = wantLead && (
    opts.strategy === "lead" ||
    opts.forceBasicPitch ||
    opts.preferBasicPitch ||
    opts.requireBasicPitch ||
    likelyAccompanied(prepared.samples, prepared.sampleRate, soloRaw)
  );
  let packs = { strict: [], sensitive: [] };
  if (needLead) {
    try {
      packs = await runBasicPitchPacks(prepared.samples, (p) => {
        if (opts.onProgress) opts.onProgress(0.3 + 0.4 * p);
      });
    } catch (error) {
      if (opts.requireBasicPitch) throw error;
      packs = { strict: [], sensitive: [] };
    }
  }
  if (opts.shouldAbort && opts.shouldAbort()) throw fail("abort");

  const polyForOverlap = packs.strict.length ? packs.strict : packs.sensitive;
  const overlap = overlapShare(polyForOverlap);
  const rhythm = runBeats(prepared.samples, prepared.sampleRate);
  if (!rhythm.beats || rhythm.beats.length < 2) throw fail("silent");
  const limits = ornamentLimits(rhythm.beats);

  const paths = [];
  if (wantSolo && soloRaw.length) {
    paths.push({ strategy: "solo", notes: soloRaw, leadMode: "mono", track });
  }
  if (wantLead) {
    const polyLists = overlap >= OVERLAP_SHARE ? uniquePoly(packs) : [{ notes: polyForOverlap, tag: "strict", key: "strict" }];
    polyLists.forEach((pack) => {
      if (!pack.notes || !pack.notes.length) return;
      const hyps = overlap >= OVERLAP_SHARE
        ? leadHypotheses(pack.notes, soloRaw)
        : [{ mode: "highest", notes: pickLead(pack.notes) }];
      hyps.forEach((hyp) => {
        if (!hyp.notes.length) return;
        paths.push({
          strategy: "lead",
          notes: hyp.notes,
          leadMode: hyp.mode + ":" + pack.tag,
          track
        });
      });
    });
    if (polyForOverlap.length && !paths.some((p) => p.strategy === "lead")) {
      paths.push({ strategy: "lead", notes: pickLead(polyForOverlap), leadMode: "highest", track });
    }
  }

  // Drop duplicate pitch streams (same onsets/pitches from different lead modes).
  const pathSeen = new Set();
  const uniquePaths = [];
  paths.forEach((path) => {
    const key = path.strategy + "|" + path.notes.map((n) => `${Math.round(n.midi)}@${n.start.toFixed(2)}`).join(",");
    if (pathSeen.has(key)) return;
    pathSeen.add(key);
    uniquePaths.push(path);
  });

  const meters = opts.meter ? [opts.meter] : METERS;
  const sets = opts.meter
    ? [{ scale: 1, beats: rhythm.beats, energies: rhythm.energies || [] }]
    : tempoHypotheses(rhythm.beats, rhythm.energies);
  const pool = [];
  const leadPath = uniquePaths.find((path) => path.strategy === "lead");
  const leadStream = leadPath ? leadPath.notes : [];

  uniquePaths.forEach((path) => {
    const made = materialize(path.notes, opts, path.track, limits);
    if (!made || made.notes.length < minNotes) return;
    const otherStream = path.strategy === "lead" ? soloRaw : leadStream;
    const agreement = otherStream && otherStream.length
      ? chromaAgreement(made.notes, otherStream)
      : 0;
    const leaps = jumpCost(made.notes);
    // Meter prior from the original beat grid only — doubled or halved beats must not rewrite the guess.
    const guessed = guessMeter(made.notes, rhythm.beats);
    const notePayload = made.notes.map((n) => ({
      start: n.start,
      end: n.end,
      midi: n.midi,
      roll: n.roll,
      graces: n.graces,
      slideFrom: n.slideFrom
    }));
    const pathSets = sets.slice();
    if (!opts.meter) {
      const ioi = ioiBeats(made.notes);
      if (ioi) {
        pathSets.push({
          scale: 1,
          beats: ioi,
          energies: beatEnergies(prepared.samples, prepared.sampleRate, ioi)
        });
      }
    }

    pathSets.forEach((set) => {
      const swingEst = opts.meter ? 0 : estimateSwing(made.notes, set.beats);
      const swings = opts.meter ? [0] : (swingEst > 0.25 ? [0, swingEst] : [0]);
      const period = set.beats.length > 1
        ? (set.beats[set.beats.length - 1] - set.beats[0]) / (set.beats.length - 1)
        : 0.5;
      const useTriplet = !opts.meter && tripletShare(made.notes, set.beats) >= 0.45;

      meters.forEach((meter) => {
        const info = meterInfo(meter);
        const aligned = bestDownbeatShift(set.beats, set.energies, meter);
        const rotated = rotateBeatGrid(set.beats, set.energies, aligned.shift);
        const phases = opts.meter ? [0] : anacrusisCandidates(meter);
        let prior = meter === guessed
          ? 0.1
          : (info.compound === meterInfo(guessed).compound ? 0.02 : 0);
        if (guessed === "6/8" && meter === "9/8") prior -= 0.08;
        const tripletFlags = info.compound || !useTriplet ? [false] : [false, true];
        phases.forEach((phase) => {
          swings.forEach((swing) => {
            tripletFlags.forEach((allowTriplet) => {
              const grid = quantizeNotes(notePayload, rotated.beats, {
                meter,
                swing,
                anacrusisSlots: phase,
                allowTriplet
              });
              if (!grid) return;
              const anacrusisBeats = phase / (grid.slotsPerBeat || 4);
              pool.push({
                ...made,
                strategy: path.strategy,
                leadMode: path.leadMode,
                meter,
                beatScale: set.scale,
                swing,
                anacrusisSlots: phase,
                quantError: quantError(made.notes, rotated.beats, grid),
                downbeatFit: downbeatFit(rotated.beats, rotated.energies, meter, anacrusisBeats),
                tempoFit: tempoFit(period, made.notes, meter),
                meterPrior: prior,
                agreement,
                jumpCost: leaps,
                grid,
                overlap,
                backend: path.strategy === "lead" ? "basic-pitch" : "pyin"
              });
            });
          });
        });
      });
    });
  });

  const ranked = pickVariants(preferNaturalScale(rankCandidates(pool, overlap)), opts.limit || 4);
  if (!ranked.length) throw fail("silent");
  if (opts.onProgress) opts.onProgress(1);
  return ranked;
}

export async function analyzePipeline(samples, sampleRate, options) {
  const ranked = await analyzeCandidates(samples, sampleRate, options);
  return ranked[0];
}
