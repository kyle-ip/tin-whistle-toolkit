import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { WHISTLE_TUNES } from "../src/tunes.js";
import { expandMacros, expandRepeats, parseMacros, reduceChords } from "./abc-expand.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const abcRoot = join(process.env.TEMP || "/tmp", "oneill-abc");
const tuneDir = join(root, "src", "tunes");
const htmlDir = join(root, "tunes");

const ALIASES = {
  "kesh": ["mountaineers march", "mountaineer march"],
  "morrisons jig": ["paddy stacks fancy", "paddy stacks fancy jig", "paddy stack fancy"],
  "lilting banshee": ["miller of glanmire"],
  "silver spear": ["silver tip"],
  "maid behind bar": ["green mountain", "kiss maid behind barrel"],
  "little beggarman": ["redhaired boy", "red haired boy"],
  "foxhunter": ["fox hunters jig", "fox hunter jig", "foxhunters jig"],
  "boys of ballisodare": ["boys of ballysadare"],
  "tabhair dom do lamh": ["give me your hand"],
  "swallowtail": ["swallows tail"],
  "tripping up stairs": ["trip it up stairs"],
  "miss mcleods": ["miss mcleods reel", "miss mclouds reel", "miss mclouds"],
  "rolling in ryegrass": ["rolling on ryegrass"],
  "danny boy": ["drimoleague fair", "londonderry air"],
  "molly malone": ["sweet molly malone"],
  "fanny power": ["planxty fanny powers", "planxty fanny power"],
  "down by salley gardens": ["mourne shore", "maids of mourne shore", "salley gardens"],
  "connaughtmans rambles": ["connachtmans rambles"],
  "chief oneills favourite": ["chief oneills favorite"],
  "parting glass": ["parting glass"]
};

const WORDS = {
  the: "", a: "", an: "", of: "的", and: "与", in: "在", on: "在", to: "到", for: "为",
  my: "我的", your: "你的", his: "他的", her: "她的", old: "老", young: "年轻的",
  new: "新", big: "大", little: "小", good: "好", fair: "美丽的", bonnie: "漂亮的",
  bonny: "漂亮的", merry: "快乐的", happy: "快乐的", wild: "狂野的", green: "绿色的",
  black: "黑", white: "白", red: "红", brown: "棕", yellow: "黄", blue: "蓝",
  jig: "吉格", reel: "里尔", hornpipe: "角笛舞曲", march: "进行曲", air: "慢板",
  slip: "滑", dance: "舞曲", song: "歌", tune: "曲",
  boy: "男孩", boys: "男孩们", girl: "姑娘", girls: "姑娘们", lass: "姑娘", lasses: "姑娘们",
  maid: "姑娘", maids: "姑娘们", lady: "女士", ladies: "女士们", wife: "妻子",
  man: "人", woman: "女人", widow: "寡妇", priest: "神父", piper: "风笛手",
  fiddler: "提琴手", sailor: "水手", soldier: "士兵", farmer: "农夫", miller: "磨坊主",
  smith: "铁匠", tailor: "裁缝", weaver: "织工", beggar: "乞丐", rover: "流浪者",
  house: "房子", home: "家", road: "路", street: "街", bridge: "桥", hill: "山",
  mountain: "山", glen: "峡谷", valley: "山谷", river: "河", lake: "湖", lough: "湖",
  island: "岛", shore: "岸", bay: "湾", wood: "树林", woods: "树林", field: "田野",
  garden: "花园", castle: "城堡", town: "镇", village: "村庄", fair: "集市",
  wedding: "婚礼", farewell: "告别", lament: "挽歌", welcome: "欢迎", dream: "梦",
  love: "爱", heart: "心", hand: "手", eye: "眼睛", morning: "早晨", night: "夜晚",
  day: "白天", summer: "夏天", winter: "冬天", spring: "春天", harvest: "收获",
  wind: "风", rain: "雨", snow: "雪", sun: "太阳", moon: "月亮", star: "星",
  bird: "鸟", lark: "云雀", blackbird: "乌鸫", goose: "鹅", geese: "鹅群",
  horse: "马", pony: "小马", cow: "牛", sheep: "羊", dog: "狗", cat: "猫",
  pig: "猪", fox: "狐狸", hare: "野兔", fish: "鱼",
  whisky: "威士忌", whiskey: "威士忌", ale: "麦芽酒", beer: "啤酒", punch: "潘趣酒",
  jug: "壶", cup: "杯", glass: "杯", bottle: "瓶", pipe: "烟斗",
  jacket: "外套", coat: "外套", shoe: "鞋", shoes: "鞋", hat: "帽子",
  ireland: "爱尔兰", irish: "爱尔兰", dublin: "都柏林", cork: "科克", galway: "戈尔韦",
  limerick: "利默里克", kerry: "凯里", sligo: "斯莱戈", mayo: "梅奥", clare: "克莱尔",
  donegal: "多尼戈尔", tyrone: "蒂龙", antrim: "安特里姆", down: "当",
  scotland: "苏格兰", scottish: "苏格兰", england: "英格兰", wales: "威尔士",
  america: "美国", california: "加利福尼亚",
  paddy: "帕迪", johnny: "约翰尼", mary: "玛丽", molly: "莫莉", kitty: "基蒂",
  peggy: "佩吉", betty: "贝蒂", nancy: "南希", sally: "萨莉", jenny: "珍妮",
  jackson: "杰克逊", carolan: "卡罗兰", oneill: "奥尼尔", "o'neill": "奥尼尔"
};

