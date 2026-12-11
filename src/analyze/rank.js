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

/** Keep the best overall, the best of the other pitch strategy, then other meters. */
export function pickVariants(ranked, limit = 4) {
  const out = [];
  const seen = new Set();
  function add(item) {
    if (!item) return;
    const key = [
      item.strategy,
      item.meter,
      item.beatScale || 1,
      item.leadMode || "",
      item.swing ? 1 : 0,
      item.anacrusisSlots || 0
    ].join("|");
    if (seen.has(key)) return;
    seen.add(key);
    out.push(item);
  }
  if (!ranked.length) return out;
  add(ranked[0]);
  add(ranked.find((item) => item.strategy !== ranked[0].strategy));
  ranked.forEach((item) => {
    if (out.length < limit) add(item);
  });
  return out;
}
