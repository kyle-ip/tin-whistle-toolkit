/* mir_eval-style melody, note, and beat metrics (Raffel et al., ISMIR 2014). */

function cents(midiA, midiB) {
  return Math.abs(midiA - midiB) * 100;
}

function chroma(midi) {
  return ((Math.round(midi) % 12) + 12) % 12;
}

function prf(tp, fp, fn) {
  const precision = tp + fp ? tp / (tp + fp) : 1;
  const recall = tp + fn ? tp / (tp + fn) : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : (tp + fp + fn === 0 ? 1 : 0);
  return { precision, recall, f1, tp, fp, fn };
}

/** Align two pitch tracks onto a common time grid (seconds). Unvoiced = null. */
export function resamplePitchTrack(times, midis, step = 0.01) {
  if (!times.length) return { times: [], midis: [] };
  const t0 = times[0];
  const t1 = times[times.length - 1];
  const outT = [];
  const outM = [];
  for (let t = t0; t <= t1 + 1e-9; t += step) {
    let i = 0;
    while (i + 1 < times.length && times[i + 1] <= t) i += 1;
    outT.push(t);
    outM.push(midis[i] == null ? null : midis[i]);
  }
  return { times: outT, midis: outM };
}

/**
 * Frame-level melody metrics.
 * ref / est: { times: number[], midis: (number|null)[] } already on the same grid,
 * or raw tracks that will be resampled to `step`.
 */
export function melodyMetrics(ref, est, opts = {}) {
  const step = opts.step == null ? 0.01 : opts.step;
  const centTol = opts.centTol == null ? 50 : opts.centTol;
  const r = resamplePitchTrack(ref.times, ref.midis, step);
  const e = resamplePitchTrack(est.times, est.midis, step);
  const n = Math.min(r.midis.length, e.midis.length);
  let voicedRef = 0;
  let voicedEst = 0;
  let voicedBoth = 0;
  let rawCorrect = 0;
  let chromaCorrect = 0;
  let voicingCorrect = 0;
  let falseAlarm = 0;
  let miss = 0;
  for (let i = 0; i < n; i++) {
    const rm = r.midis[i];
    const em = e.midis[i];
    const rv = rm != null;
    const ev = em != null;
    if (rv) voicedRef += 1;
    if (ev) voicedEst += 1;
    if (rv === ev) voicingCorrect += 1;
    if (rv && !ev) miss += 1;
    if (!rv && ev) falseAlarm += 1;
    if (rv && ev) {
      voicedBoth += 1;
      if (cents(rm, em) <= centTol) rawCorrect += 1;
      if (chroma(rm) === chroma(em) && Math.abs(Math.round(rm) - Math.round(em)) % 12 === 0) {
        // chroma match always true if pitch classes equal; keep octave-invariant check separate
      }
      if (chroma(rm) === chroma(em)) chromaCorrect += 1;
    }
  }
  const total = Math.max(1, n);
  return {
    rawPitchAccuracy: voicedBoth ? rawCorrect / voicedBoth : 1,
    chromaAccuracy: voicedBoth ? chromaCorrect / voicedBoth : 1,
    voicingRecall: voicedRef ? (voicedRef - miss) / voicedRef : 1,
    voicingFalseAlarm: (n - voicedRef) ? falseAlarm / (n - voicedRef) : 0,
    overallAccuracy: (voicingCorrect - falseAlarm + rawCorrect) / total > 0
      ? (rawCorrect + (n - voicedRef - falseAlarm)) / total
      : rawCorrect / total,
    frames: n,
    voicedRef,
    voicedEst
  };
}

/**
 * Note-level transcription metrics (MIREX note tracking).
 * Notes: { start, end, midi }[].
 * onsetTol seconds (default 0.05), pitchTol cents (default 50).
 * offsetRatio (default null = ignore offsets; 0.2 = MIREX with-offset).
 */