function norm(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’‘]/g, "")
    .replace(/favourite/g, "favorite")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\b(1st|2nd|3rd|first|second|third|setting)\b/g, " ")
    .replace(/\bno\.?\s*\d+\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function slug(title) {
  const base = String(title || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "tune";
}

function transliterate(word) {
  const table = {
    a: "阿", b: "布", c: "克", d: "德", e: "埃", f: "夫", g: "格", h: "赫",
    i: "伊", j: "杰", k: "克", l: "尔", m: "姆", n: "恩", o: "奥", p: "普",
    q: "克", r: "尔", s: "斯", t: "特", u: "乌", v: "夫", w: "乌", x: "克斯",
    y: "伊", z: "兹"
  };
  return String(word || "").toLowerCase().split("").map((ch) => table[ch] || "").join("") || word;
}

function titleZh(title) {
  const words = String(title || "").replace(/['’]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean);
  const out = words.map((word) => {
    const key = word.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(WORDS, key)) return WORDS[key];
    return word;
  }).filter(Boolean);
  return out.join("") || title;
}

function parseAbc(text, file) {
  const lines = String(text || "").replace(/\r/g, "").split("\n");
  const headers = {};
  const macros = [];
  const body = [];
  let inBody = false;
  for (let line of lines) {
    line = line.replace(/%.*$/, "").trimEnd();
    if (!line.trim()) continue;
    if (/^m:/.test(line)) {
      macros.push(line);
      continue;
    }
    const header = /^([A-Za-z]):\s*(.*)$/.exec(line);
    if (!inBody && header) {
      const key = header[1];
      const value = header[2].trim();
      if (key === "K") {
        headers.K = value;
        inBody = true;
      } else if (key === "T" && headers.T) {
        // Keep the first title; later T: lines are alternate names.
      } else if (!headers[key]) headers[key] = value;
      else headers[key] += " " + value;
      continue;
    }
    if (/^[A-Za-z]:/.test(line) && !/^K:/.test(line)) continue;
    if (/^w:/.test(line) || /^W:/.test(line)) continue;
    body.push(line.replace(/\\$/, ""));
  }
  return {
    file,
    title: cleanTitle(headers.T || file),
    meter: headers.M || "4/4",
    unit: headers.L || "1/8",
    key: headers.K || "C",
    tempo: headers.Q || "",
    rhythm: headers.R || "",
    origin: headers.O || "",
    source: headers.B || headers.S || "",
    music: expandMacros(body.join(" "), parseMacros(macros))
  };
}

function titleCase(title) {
  const small = new Set(["a", "an", "the", "of", "and", "in", "on", "to", "for", "from", "with"]);
  return String(title || "").trim().split(/\s+/).filter(Boolean).map((word, index) => {
    const lower = word.toLowerCase();
    if (index > 0 && small.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }).join(" ");
}

function cleanTitle(title) {
  let text = String(title || "")
    .replace(/\s*\([^)]*#?\d[^)]*\)\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const swapped = /^(.*),\s*(A|An|The)$/i.exec(text);
  if (swapped) text = swapped[2] + " " + swapped[1];
  const primary = /^(.*),\s*(?:The|A|An)\s+.+$/i.exec(text);
  if (primary) text = primary[1];
  return titleCase(text);
}

function normalizeKey(raw) {
  let key = String(raw || "C").trim();
  key = key.replace(/\s+/g, " ");
  const map = {
    "g minor": "Gm", "d minor": "Dm", "a minor": "Am", "e minor": "Em",
    "c minor": "Cm", "b minor": "Bm", "f minor": "Fm", "f# minor": "F#m",
    "g dorian": "Gdor", "d dorian": "Ddor", "a dorian": "Ador", "e dorian": "Edor",
    "g mixolydian": "Gmix", "d mixolydian": "Dmix", "a mixolydian": "Amix",
    "e minor": "Em", "a minor": "Am", "g minor": "Gm",
    "b flat major": "Bb", "e minor": "Em"
  };
  const lower = key.toLowerCase();
  if (map[lower]) return map[lower];
  key = key.replace(/minor/i, "m").replace(/min/i, "m").replace(/dorian/i, "dor")
    .replace(/mixolydian/i, "mix").replace(/lydian/i, "lyd").replace(/phrygian/i, "phr")
    .replace(/major/i, "").replace(/\s+/g, "");
  key = key.replace(/min$/i, "m").replace(/n$/i, "");
  const parsed = /^([A-Ga-g][#b]?)(m|dor|mix|lyd|phr)?$/i.exec(key);
  if (parsed) {
    const rootName = parsed[1][0].toUpperCase() + parsed[1].slice(1);
    const mode = (parsed[2] || "").toLowerCase();
    return rootName + mode;
  }
  const loose = /^([A-G][#b]?)/i.exec(key);
  return loose ? loose[1][0].toUpperCase() + loose[1].slice(1) : "C";
}

function normalizeMeter(raw) {
  let meter = String(raw || "4/4").trim().replace("’", "/").replace(".", "/");
  if (/^c\|$/i.test(meter)) return "2/2";
  if (/^c$/i.test(meter)) return "4/4";
  if (/12\/8/.test(meter)) return "12/8";
  if (/^\d+\/\d+$/.test(meter)) return meter;
  return "4/4";
}

function normalizeUnit(raw) {
  const unit = String(raw || "1/8").trim();
  if (unit.startsWith("1/16")) return "1/16";
  if (unit.startsWith("1/4")) return "1/4";
  return "1/8";
}

function typeOf(tune) {
  const rhythm = (tune.rhythm || "").toLowerCase();
  const meter = normalizeMeter(tune.meter);
  if (/slip|hop jig|hop\/slip/.test(rhythm) || meter === "9/8") return "slip-jig";
  if (/hornpipe/.test(rhythm)) return "hornpipe";
  if (/reel/.test(rhythm)) return "reel";
  if (/jig/.test(rhythm) || meter === "6/8") return "jig";
  if (/march/.test(rhythm)) return "march";
  if (/waltz/.test(rhythm)) return "waltz";
  if (meter === "3/4") return "air";
  if (/polka/.test(rhythm)) return "polka";
  if (/slide/.test(rhythm) || meter === "12/8") return "slide";
  if (/set dance|long dance/.test(rhythm)) {
    if (meter === "9/8") return "slip-jig";
    if (meter === "6/8") return "jig";
    return "hornpipe";
  }
  if (/air|song|carolan|planxty|lament/.test(rhythm)) return "air";
  if (meter === "2/4" || meter === "4/4" || meter === "2/2") return "air";
  return "air";
}

function collectionOf(tune) {
  const blob = (tune.title + " " + tune.origin + " " + tune.source).toLowerCase();
  if (/scotland|scottish|strathspey|tull?och|caledonia|glasgow|edinburgh|highland/.test(blob)) return "scottish";
  if (/devonshire|dorsetshire|england|english|nelson|stage hornpipe/.test(blob)) return "english";
  return "irish";
}

function sameBars(a, b) {
  return a.length === b.length && a.every((bar, i) => bar.replace(/\s+/g, "") === b[i].replace(/\s+/g, ""));
}

function alreadyRepeated(bars) {
  if (bars.length >= 16 && bars.length % 4 === 0) {
    const q = bars.length / 4;
    if (sameBars(bars.slice(0, q), bars.slice(q, q * 2)) && sameBars(bars.slice(q * 2, q * 3), bars.slice(q * 3))) return true;
  }
  if (bars.length >= 8 && bars.length % 2 === 0) {
    const half = bars.length / 2;
    if (sameBars(bars.slice(0, half), bars.slice(half))) return true;
  }
  return false;
}

function writeDanceRepeats(bars) {
  if (alreadyRepeated(bars)) return bars;
  if (bars.length <= 8) return bars.concat(bars);
  if (bars.length <= 18 && bars.length % 2 === 0) {
    const half = bars.length / 2;
    const left = bars.slice(0, half);
    const right = bars.slice(half);
    if (left.length >= 4 && right.length >= 4 && !sameBars(left, right)) {
      return left.concat(left, right, right);
    }
  }
  return bars;
}

function layout(bars) {
  const lines = [];
  for (let i = 0; i < bars.length; i += 4) {
    const chunk = bars.slice(i, i + 4).map(reduceChords);
    lines.push({
      label: i === 0 ? "A" : i === 8 || (bars.length > 8 && i === Math.ceil(bars.length / 2 / 4) * 4) ? "" : "",
      abc: chunk.join(" | ") + " |"
    });
  }
  if (lines.length) {
    lines[0].label = "A";
    const mid = Math.floor(lines.length / 2);
    if (lines.length > 2) lines[mid].label = "B";
  }
  return lines;
}

function pitchSpan(bars, unit) {
  const text = bars.join(" ");
  const notes = text.match(/[\^_=]*[A-Ga-g][,']*/g) || [];
  const pc = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let min = 999;
  let max = -999;
  let accidentals = 0;
  for (const raw of notes) {
    const m = /^([\^_=]*)([A-Ga-g])([,']*)$/.exec(raw);
    if (!m) continue;
    if (m[1]) accidentals++;
    let midi = 60 + pc[m[2].toUpperCase()];
    if (m[2] === m[2].toLowerCase()) midi += 12;
    midi += (m[3].match(/'/g) || []).length * 12;
    midi -= (m[3].match(/,/g) || []).length * 12;
    if (unit === "1/16") {
      // pitch only
    }
    min = Math.min(min, midi);
    max = Math.max(max, midi);
  }
  if (min === 999) return { min: 62, max: 74, accidentals: 0, span: 12 };
  return { min, max, accidentals, span: max - min };
}

function noteName(midi) {
  const names = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
  const name = names[((midi % 12) + 12) % 12];
  const oct = Math.floor(midi / 12) - 1;
  return name + oct;
}

function keyLabel(key, lang) {
  const raw = normalizeKey(key);
  const root = raw.replace(/(m|dor|mix|lyd|phr)$/i, "");
  const mode = raw.slice(root.length).toLowerCase();
  const pretty = root.replace("#", "♯").replace("b", "♭");
  if (lang === "zh") {
    if (mode === "m") return pretty + " 小调";
    if (mode === "dor") return pretty + " 多利亚";
    if (mode === "mix") return pretty + " 混合利底亚";
    if (mode === "lyd") return pretty + " 利底亚";
    if (mode === "phr") return pretty + " 弗里几亚";
    return pretty + " 大调";
  }
  if (mode === "m") return pretty + " minor";
  if (mode === "dor") return pretty + " dorian";
  if (mode === "mix") return pretty + " mixolydian";
  if (mode === "lyd") return pretty + " lydian";
  if (mode === "phr") return pretty + " phrygian";
  return pretty + " major";
}

function tempoFor(type, meter, given) {
  if (given && /\d/.test(given)) {
    const q = given.replace(/^.*?(\d+\/\d+\s*=\s*\d+).*$/, "$1").replace(/\s+/g, "");
    if (/\d+\/\d+=\d+/.test(q)) return q;
  }
  if (type === "jig" || type === "slip-jig" || type === "slide") return "3/8=112";
  if (type === "reel") return "1/4=108";
  if (type === "hornpipe") return "1/4=96";
  if (type === "march") return "1/4=100";
  if (type === "waltz") return "1/4=120";
  if (meter === "6/8" || meter === "9/8" || meter === "12/8") return "3/8=84";
  return "1/4=76";
}

function tempoMeta(tempoQ, meter) {
  const m = /(\d+)\/(\d+)=(\d+)/.exec(tempoQ) || [0, 1, 4, 90];
  const unit = Number(m[1]) / Number(m[2]);
  const bpm = Number(m[3]);
  const quarterBpm = Math.round(bpm * (unit / 0.25));
  const beatFactor = meter === "6/8" || meter === "9/8" || meter === "12/8" || meter === "3/8" ? 1.5 : 1;
  return { quarterBpm, beatFactor };
}

function fingerprint(bars) {
  return bars.join(" ").replace(/[^A-Ga-g]/g, "").toLowerCase().slice(0, 48);
}

function similar(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const n = Math.min(a.length, b.length, 32);
  if (n < 12) return false;
  let same = 0;
  for (let i = 0; i < n; i++) if (a[i] === b[i]) same++;
  return same / n >= 0.72;
}

function loadDir(dir, book) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => name.endsWith(".abc")).map((name) => {
    const parsed = parseAbc(readFileSync(join(dir, name), "utf8"), name);
    parsed.book = book;
    const num = /^(\d+)/.exec(name);
    parsed.number = num ? Number(num[1]) : 0;
    return parsed;
  });
}

function pick1850(tunes) {
  const byNum = new Map();
  for (const tune of tunes) {
    const prev = byNum.get(tune.number);
    if (!prev) {
      byNum.set(tune.number, tune);
      continue;
    }
    const score = (item) => (item.file.includes("_np") ? 2 : 0) + (item.music.length > 40 ? 1 : 0);
    if (score(tune) > score(prev)) byNum.set(tune.number, tune);
  }
  return [...byNum.values()];
}

function bookLabel(tune) {
  if (tune.book === "1001") return "O'Neill, The Dance Music of Ireland (1907), no. " + tune.number;
  if (tune.book === "1850") return "O'Neill, The Music of Ireland (1903), no. " + tune.number;
  return "O'Neill, Waifs and Strays of Gaelic Melody (1922)" + (tune.number ? ", no. " + tune.number : "");
}

function bookLabelZh(tune) {
  if (tune.book === "1001") return "O'Neill《The Dance Music of Ireland》（1907）第 " + tune.number + " 首";
  if (tune.book === "1850") return "O'Neill《The Music of Ireland》（1903）第 " + tune.number + " 首";
  return "O'Neill《Waifs and Strays of Gaelic Melody》（1922）" + (tune.number ? "第 " + tune.number + " 首" : "");
}

function htmlFor(id, title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <title>${title.replace(/</g, "")}</title>
</head>
<body data-page="tune" data-tune="${id}">
  <div id="app"></div>
  <script src="../vendor/abcjs-basic-min.js"></script>
  <script type="module" src="/src/main.js"></script>
</body>
</html>
`;
}

function buildTune(parsed, id, title, titleZhValue) {
  const meter = normalizeMeter(parsed.meter);
  const unit = normalizeUnit(parsed.unit);
  const key = normalizeKey(parsed.key);
  const type = typeOf(parsed);
  let bars = expandRepeats(parsed.music).map(reduceChords).filter(Boolean);
  if (bars.length < 2) return null;
  const dance = ["jig", "reel", "hornpipe", "slip-jig", "polka", "slide"].includes(type);
  const hadRepeat = /:\||\|:|::/.test(parsed.music);
  if (dance && !hadRepeat) bars = writeDanceRepeats(bars);
  const lines = layout(bars);
  const span = pitchSpan(bars, unit);
  const level = span.accidentals === 0 && span.span <= 19 ? "beginner" : "intermediate";
  const tempoQ = tempoFor(type, meter, parsed.tempo);
  const meta = tempoMeta(tempoQ, meter);
  const collection = collectionOf(parsed);
  const range = noteName(span.min) + "–" + noteName(span.max);
  const typeZh = { jig: "吉格", reel: "里尔", hornpipe: "角笛舞曲", "slip-jig": "滑吉格", air: "慢板", waltz: "圆舞曲", march: "进行曲", polka: "波尔卡", slide: "滑步舞曲" }[type] || "曲子";
  const typeEn = { jig: "jig", reel: "reel", hornpipe: "hornpipe", "slip-jig": "slip jig", air: "air", waltz: "waltz", march: "march", polka: "polka", slide: "slide" }[type] || "tune";
  return {
    id,
    title,
    titleZh: titleZhValue,
    meter,
    unit,
    key,
    tempoQ,
    meterLabel: meter,
    quarterBpm: meta.quarterBpm,
    beatFactor: meta.beatFactor,
    publicDomain: true,
    tags: [type, collection, level],
    zh: {
      credit: bookLabelZh(parsed) + "。旋律属公有领域。本页按原调写出，反复的段落已经写全。",
      keyLabel: keyLabel(key, "zh"),
      level: level === "beginner" ? "入门" : "进阶",
      why: "一首" + typeZh + "，" + keyLabel(key, "zh") + "，" + meter + " 拍，音域 " + range + "。反复没有用反复记号，每一遍都写在谱上。",
      tip: "先按小节把节奏数稳，再逐渐加快。超出当前哨笛音域的音会标成吹不到，可以换一支哨笛。句尾长音可以换气。"
    },
    en: {
      credit: bookLabel(parsed) + ". The melody is in the public domain. This page keeps the source key, with repeated strains written out.",
      keyLabel: keyLabel(key, "en"),
      level: level === "beginner" ? "Beginner" : "Intermediate",
      why: (/^[aeiou]/i.test(typeEn) ? "An " : "A ") + typeEn + " in " + keyLabel(key, "en") + ", " + meter + ", spanning " + range + ". Repeats are written out, so each pass is on the page.",
      tip: "Count the bars steadily before raising the tempo. Notes outside the current whistle are marked unplayable; change whistle if you need them. Breathe on the long notes at phrase ends."
    },
    lines
  };
}

function existingKeys() {
  const keys = new Set();
  for (const tune of WHISTLE_TUNES) {
    const n = norm(tune.title);
    keys.add(n);
    keys.add(norm(tune.id.replace(/-/g, " ")));
    for (const alias of ALIASES[n] || []) keys.add(norm(alias));
  }
  for (const [name, aliases] of Object.entries(ALIASES)) {
    keys.add(norm(name));
    aliases.forEach((alias) => keys.add(norm(alias)));
  }
  ["londonderry love song", "londonderry air", "londonderry hornpipe"].forEach((alias) => keys.add(norm(alias)));
  return keys;
}

function rewriteIrishCopy(tune) {
  if (!tune.publicDomain || !tune.tags || tune.tags.indexOf("irish") < 0) return tune;
  const strip = (text) => String(text || "")
    .replace(/本页按 D 调哨笛写成教学简化版，反复的段落已经写全。/g, "本页按原调写出，反复的段落已经写全。")
    .replace(/本页为 [^。]*教学简化版，/g, "")
    .replace(/This page is a simplified D-whistle setting, with repeated strains written out\./g, "This page keeps the source key, with repeated strains written out.")
    .replace(/This simplified [^.]* (setting|arrangement) is in the public domain\./g, "The tune is in the public domain.")
    .replace(/[^。]*D 调哨笛[^。]*。/g, "")
    .replace(/[^.]*D whistle[^.]*\./gi, "")
    .replace(/[^.]*D-whistle[^.]*\./gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/^[，,.\s]+/, "")
    .trim();
  tune.zh.credit = strip(tune.zh.credit);
  tune.zh.why = strip(tune.zh.why);
  tune.zh.tip = strip(tune.zh.tip);
  tune.en.credit = strip(tune.en.credit);
  tune.en.why = strip(tune.en.why);
  tune.en.tip = strip(tune.en.tip);
  return tune;
}

const tunes1850 = pick1850(loadDir(join(abcRoot, "1850"), "1850"));
const tunes1001 = loadDir(join(abcRoot, "1001"), "1001");
const tunesWas = loadDir(join(abcRoot, "was"), "was").map((tune) => {
  const num = /_(\d+)/.exec(tune.file);
  tune.number = num ? Number(num[1]) : 0;
  return tune;
});

console.log("loaded", tunes1850.length, tunes1001.length, tunesWas.length);

const ranked = [];
function addAll(list, rank) {
  for (const tune of list) ranked.push({ tune, rank });
}
addAll(tunes1001, 1);
addAll(tunes1850, 2);
addAll(tunesWas, 3);

const chosenByName = new Map();
for (const row of ranked) {
  const bars = expandRepeats(row.tune.music);
  if (bars.length < 2) continue;
  row.bars = bars;
  row.print = fingerprint(bars);
  row.name = norm(row.tune.title);
  if (!row.name) continue;
  const dance = /jig|reel|hornpipe|slide|polka|march/.test(typeOf(row.tune));
  row.prefer = dance
    ? (row.tune.book === "1001" ? 0 : row.tune.book === "1850" ? 1 : 2)
    : (row.tune.book === "1850" ? 0 : row.tune.book === "was" ? 1 : 2);
  const hit = chosenByName.get(row.name);
  if (!hit || row.prefer < hit.prefer || (row.prefer === hit.prefer && row.tune.number && hit.tune.number && row.tune.number < hit.tune.number)) {
    chosenByName.set(row.name, row);
  }
}
const chosen = [...chosenByName.values()];

const skip = existingKeys();
const usedIds = new Set(WHISTLE_TUNES.map((tune) => tune.id));
const usedTitles = new Set(WHISTLE_TUNES.map((tune) => norm(tune.title)));
const imported = [];
const skipped = [];

for (const row of chosen) {
  if (skip.has(row.name)) {
    skipped.push(row.tune.title);
    continue;
  }
  let id = slug(row.tune.title);
  if (usedIds.has(id) || usedTitles.has(row.name)) id = id + "-" + row.tune.book + "-" + (row.tune.number || imported.length + 1);
  let unique = id;
  let n = 2;
  while (usedIds.has(unique)) unique = id + "-" + n++;
  const title = usedTitles.has(row.name) ? row.tune.title + " (" + row.tune.book + " " + row.tune.number + ")" : row.tune.title;
  const built = buildTune(row.tune, unique, title, titleZh(title));
  if (!built) continue;
  usedIds.add(unique);
  usedTitles.add(norm(title));
  imported.push(built);
}

mkdirSync(tuneDir, { recursive: true });
mkdirSync(htmlDir, { recursive: true });

const sourceByName = new Map();
function rememberSource(name, row) {
  const key = norm(name);
  if (key && !sourceByName.has(key)) sourceByName.set(key, row);
}
for (const row of chosen) {
  rememberSource(row.name, row);
  for (const [canon, aliases] of Object.entries(ALIASES)) {
    const group = [norm(canon)].concat(aliases.map(norm));
    if (group.indexOf(row.name) >= 0) group.forEach((name) => rememberSource(name, row));
  }
}

const restored = [];
const kept = WHISTLE_TUNES.map((tune) => {
  const copy = JSON.parse(JSON.stringify(tune));
  rewriteIrishCopy(copy);
  if (!copy.publicDomain || !copy.tags || copy.tags.indexOf("irish") < 0) return copy;
  const names = [norm(copy.title), norm(copy.id.replace(/-/g, " "))].concat(ALIASES[norm(copy.title)] || []);
  let source = null;
  for (const name of names) {
    if (sourceByName.has(norm(name))) {
      source = sourceByName.get(norm(name));
      break;
    }
  }
  if (!source) return copy;
  const sourceKey = normalizeKey(source.tune.key);
  const abcText = (copy.lines || []).map((line) => line.abc).join(" ");
  const needsMacroRebuild = /(?:^|[\s|])(?:T|M)[\^_=]*[A-Ga-g]/.test(abcText);
  const mistypedWaltz = (copy.tags || []).indexOf("waltz") >= 0 && typeOf(source.tune) !== "waltz";
  if (sourceKey === copy.key && !needsMacroRebuild && !mistypedWaltz) return copy;
  const rebuilt = buildTune(source.tune, copy.id, copy.title, copy.titleZh);
  if (!rebuilt) return copy;
  restored.push(copy.id + " " + copy.key + " -> " + rebuilt.key);
  return rebuilt;
});

const all = kept.concat(imported);
for (const tune of all) {
  writeFileSync(join(tuneDir, tune.id + ".js"), "export default " + JSON.stringify(tune, null, 2) + ";\n");
  const htmlPath = join(htmlDir, tune.id + ".html");
  if (!existsSync(htmlPath) || imported.some((item) => item.id === tune.id) || restored.some((line) => line.startsWith(tune.id + " "))) {
    writeFileSync(htmlPath, htmlFor(tune.id, tune.title));
  }
}

const imports = all.map((tune, i) => "import t" + i + " from \"./tunes/" + tune.id + ".js\";").join("\n");
const list = all.map((_, i) => "  t" + i).join(",\n");
writeFileSync(join(root, "src", "tunes.js"), `/* Catalog of whistle settings. Each tune lives in src/tunes/.
   Ornament dialect, using only symbols abcjs keeps:
   ~ long roll, !roll! short roll, !slide! slide, {/note} upper cut.
   A grace from below with no "^@s" is a slide.
   "^@t" tongue, "^@l" lower cut, "^@s" tap, "^@f" fall, "^@c" crann, "^@b" breath.
   These are not copies of a particular modern edition. */
${imports}

export const WHISTLE_TUNES = [
${list}
];
`);

await import("./build-catalog.mjs").then(function (mod) { return mod.buildCatalog(); });

writeFileSync(join(root, "scripts", "import-report.json"), JSON.stringify({
  loaded: { tunes1850: tunes1850.length, tunes1001: tunes1001.length, tunesWas: tunesWas.length },
  chosen: chosen.length,
  imported: imported.length,
  skippedExisting: skipped.length,
  restored,
  catalog: all.length
}, null, 2));

console.log("chosen", chosen.length, "imported", imported.length, "skipped", skipped.length, "restored", restored.length, "catalog", all.length);
console.log(restored.join("\n"));
