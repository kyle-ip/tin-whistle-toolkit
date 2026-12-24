export function stripDecorations(music) {
  return String(music || "")
    .replace(/![^!\n]*!/g, "")
    .replace(/"[^"\n]*"/g, "")
    .replace(/\+[^+]*\+/g, "")
    .replace(/(^|[\s|])H(?=[\s|]|$)/g, "$1");
}

function normalizeMusic(music) {
  return stripDecorations(music)
    .replace(/\\\s*/g, " ")
    .replace(/\r/g, "")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function endingNumbers(mark) {
  const nums = String(mark || "").match(/\d+/g);
  return nums ? nums.map(Number) : [];
}

export function tokenizeAbc(music) {
  const src = normalizeMusic(music);
  const tokens = [];
  let i = 0;
  let buf = "";
  const flush = () => {
    const text = buf.replace(/\s+/g, " ").trim();
    if (text) tokens.push({ t: "bar", text });
    buf = "";
  };
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1] || "";
    if (ch === "|" || (ch === ":" && (next === "|" || next === ":"))) {
      flush();
      let mark = "";
      while (i < src.length) {
        const c = src[i];
        const n = src[i + 1] || "";
        if (c === "[" && /\d/.test(n)) break;
        if (c === "|" || c === ":") {
          mark += c;
          i++;
          continue;
        }
        if (c === "]" && mark.includes("|")) {
          mark += c;
          i++;
          break;
        }
        if (c === "[" && n === "|") {
          mark += c;
          i++;
          continue;
        }
        break;
      }
      if (mark) tokens.push({ t: "line", mark });
      continue;
    }
    if (ch === "[" && /\d/.test(next)) {
      flush();
      let mark = "[";
      i++;
      while (i < src.length && /[\d,\-]/.test(src[i])) {
        mark += src[i];
        i++;
      }
      tokens.push({ t: "end", mark, nums: endingNumbers(mark) });
      continue;
    }
    if (ch === "]" && next === "|") {
      flush();
      tokens.push({ t: "line", mark: "]|" });
      i += 2;
      continue;
    }
    buf += ch;
    i++;
  }
  flush();
  return tokens;
}

function isClose(mark) {
  return /:\|/.test(mark) || mark === ":" || mark.includes("::") || mark.includes(":|:");
}

function isOpen(mark) {
  return /\|:/.test(mark) || mark === ":" || mark.includes("::") || mark.includes(":|:");
}

function isSection(mark) {
  return mark === "||" || mark === "|]" || mark === "]|" || mark === "[|";
}

export function expandRepeats(music) {
  const tokens = tokenizeAbc(music);
  const out = [];
  let i = 0;
  let guard = 0;
  let repeatStart = 0;
  let pass = 1;
  let volta = null;
  let skipping = false;

  while (i < tokens.length && guard++ < 200000) {
    const tok = tokens[i];
    if (tok.t === "end") {
      volta = tok.nums;
      skipping = volta.length > 0 && volta.indexOf(pass) < 0;
      i++;
      continue;
    }
    if (tok.t === "bar") {
      if (!skipping) out.push(tok.text);
      i++;
      continue;
    }
    const mark = tok.mark || "";
    if (skipping && isClose(mark)) {
      skipping = false;
      volta = null;
      i++;
      continue;
    }
    if (skipping) {
      i++;
      continue;
    }
    if (isClose(mark)) {
      if (pass === 1) {
        pass = 2;
        volta = null;
        i = repeatStart;
        continue;
      }
      pass = 1;
      volta = null;
      skipping = false;
      repeatStart = i + 1;
      i++;
      continue;
    }
    if (isOpen(mark)) {
      repeatStart = i + 1;
      pass = 1;
      volta = null;
      i++;
      continue;
    }
    if (isSection(mark)) {
      repeatStart = i + 1;
      pass = 1;
      volta = null;
      skipping = false;
      i++;
      continue;
    }
    if (mark === "|") {
      i++;
      continue;
    }
    i++;
  }
  return out.filter(Boolean);
}

const SCALE = ["C", "D", "E", "F", "G", "A", "B"];

function shiftNote(note, steps) {
  const match = /^([\^_=]*)([A-Ga-g])([,']*)$/.exec(note);
  if (!match) return note;
  const letter = match[2].toUpperCase();
  let index = SCALE.indexOf(letter);
  let octave = match[2] === match[2].toLowerCase() ? 1 : 0;
  octave += (match[3].match(/'/g) || []).length;
  octave -= (match[3].match(/,/g) || []).length;
  index += steps;
  while (index > 6) {
    index -= 7;
    octave += 1;
  }
  while (index < 0) {
    index += 7;
    octave -= 1;
  }
  const outLetter = octave >= 1 ? SCALE[index].toLowerCase() : SCALE[index];
  const marks = octave >= 2 ? "'".repeat(octave - 1) : octave <= -1 ? ",".repeat(-octave) : "";
  return outLetter + marks;
}

export function parseMacros(lines) {
  const macros = [];
  for (const line of lines) {
    const match = /^m:\s*(\S+)\s*=\s*(.+)$/.exec(String(line || "").trim());
    if (match) macros.push({ pattern: match[1], replacement: match[2].trim() });
  }
  macros.sort((a, b) => b.pattern.length - a.pattern.length);
  return macros;
}

export function expandMacros(music, macros) {
  let text = String(music || "");
  const defined = new Set((macros || []).map((macro) => macro.pattern[0]));
  for (const macro of macros || []) {
    let source = "";
    for (const ch of macro.pattern) {
      source += ch === "n" ? "([\\^_=]*[A-Ga-g][,']*)" : ch.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }
    const re = new RegExp(source, "g");
    text = text.replace(re, (full, note) => macro.replacement
      .replace(/n/g, note)
      .replace(/o/g, shiftNote(note, 1))
      .replace(/m/g, shiftNote(note, -1)));
  }
  if (!defined.has("T")) text = text.replace(/T(?=[\^_=]*[A-Ga-g])/g, "(3");
  else text = text.replace(/T(?=[\^_=]*[A-Ga-g])/g, "");
  if (!defined.has("M")) text = text.replace(/M(?=[\^_=]*[A-Ga-g])/g, "(3");
  else text = text.replace(/M(?=[\^_=]*[A-Ga-g])/g, "");
  return text;
}

export function reduceChords(bar) {
  return String(bar || "")
    .replace(/\[([^\]\s][^\]]*)\]/g, (_, inner) => {
      if (/^\d/.test(inner)) return "";
      const notes = inner.match(/[\^_=]*[A-Ga-g][,']*/g);
      return notes && notes.length ? notes[notes.length - 1] : "";
    })
    .replace(/[|\]]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
