const PRACTICE_IDS = ["practice-one", "practice-two", "practice-three"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function isPracticeTune(item) {
  return PRACTICE_IDS.indexOf(item && item.id) >= 0;
}

export function catalogSortKey(title) {
  return String(title || "")
    .replace(/^(the|a)\s+/i, "")
    .trim();
}

export function catalogLetter(title) {
  const key = catalogSortKey(title);
  const ch = key.charAt(0).toUpperCase();
  return /[A-Z]/.test(ch) ? ch : "#";
}

export function catalogMatches(item, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  const en = String((item && item.title) || "").toLowerCase();
  const zh = String((item && item.titleZh) || "").toLowerCase();
  return en.indexOf(q) >= 0 || zh.indexOf(q) >= 0;
}

export function catalogLetters() {
  return LETTERS.slice();
}

export function letterFromHash(hash) {
  const match = /^#letter-([A-Z])$/.exec(String(hash || ""));
  return match ? match[1] : "";
}

export function isLibraryHash(hash) {
  return hash === "#library" || !!letterFromHash(hash);
}

export function groupedCatalog(tunes, query) {
  const practice = [];
  const rest = [];
  (tunes || []).forEach(function (item) {
    if (!catalogMatches(item, query)) return;
    if (isPracticeTune(item)) practice.push(item);
    else rest.push(item);
  });
  practice.sort(function (a, b) {
    return PRACTICE_IDS.indexOf(a.id) - PRACTICE_IDS.indexOf(b.id);
  });
  rest.sort(function (a, b) {
    const keyCmp = catalogSortKey(a.title).localeCompare(catalogSortKey(b.title), "en", {
      sensitivity: "base"
    });
    if (keyCmp) return keyCmp;
    return String(a.title || "").localeCompare(String(b.title || ""), "en", {
      sensitivity: "base"
    });
  });
  const groups = [];
  rest.forEach(function (item) {
    const letter = catalogLetter(item.title);
    const last = groups[groups.length - 1];
    if (!last || last.letter !== letter) groups.push({ letter: letter, tunes: [item] });
    else last.tunes.push(item);
  });
  return { practice: practice, groups: groups };
}
