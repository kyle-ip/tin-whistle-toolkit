/* Rank transcription drafts without a reference score. */

const STRATEGY_LABELS = {
  solo: { zh: "独奏", en: "Solo" },
  lead: { zh: "主旋律", en: "Lead" }
};

export function strategyLabel(strategy, lang) {
  const item = STRATEGY_LABELS[strategy] || { zh: strategy, en: strategy };
  return lang === "en" ? item.en : item.zh;
}

/**
 * Higher is better.
 * overlap is the fraction of time (0..1) with two or more sounding notes.
 * quantError is mean absolute onset error in beats (tempo-normalized).
 */
export function scoreCandidate(candidate, overlap) {
  const poly = Math.max(0, Math.min(1, overlap || 0));
  // Softer crossover: solo wins below ~0.45 overlap; lead above.
  const soloBias = 0.32 - poly * 0.7;
  const bias = candidate.strategy === "solo" ? soloBias : -soloBias;
  const quant = candidate.quantError == null ? 0.08 : candidate.quantError;
  const confidence = candidate.confidence == null ? 0.5 : candidate.confidence;
  const finger = candidate.fingerCost || 0;
  const jump = candidate.jumpCost || 0;
  const scale = candidate.beatScale || 1;
  const beatPenalty = scale === 1 ? 0 : scale === 1.5 ? 0.07 : 0.18;
  const swingPenalty = candidate.swing && candidate.swing > 0.05 ? 0.01 : 0;
  const anacrusisPenalty = candidate.anacrusisSlots ? 0.008 : 0;
  const downbeat = candidate.downbeatFit || 0;
  const agree = candidate.agreement || 0;
  const meterPrior = candidate.meterPrior || 0;
  const tempo = candidate.tempoFit || 0;
  return (
    confidence * 1.25 +
    bias -
    quant * 1.7 -
    finger * 0.35 -
    jump * 0.55 -
    beatPenalty -
    swingPenalty -
    anacrusisPenalty +
    downbeat +
    agree * 0.28 +
    meterPrior +
    tempo
  );
}

export function rankCandidates(candidates, overlap) {
  return candidates
    .map((candidate) => ({
      ...candidate,
      quality: scoreCandidate(candidate, overlap)
    }))
    .sort((a, b) => b.quality - a.quality);
}

function pitchKey(item) {
  const notes = item.notes || [];
  if (!notes.length) return "";
  return notes.map((n) => ((Math.round(n.midi) % 12) + 12) % 12).join(",");
}

/**
 * If the winner is a stretched beat grid and a natural-tempo twin is almost as good, use the natural one.
 */
export function preferNaturalScale(ranked) {
  if (!ranked.length || ranked[0].beatScale === 1 || !ranked[0].notes || !ranked[0].notes.length) return ranked;
  const best = ranked[0];
  const alt = ranked.find((item) =>
    item !== best &&
    (item.beatScale || 1) === 1 &&
    item.meter === best.meter &&
    item.strategy === best.strategy &&
    pitchKey(item) === pitchKey(best) &&
    (best.quality || 0) - (item.quality || 0) < 0.08
  );
  if (!alt) return ranked;
  return [alt].concat(ranked.filter((item) => item !== alt));
}

/** Keep the best overall, the best of the other pitch strategy, then other meters. Drop same-sounding twins. */
export function pickVariants(ranked, limit = 4) {
  const out = [];
  const seen = new Set();
  const heard = new Set();
  function add(item, allowSamePitches) {
    if (!item) return;
    const key = [
      item.strategy,
      item.meter,
      item.beatScale || 1,
      item.leadMode || "",
      item.swing ? 1 : 0,
      item.anacrusisSlots || 0
    ].join("|");
    const heardKey = pitchKey(item) ? pitchKey(item) + "|" + item.meter + "|" + item.strategy : "";
    if (seen.has(key)) return;
    if (!allowSamePitches && heardKey && heard.has(heardKey)) return;
    seen.add(key);
    if (heardKey) heard.add(heardKey);
    out.push(item);
  }
  if (!ranked.length) return out;
  add(ranked[0], true);
  add(ranked.find((item) => item.strategy !== ranked[0].strategy), true);
  ranked.forEach((item) => {
    if (out.length < limit) add(item, false);
  });
  return out;
}
