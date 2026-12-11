const AXES = ["pitch", "meter", "rhythm", "ornament", "key", "octave"];
const OPS = ["setPitch", "setDuration", "drop", "markOrnament", "setMeter", "setKey", "setOctave"];

const SYSTEM = [
  "You edit a tin whistle draft. You do not hear the recording.",
  "Change only notes listed in review.flagged, and meter, key, or octave only when that axis is not ok.",
  "If review.verdict is blocked, return verdict keep and an empty ops list.",
  "If an axis is ok, do not change it.",
  "Return one JSON object and no other text.",
  "Shape: {\"verdict\":\"keep\"|\"revise\",\"summary\":\"one or two sentences\",\"findings\":[{\"axis\":\"pitch\"|\"meter\"|\"rhythm\"|\"ornament\"|\"key\"|\"octave\",\"status\":\"ok\"|\"fix\",\"detail\":\"short\"}],\"plan\":{\"ops\":[]}}",
  "Ops are only setPitch {note,midi}, setDuration {note,slots}, drop {note}, markOrnament {note,kind:cut|tap|roll|none}, setMeter {meter}, setKey {key}, setOctave {delta:-1|0|1}.",
  "markOrnament cut or tap removes that note's duration and attaches it as a grace on the next note.",
  "Write summary and detail in the language given by lang.",
  "Prefer the smallest edit. verdict keep requires an empty ops list."
].join(" ");

export function scoreAbc(tune) {
  const lines = tune.lines || [];
  const body = lines.map(function (line) { return line.abc || ""; }).join("\n");
  return "X:1\nM:" + tune.meter + "\nL:" + (tune.unit || "1/16") + "\nQ:" + (tune.tempoQ || "1/4=90") + "\nK:" + tune.key + "\n" + body;
}

function flagsOf(note) {
  let flags = "";
  if (note.unsure) flags += "u";
  if (note.suspect) flags += "s";
  if (note.roll) flags += "r";
  const graces = note.graces || [];
  if (graces.some(function (grace) { return grace.type === "cut"; })) flags += "c";
  if (graces.some(function (grace) { return grace.type === "tap"; })) flags += "t";
  return flags;
}

function slotsOf(tune, index) {
  const tokens = tune.draft && tune.draft.tokens || [];
  const sum = tokens.reduce(function (acc, token) {
    return token.note === index ? acc + token.slots : acc;
  }, 0);
  return sum || 1;
}

function midiOf(tune, index) {
  const tokens = tune.draft && tune.draft.tokens || [];
  const token = tokens.find(function (item) { return item.note === index && item.midi != null; });
  if (token) return token.midi;
  const note = tune.draft.notes[index];
  const octave = tune.draft.octave || 0;
  return Math.round(note.pitch + octave * 12);
}

function barOf(slot, perBar) {
  if (slot < 0) return { bar: 0, beat: slot };
  return { bar: Math.floor(slot / perBar) + 1, beat: slot % perBar };
}

export function buildPayload(tune, lang) {
  const draft = tune.draft || {};
  const review = draft.review || { verdict: "ask", axes: [], flagged: [], sentNotes: [], omitted: 0, alts: [] };
  const notes = draft.notes || [];
  const slots = draft.slots || [];
  const perBar = draft.grid && draft.grid.slotsPerBar || 16;
  const sent = new Set(review.sentNotes || review.flagged || []);
  const rows = notes.map(function (note, index) {
    const place = barOf(slots[index] || 0, perBar);
    return [index, place.bar, place.beat, midiOf(tune, index), slotsOf(tune, index), flagsOf(note)];
  });
  const globals = (review.alts || []).filter(function (alt) { return alt && alt.axis; });
  const noted = (review.alts || []).filter(function (alt) {
    return alt && alt.note != null && sent.has(alt.note);
  });
  return {
    lang: lang === "zh" ? "zh" : "en",
    score: scoreAbc(tune),
    notes: rows,
    review: {
      verdict: review.verdict,
      axes: (review.axes || []).map(function (axis) {
        return { id: axis.id, ok: !!axis.ok, value: axis.value, reason: axis.reason };
      }),
      flagged: (review.sentNotes || review.flagged || []).slice(),
      omitted: review.omitted || 0
    },
    alts: globals.concat(noted)
  };
}

export function buildLlmMessages(tune, lang) {
  const payload = buildPayload(tune, lang);
  return {
    payload: payload,
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: JSON.stringify(payload) }
    ]
  };
}

export function parseLlmResponse(text) {
  let raw = String(text || "").trim();
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) raw = fence[1].trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) {
    const error = new Error("parse");
    error.code = "parse";
    throw error;
  }
  let data;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch (err) {
    const error = new Error("parse");
    error.code = "parse";
    throw error;
  }
  if (!data || (data.verdict !== "keep" && data.verdict !== "revise")) failShape();
  if (typeof data.summary !== "string") failShape();
  if (!Array.isArray(data.findings) || !data.plan || !Array.isArray(data.plan.ops)) failShape();
  if (data.verdict === "keep" && data.plan.ops.length) failShape();
  data.findings = data.findings.filter(function (item) {
    return item && AXES.indexOf(item.axis) >= 0 && (item.status === "ok" || item.status === "fix");
  }).map(function (item) {
    return {
      axis: item.axis,
      status: item.status,
      detail: typeof item.detail === "string" ? item.detail : ""
    };
  });
  data.plan.ops = data.plan.ops.filter(function (op) { return op && OPS.indexOf(op.op) >= 0; });
  return data;
}

function failShape() {
  const error = new Error("shape");
  error.code = "shape";
  throw error;
}