export function noteMetrics(refNotes, estNotes, opts = {}) {
  const onsetTol = opts.onsetTol == null ? 0.05 : opts.onsetTol;
  const pitchTol = opts.pitchTol == null ? 50 : opts.pitchTol;
  const offsetRatio = opts.offsetRatio == null ? null : opts.offsetRatio;
  const offsetMin = opts.offsetMin == null ? 0.05 : opts.offsetMin;
  const octaveInvariant = !!opts.octaveInvariant;

  const ref = refNotes.slice().sort((a, b) => a.start - b.start);
  const est = estNotes.slice().sort((a, b) => a.start - b.start);
  const used = new Uint8Array(ref.length);
  let tp = 0;

  function pitchOk(a, b) {
    const diffSemis = Math.abs(a - b);
    if (diffSemis * 100 <= pitchTol) return true;
    if (!octaveInvariant) return false;
    for (let oct = -2; oct <= 2; oct++) {
      if (oct === 0) continue;
      if (Math.abs(a - (b + oct * 12)) * 100 <= pitchTol) return true;
    }
    return false;
  }

  function offsetOk(r, e) {
    if (offsetRatio == null) return true;
    const tol = Math.max(offsetMin, offsetRatio * (r.end - r.start));
    return Math.abs(r.end - e.end) <= tol;
  }

  est.forEach((e) => {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < ref.length; i++) {
      if (used[i]) continue;
      const r = ref[i];
      const d = Math.abs(r.start - e.start);
      if (d > onsetTol) continue;
      if (!pitchOk(r.midi, e.midi)) continue;
      if (!offsetOk(r, e)) continue;
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best >= 0) {
      used[best] = 1;
      tp += 1;
    }
  });

  const fp = est.length - tp;
  const fn = ref.length - tp;
  return prf(tp, fp, fn);
}

/** Beat F-measure with absolute tolerance in seconds (default 0.07). */
export function beatMetrics(refBeats, estBeats, opts = {}) {
  const tol = opts.tol == null ? 0.07 : opts.tol;
  const ref = refBeats.slice().sort((a, b) => a - b);
  const est = estBeats.slice().sort((a, b) => a - b);
  const used = new Uint8Array(ref.length);
  let tp = 0;
  est.forEach((e) => {
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < ref.length; i++) {
      if (used[i]) continue;
      const d = Math.abs(ref[i] - e);
      if (d <= tol && d < bestDist) {
        bestDist = d;
        best = i;
      }
    }
    if (best >= 0) {
      used[best] = 1;
      tp += 1;
    }
  });
  return prf(tp, est.length - tp, ref.length - tp);
}

/** Allow estimated beat period to be half or double the reference. */
export function beatMetricsTempoOctave(refBeats, estBeats, opts = {}) {
  const plain = beatMetrics(refBeats, estBeats, opts);
  function subsample(beats, step) {
    return beats.filter((_, i) => i % step === 0);
  }
  const half = beatMetrics(refBeats, subsample(estBeats, 2), opts);
  const double = beatMetrics(subsample(refBeats, 2), estBeats, opts);
  return [plain, half, double].sort((a, b) => b.f1 - a.f1)[0];
}

/** Drop notes shorter than half an eighth so ornaments are not scored as melody. */
export function skeletonNotes(notes, eighthSec = 0.2) {
  const minDur = Math.max(0.05, eighthSec * 0.5);
  return notes.filter((note) => note.end - note.start >= minDur);
}

function eighthOf(notes) {
  const gaps = [];
  for (let i = 1; i < notes.length; i++) {
    const g = notes[i].start - notes[i - 1].start;
    if (g > 0.05 && g < 1) gaps.push(g);
  }
  if (!gaps.length) return 0.2;
  gaps.sort((a, b) => a - b);
  const med = gaps[Math.floor(gaps.length / 2)];
  return med < 0.28 ? med : med / 2;
}

export { eighthOf };

/** Pitch-class sequence edit similarity after dropping rests. */
export function pitchSequenceAccuracy(refMidis, estMidis) {
  const a = refMidis.map((m) => chroma(m));
  const b = estMidis.map((m) => chroma(m));
  if (!a.length && !b.length) return 1;
  if (!a.length || !b.length) return 0;
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
  for (let i = 0; i <= n; i++) dp[i][0] = i;
  for (let j = 0; j <= m; j++) dp[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  const dist = dp[n][m];
  return 1 - dist / Math.max(n, m);
}
