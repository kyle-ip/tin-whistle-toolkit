const PRACTICE_IDS = ["practice-one", "practice-two", "practice-three"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const TAG_GROUPS = {
  type: ["practice", "jig", "reel", "hornpipe", "slip-jig", "polka", "slide", "air", "waltz", "song", "carol", "march"],
  collection: ["irish", "scottish", "english", "christmas", "classical", "film", "game", "anime", "pop", "original"],
  level: ["beginner", "intermediate"]
};

export const TAG_LABELS = {
  practice: { zh: "练习", en: "Practice" },
  jig: { zh: "吉格", en: "Jig" },
  reel: { zh: "里尔", en: "Reel" },
  hornpipe: { zh: "角笛舞曲", en: "Hornpipe" },
  "slip-jig": { zh: "滑吉格", en: "Slip jig" },
  polka: { zh: "波尔卡", en: "Polka" },
  slide: { zh: "滑步舞曲", en: "Slide" },
  air: { zh: "慢板", en: "Air" },
  waltz: { zh: "圆舞曲", en: "Waltz" },
  song: { zh: "歌曲", en: "Song" },
  carol: { zh: "颂歌", en: "Carol" },
  march: { zh: "进行曲", en: "March" },
  irish: { zh: "爱尔兰", en: "Irish" },
  scottish: { zh: "苏格兰", en: "Scottish" },
  english: { zh: "英格兰", en: "English" },
  christmas: { zh: "圣诞", en: "Christmas" },
  classical: { zh: "古典", en: "Classical" },
  film: { zh: "影视", en: "Film" },
  game: { zh: "游戏", en: "Game" },
  anime: { zh: "动画", en: "Anime" },
  pop: { zh: "流行", en: "Pop" },
  original: { zh: "原创", en: "Original" },
  beginner: { zh: "入门", en: "Beginner" },
  intermediate: { zh: "进阶", en: "Intermediate" }
};

export function tagLabel(id, lang) {
  const row = TAG_LABELS[id];
  if (!row) return id;
  return lang === "zh" ? row.zh : row.en;
}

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

function tagSearchText(item) {
  const tags = (item && item.tags) || [];
  return tags.map(function (id) {
    const row = TAG_LABELS[id] || {};
    return [id, row.zh || "", row.en || ""].join(" ");
  }).join(" ").toLowerCase();
}

export function catalogSearchText(item) {
  return [
    String((item && item.title) || "").toLowerCase(),
    String((item && item.titleZh) || "").toLowerCase(),
    tagSearchText(item)
  ].join("\n");
}

export function catalogMatches(item, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  if (item && item.searchText) return item.searchText.indexOf(q) >= 0;
  const en = String((item && item.title) || "").toLowerCase();
  const zh = String((item && item.titleZh) || "").toLowerCase();
  if (en.indexOf(q) >= 0 || zh.indexOf(q) >= 0) return true;
  return tagSearchText(item).indexOf(q) >= 0;
}

function selectedIn(filters, group) {
  const chosen = filters && filters[group];
  if (!chosen || !chosen.length) return null;
  return chosen;
}

export function catalogFilterMatch(item, filters) {
  const tags = (item && item.tags) || [];
  const groups = ["type", "collection", "level"];
  for (let i = 0; i < groups.length; i++) {
    const group = groups[i];
    const chosen = selectedIn(filters, group);
    if (!chosen) continue;
    const ids = TAG_GROUPS[group];
    const hit = chosen.some(function (id) {
      return ids.indexOf(id) >= 0 && tags.indexOf(id) >= 0;
    });
    if (!hit) return false;
  }
  return true;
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

function compareCatalogItems(a, b) {
  const keyCmp = String(a.sortKey || catalogSortKey(a.title)).localeCompare(
    String(b.sortKey || catalogSortKey(b.title)),
    "en",
    { sensitivity: "base" }
  );
  if (keyCmp) return keyCmp;
  return String(a.title || "").localeCompare(String(b.title || ""), "en", {
    sensitivity: "base"
  });
}

export function prepareCatalogItem(item) {
  if (!item) return item;
  item.sortKey = catalogSortKey(item.title);
  item.letter = catalogLetter(item.title);
  item.searchText = catalogSearchText(item);
  return item;
}

export function prepareCatalog(tunes) {
  const list = tunes || [];
  list.forEach(prepareCatalogItem);
  list.sort(function (a, b) {
    const aPractice = isPracticeTune(a);
    const bPractice = isPracticeTune(b);
    if (aPractice || bPractice) {
      if (aPractice && bPractice) {
        return PRACTICE_IDS.indexOf(a.id) - PRACTICE_IDS.indexOf(b.id);
      }
      return aPractice ? -1 : 1;
    }
    return compareCatalogItems(a, b);
  });
  list.catalogPrepared = true;
  return list;
}

export function groupedCatalog(tunes, query, filters) {
  const practice = [];
  const rest = [];
  const prepared = !!(tunes && tunes.catalogPrepared);
  (tunes || []).forEach(function (item) {
    if (!catalogMatches(item, query)) return;
    if (!catalogFilterMatch(item, filters)) return;
    if (isPracticeTune(item)) practice.push(item);
    else rest.push(item);
  });
  if (!prepared) {
    practice.sort(function (a, b) {
      return PRACTICE_IDS.indexOf(a.id) - PRACTICE_IDS.indexOf(b.id);
    });
    rest.sort(compareCatalogItems);
  }
  const groups = [];
  rest.forEach(function (item) {
    const letter = item.letter || catalogLetter(item.title);
    const last = groups[groups.length - 1];
    if (!last || last.letter !== letter) groups.push({ letter: letter, tunes: [item] });
    else last.tunes.push(item);
  });
  return { practice: practice, groups: groups };
}
