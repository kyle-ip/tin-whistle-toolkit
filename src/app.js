import { WhistleI18n } from "./i18n.js";
import {
  TAG_GROUPS,
  catalogLetters,
  groupedCatalog,
  isLibraryHash,
  letterFromHash,
  prepareCatalog,
  tagLabel,
} from "./catalog-index.js";
import { WhistleAudio } from "./audio.js";
import { perform, takePass } from "./melody.js";
import {
  fingeringFor,
  holesLabel,
  tubeSvg,
  whistleUsesFlats,
} from "./fingering.js";
import {
  keyInfoFrom,
  parseLine,
  renderBars,
  degreeOf,
  jianpuOf,
  slurSpans,
  drawSlurs,
} from "./numbered.js";
import { renderHoleLine, paintTubes } from "./holesheet.js";
import {
  cloneOrnaments,
  emptyOrnaments,
  toggleOrnament,
  neighborMidi,
  formatScore,
  collectMarks,
  appendHighMarks,
  appendBeforeMarks,
  appendAfterMarks,
  appendPrivateMarks,
  hasPrivateMark,
  ornamentCellClass,
  applyDerived,
} from "./ornaments.js";
const tuneModules = import.meta.glob("./tunes/*.js");
const CATALOG_BATCH = 72;
let catalogTunes = [];
let catalogCopy = {};
let catalogCopyLang = "";
let catalogLoad = null;
let catalogCopyLoad = null;
let abcjsLoad = null;
let abcjsFailed = false;
let catalogPrefetchTimer = 0;
let transcribeApi = null;
let llmApi = null;
const catalogView = {
  grouped: null,
  practiceIndex: 0,
  groupIndex: 0,
  tuneIndex: 0,
  rendered: 0,
  total: 0,
  observer: null,
  practiceGrid: null,
  currentSection: null,
  currentGrid: null,
};

const Whistle = {
  fingeringFor,
  holesLabel,
  tubeSvg,
  whistleUsesFlats,
  keyInfoFrom,
  parseLine,
  renderBars,
  degreeOf,
  slurSpans,
  drawSlurs,
  renderHoleLine,
  paintTubes,
};

const pageKind = document.body.dataset.page === "tune" ? "tune" : "index";
function publicUrl(path) {
  return (import.meta.env.BASE_URL || "/") + path;
}
function siteRoot() {
  const base = import.meta.env.BASE_URL || "/";
  return base.endsWith("/") ? base : base + "/";
}
const homeHref = publicUrl("index.html") + (pageKind === "tune" ? "#library" : "");
// Allowed: staff | jianpu | staff+jianpu | holes. Holes never mixes with the others.
function normalizeViews(views) {
  if (views.holes && !views.staff && !views.jianpu) {
    return { staff: false, jianpu: false, holes: true };
  }
  if (views.staff || views.jianpu) {
    return { staff: !!views.staff, jianpu: !!views.jianpu, holes: false };
  }
  return { staff: true, jianpu: false, holes: false };
}

function loadViews() {
  try {
    const raw = localStorage.getItem("whistle-views");
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list) && list.length) {
        return normalizeViews({
          staff: list.indexOf("staff") >= 0,
          jianpu: list.indexOf("jianpu") >= 0,
          holes: list.indexOf("holes") >= 0,
        });
      }
    }
  } catch (e) {
    /* ignore */
  }
  const legacy = localStorage.getItem("whistle-view");
  if (legacy === "jianpu") return { staff: false, jianpu: true, holes: false };
  if (legacy === "holes") return { staff: false, jianpu: false, holes: true };
  return { staff: true, jianpu: false, holes: false };
}

const METERS = ["2/4", "3/4", "4/4", "5/4", "6/8", "9/8", "12/8"];

const state = {
  tuneId: document.body.dataset.tune || "",
  loadedTune: null,
  bell: 62,
  tuneBell: 62,
  renderedTune: "",
  bpm: 90,
  meter: "4/4",
  countIn: true,
  autoScroll: false,
  playing: false,
  token: 0,
  index: 0,
  loop: null,
  anchor: null,
  selecting: false,
  notes: [],
  beatLen: 0.25,
  barLen: 1,
  beats: 4,
  keyInfo: null,
  libraryOpen: pageKind === "index" && isLibraryHash(window.location.hash),
  catalogQuery: "",
  catalogFilters: { type: [], collection: [], level: [] },
  draft: null,
  variants: [],
  variantIndex: 0,
  draftAudio: null,
  draftSamples: null,
  draftRate: 0,
  folderNote: "",
  views: loadViews(),
  playTimer: 0,
  clicking: false,
  clickTimer: 0,
  clickToken: 0,
  clickStart: 0,
  metroTuneId: "",
  metroOpen: false,
  draftTempoScale: 1,
  printing: false,
  llmOpen: false,
  llm: null,
  undoTune: null,
  bars: [],
  ornamentEdits: new Map(),
  ornamentUndo: [],
  ornamentRedo: [],
};

// A4 content (~210mm − 24mm margins) minus paper padding; keep a little slack
// so the last barline and under-staff numbers are not clipped in print/PDF.
const PRINT_STAFF_WIDTH = 640;

let draftPlay = null;
let noteMenuState = null;
let menuLock = 0;

const $ = function (id) {
  return document.getElementById(id);
};

function lang() {
  return WhistleI18n.get();
}
function t() {
  return WhistleI18n.str(lang());
}
function copyOf(item) {
  const side = item && (item[lang()] || item.en || item.zh);
  if (side && (side.why || side.keyLabel || side.credit || side.tip)) return side;
  const zh = lang() === "zh";
  return {
    keyLabel: zh
      ? (item && (item.keyLabelZh || item.keyLabel)) || ""
      : (item && item.keyLabel) || "",
    why: (item && item.id && catalogCopy[item.id]) || "",
    level: zh
      ? (item && (item.levelZh || item.level)) || ""
      : (item && item.level) || "",
  };
}

function fmt(template, map) {
  return String(template).replace(/\{(\w+)\}/g, function (_, key) {
    return map[key] === undefined ? "" : map[key];
  });
}

function tune() {
  if (state.draft) return state.draft;
  if (state.loadedTune && state.loadedTune.id === state.tuneId)
    return state.loadedTune;
  return null;
}

function tuneLoader(id) {
  return tuneModules["./tunes/" + id + ".js"] || null;
}

function prefetchTune(id) {
  const load = tuneLoader(id);
  if (load) load();
}

async function loadTuneById(id) {
  const load = tuneLoader(id);
  if (!load) return null;
  const mod = await load();
  return mod.default || null;
}

function loadAbcjs() {
  if (window.ABCJS) return Promise.resolve(window.ABCJS);
  if (abcjsLoad) return abcjsLoad;
  abcjsLoad = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = publicUrl("vendor/abcjs-basic-min.js");
    script.async = true;
    script.onload = function () {
      resolve(window.ABCJS);
    };
    script.onerror = function () {
      abcjsLoad = null;
      reject(new Error("abcjs"));
    };
    document.head.appendChild(script);
  });
  return abcjsLoad;
}

async function loadCatalogCopy() {
  const nextLang = lang() === "zh" ? "zh" : "en";
  if (catalogCopyLang === nextLang && Object.keys(catalogCopy).length) {
    return catalogCopy;
  }
  if (catalogCopyLoad && catalogCopyLang === nextLang) return catalogCopyLoad;
  catalogCopyLang = nextLang;
  catalogCopyLoad = fetch(publicUrl("catalog-copy-" + nextLang + ".json"))
    .then(function (response) {
      if (!response.ok) throw new Error("catalog-copy");
      return response.json();
    })
    .then(function (copy) {
      catalogCopy = copy || {};
      fillRenderedCatalogCopy();
      return catalogCopy;
    })
    .catch(function () {
      catalogCopy = {};
      return catalogCopy;
    });
  return catalogCopyLoad;
}

function fillRenderedCatalogCopy() {
  const list = $("catalog-list");
  if (!list) return;
  list.querySelectorAll(".tune-card").forEach(function (card) {
    const why = card.querySelector(".card-why");
    const id = card.dataset.tuneId;
    if (why && id && catalogCopy[id] && why.textContent !== catalogCopy[id]) {
      why.textContent = catalogCopy[id];
    }
  });
}

async function loadCatalog() {
  if (catalogTunes.length) return catalogTunes;
  if (catalogLoad) return catalogLoad;
  catalogLoad = Promise.all([
    fetch(publicUrl("catalog-index.json")).then(function (response) {
      if (!response.ok) throw new Error("catalog-index");
      return response.json();
    }),
    loadCatalogCopy(),
  ])
    .then(function (parts) {
      catalogTunes = prepareCatalog(parts[0] || []);
      catalogTunes.forEach(function (item) {
        TUNE_BY_ID[item.id] = item;
      });
      return catalogTunes;
    })
    .catch(function (error) {
      catalogLoad = null;
      throw error;
    });
  return catalogLoad;
}

async function loadTranscribe() {
  if (!transcribeApi) transcribeApi = await import("./transcribe.js");
  return transcribeApi;
}

async function loadLlm() {
  if (llmApi) return llmApi;
  const prompt = await import("./llm/prompt.js");
  const apply = await import("./llm/apply.js");
  const client = await import("./llm/client.js");
  const settings = await import("./llm/settings.js");
  llmApi = {
    buildLlmMessages: prompt.buildLlmMessages,
    parseLlmResponse: prompt.parseLlmResponse,
    preparePlan: apply.preparePlan,
    applyPrepared: apply.applyPrepared,
    chatCompletion: client.chatCompletion,
    testLlmConnection: client.testLlmConnection,
    LlmError: client.LlmError,
    readLlmSettings: settings.readLlmSettings,
    writeLlmSettings: settings.writeLlmSettings,
    clearLlmApiKey: settings.clearLlmApiKey,
    hasLlmApiKey: settings.hasLlmApiKey,
    DEFAULT_LLM_SETTINGS: settings.DEFAULT_LLM_SETTINGS,
  };
  return llmApi;
}

function reviseDraft(draft, patch) {
  return transcribeApi.reviseDraft(draft, patch);
}

// Practice tunes are written in D and transposed so the bell note lands on
// scale degree 1, 5, or 2 for the selected whistle.
function transposeOffset(item) {
  const base = item.baseBell || 62;
  if (item.degreeMode === 5) return state.bell + 5 - base;
  if (item.degreeMode === 2) return state.bell + 10 - base;
  return state.bell - base;
}

function sheetOpen() {
  return pageKind === "tune" || !!state.draft;
}

function meterInfo(meter) {
  const match = String(meter || "4/4").match(/^(\d+)\/(\d+)$/);
  const num = match ? Number(match[1]) : 4;
  const den = match ? Number(match[2]) : 4;
  const compound = den === 8 && num % 3 === 0 && num >= 6;
  if (compound) {
    return { beats: num / 3, beatLen: 3 / den, compound: true };
  }
  return { beats: num, beatLen: 1 / den, compound: false };
}

function suggestedBpm(item) {
  return Math.round(item.quarterBpm / item.beatFactor);
}

function metroInfo() {
  return meterInfo(state.meter);
}

function ensureMeterOption(meter) {
  const select = $("metro-meter");
  if (!select || !meter) return;
  const exists = Array.prototype.some.call(select.options, function (opt) {
    return opt.value === meter;
  });
  if (!exists) {
    const opt = document.createElement("option");
    opt.value = meter;
    opt.textContent = meter;
    select.appendChild(opt);
  }
  select.value = meter;
}

function feltBpm() {
  return state.bpm;
}

function beatName() {
  return metroInfo().compound ? t().beatDotted : t().beatQuarter;
}

function prettyKey(key) {
  return String(key).replace(/#/g, "♯").replace(/b/g, "♭");
}

function keyOptionLabel(key, strings) {
  const kind =
    key.mode === "mix"
      ? strings.mix
      : key.mode === "dor"
        ? strings.dor
        : key.minor
          ? strings.minor
          : strings.major;
  return fmt(kind, { k: key.root });
}

function whistleName(bell) {
  if (bell === 69) return t().whistleA;
  if (bell === 67) return t().whistleG;
  if (bell === 65) return t().whistleF;
  if (bell === 60) return t().whistleC;
  if (bell === 58) return t().whistleBb;
  return t().whistleD;
}

function viewName(view) {
  if (view === "jianpu") return t().jianpu;
  if (view === "holes") return t().holes;
  return t().staff;
}

function activeViews() {
  return ["staff", "jianpu", "holes"].filter(function (name) {
    return state.views[name];
  });
}

function saveViews() {
  localStorage.setItem("whistle-views", JSON.stringify(activeViews()));
}

function viewsLabel() {
  return activeViews().map(viewName).join(" · ");
}

function isCombinedStaffJianpu() {
  return state.views.staff && state.views.jianpu;
}

function barsIn(abc) {
  return abc.split("|").filter(function (bit) {
    return /[A-Ga-gzZx]/.test(bit);
  }).length;
}

function fullAbc(item) {
  const body = item.lines
    .map(function (line) {
      return (line.label ? "P:" + line.label + "\n" : "") + line.abc;
    })
    .join("\n");
  const combined = isCombinedStaffJianpu();
  // %%staffsep is consumed by abcjs formatting (top-level render opts are ignored).
  const spacing = combined ? "%%staffsep 82\n%%systemsep 20\n" : "";
  return (
    "X:1\n" +
    spacing +
    "M:" +
    item.meter +
    "\nL:" +
    item.unit +
    "\nQ:" +
    item.tempoQ +
    "\nK:" +
    item.key +
    "\n" +
    body
  );
}

function buildShell() {
  const root = document.getElementById("app");
  root.innerHTML =
    '<header class="toolbar">' +
    '<div class="toolbar-top">' +
    '<div class="brand"><a class="wordmark" id="home"></a><p class="brand-sub" id="brand-sub"></p></div>' +
    '<nav class="tabs" id="tabs">' +
    '<button type="button" data-view="staff"></button>' +
    '<button type="button" data-view="jianpu"></button>' +
    '<button type="button" data-view="holes"></button>' +
    '<button type="button" id="metro-toggle" aria-expanded="false" aria-controls="metro-panel"></button>' +
    "</nav>" +
    '<label class="field" id="bell-field">' +
    '<select id="bell" aria-label="">' +
    '<option value="62"></option>' +
    '<option value="60"></option>' +
    '<option value="58"></option>' +
    '<option value="67"></option>' +
    '<option value="65"></option>' +
    '<option value="69"></option>' +
    "</select></label>" +
    '<div class="end-actions">' +
    '<a class="ghost" id="practice-link" href="' + publicUrl("practice.html") + '"></a>' +
    '<a class="ghost" id="resources-link" href="' + publicUrl("resources.html") + '"' +
    (pageKind === "tune" ? "" : " hidden") + "></a>" +
    '<div class="menu-pop align-end">' +
    '<button type="button" id="file-menu" class="ghost" aria-haspopup="true" aria-expanded="false" aria-controls="file-menu-list"></button>' +
    '<div id="file-menu-list" class="menu-list" hidden role="menu">' +
    '<button type="button" id="pdf" role="menuitem"></button>' +
    '<button type="button" id="abc" role="menuitem"></button>' +
    '<button type="button" id="llm-settings" role="menuitem"></button>' +
    "</div>" +
    "</div>" +
    '<button type="button" id="lang" class="ghost" hidden></button>' +
    "</div>" +
    "</div>" +
    '<div class="metro-panel" id="metro-panel" hidden>' +
    '<div class="metro" id="metro">' +
    '<div class="metro-group" id="beat-group" role="group">' +
    '<label class="field"><span id="meter-name"></span>' +
    '<select id="metro-meter"></select></label>' +
    '<label class="field"><span id="tempo-name"></span>' +
    '<input id="tempo" type="number" min="30" max="220" step="1">' +
    '<span id="tempo-read"></span></label>' +
    '<button type="button" id="click" aria-pressed="false"></button>' +
    "</div>" +
    '<div class="metro-group" id="melody-group" role="group">' +
    '<button type="button" id="play" class="primary" aria-pressed="false"></button>' +
    '<button type="button" id="draft-play" hidden></button>' +
    '<button type="button" id="loop" aria-pressed="false"></button>' +
    '<span id="loop-label"></span>' +
    '<div class="menu-pop">' +
    '<button type="button" id="play-options" aria-haspopup="true" aria-expanded="false" aria-controls="play-options-list"></button>' +
    '<div id="play-options-list" class="menu-list" hidden role="menu">' +
    '<button type="button" id="count-in" role="menuitemcheckbox" aria-checked="true"></button>' +
    '<button type="button" id="auto-scroll" role="menuitemcheckbox" aria-checked="false"></button>' +
    "</div>" +
    "</div>" +
    "</div>" +
    "</div>" +
    "</div>" +
    '<div class="now" id="now">' +
    '<div id="now-holes"></div>' +
    '<div class="now-copy"><p id="now-kicker"></p><p id="now-name"></p><p id="now-sub"></p></div>' +
    "</div>" +
    "</header>" +
    '<main id="main"></main>' +
    '<div id="transcribe-dialog" class="transcribe-dialog" hidden>' +
    '<div class="transcribe-panel" role="dialog" aria-modal="true" aria-labelledby="transcribe-title">' +
    '<h2 id="transcribe-title"></h2>' +
    '<p id="transcribe-lead"></p>' +
    '<div class="transcribe-fields">' +
    '<label class="field"><span id="transcribe-key-name"></span>' +
    '<select id="transcribe-key"></select></label>' +
    '<label class="field"><span id="transcribe-meter-name"></span>' +
    '<select id="transcribe-meter"></select></label>' +
    "</div>" +
    '<div class="transcribe-choices" id="transcribe-choices">' +
    '<button type="button" id="transcribe-upload"></button>' +
    '<button type="button" id="transcribe-record"></button>' +
    '<button type="button" id="transcribe-loopback"></button>' +
    "</div>" +
    '<div class="transcribe-live" id="transcribe-live" hidden>' +
    '<p id="transcribe-recording"></p>' +
    '<p id="transcribe-time">0:00</p>' +
    '<button type="button" id="transcribe-stop" disabled></button>' +
    "</div>" +
    '<p id="transcribe-status" role="status"></p>' +
    '<button type="button" class="transcribe-cancel" id="transcribe-cancel"></button>' +
    '<input id="transcribe-file" type="file" accept="audio/*,.wav,.mp3,.ogg,.flac,.m4a,.aac,.webm" hidden>' +
    "</div>" +
    "</div>" +
    '<div id="llm-dialog" class="transcribe-dialog" hidden>' +
    '<div class="transcribe-panel" role="dialog" aria-modal="true" aria-labelledby="llm-title">' +
    '<h2 id="llm-title"></h2>' +
    '<p id="llm-lead"></p>' +
    '<label class="llm-field"><span id="llm-base-name"></span>' +
    '<input id="llm-base" type="url" autocomplete="off" spellcheck="false"></label>' +
    '<label class="llm-field"><span id="llm-key-name"></span>' +
    '<input id="llm-key" type="password" autocomplete="off" spellcheck="false"></label>' +
    '<label class="llm-field"><span id="llm-model-name"></span>' +
    '<input id="llm-model" type="text" autocomplete="off" spellcheck="false"></label>' +
    '<p id="llm-status" role="status"></p>' +
    '<div class="transcribe-choices">' +
    '<button type="button" id="llm-save"></button>' +
    '<button type="button" id="llm-test"></button>' +
    '<button type="button" id="llm-clear"></button>' +
    "</div>" +
    '<button type="button" class="transcribe-cancel" id="llm-close"></button>' +
    "</div>" +
    "</div>" +
    '<div id="note-menu" class="menu-list note-menu" hidden role="menu"></div>' +
    '<div id="note-submenu" class="menu-list note-menu" hidden role="menu"></div>';
  $("home").href = homeHref;
  const meterSelect = $("metro-meter");
  METERS.forEach(function (meter) {
    const opt = document.createElement("option");
    opt.value = meter;
    opt.textContent = meter;
    meterSelect.appendChild(opt);
  });
  meterSelect.value = state.meter;
  const keySelect = $("transcribe-key");
  const autoKey = document.createElement("option");
  autoKey.value = "";
  keySelect.appendChild(autoKey);
  const transcribeMeter = $("transcribe-meter");
  const autoMeter = document.createElement("option");
  autoMeter.value = "";
  transcribeMeter.appendChild(autoMeter);
  METERS.forEach(function (meter) {
    const opt = document.createElement("option");
    opt.value = meter;
    opt.textContent = meter;
    transcribeMeter.appendChild(opt);
  });
  $("tempo").value = String(state.bpm);
  $("bell").value = String(state.bell);
  $("count-in").setAttribute("aria-checked", state.countIn ? "true" : "false");
  $("auto-scroll").setAttribute(
    "aria-checked",
    state.autoScroll ? "true" : "false",
  );
  syncTuneChrome();
}

function syncTuneChrome() {
  const open = sheetOpen();
  $("tabs").hidden = !open;
  $("bell-field").hidden = !open;
  $("metro-toggle").hidden = !open;
  $("now").hidden = !open;
  $("pdf").hidden = !open;
  $("abc").hidden = !open;
  const library = pageKind === "index" && state.libraryOpen && !state.draft;
  $("brand-sub").hidden = !open && !library;
  if ($("resources-link") && pageKind === "index")
    $("resources-link").hidden = !library;
  const libraryMenu = document.querySelector(".toolbar .menu-pop.align-end");
  if (libraryMenu && pageKind === "index") libraryMenu.hidden = library;
  $("metro-panel").hidden = !open || !state.metroOpen;
  document.body.classList.toggle(
    "is-index",
    pageKind === "index" && !state.draft,
  );
  document.body.classList.toggle(
    "is-open",
    pageKind === "index" && state.libraryOpen && !state.draft,
  );
  const toolbar = document.querySelector(".toolbar");
  if (toolbar)
    toolbar.classList.toggle(
      "toolbar-index",
      pageKind === "index" && !state.draft,
    );
}

function setLibraryOpen(open) {
  state.libraryOpen = open;
  document.body.classList.toggle("is-open", open);
  const library = $("library");
  if (library) {
    if (open) {
      library.removeAttribute("inert");
      library.setAttribute("aria-hidden", "false");
      if (!isLibraryHash(window.location.hash)) {
        history.replaceState(null, "", "#library");
      }
      ensureCatalogPainted().then(function () {
        window.requestAnimationFrame(scrollToLibraryTarget);
      });
    } else {
      library.setAttribute("inert", "");
      library.setAttribute("aria-hidden", "true");
      if (isLibraryHash(window.location.hash)) {
        history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }
  syncTuneChrome();
  paintChrome();
}

function paintChrome() {
  const strings = t();
  document.documentElement.lang = lang() === "en" ? "en" : "zh-CN";
  $("home").textContent = strings.brand;
  $("brand-sub").textContent =
    pageKind === "index" && state.libraryOpen && !state.draft
      ? strings.resourcesBrandSub
      : strings.brandSub;
  $("tabs")
    .querySelectorAll("button")
    .forEach(function (button) {
      const name = button.dataset.view;
      button.textContent = viewName(name);
      button.setAttribute("aria-pressed", state.views[name] ? "true" : "false");
    });
  $("bell").setAttribute("aria-label", strings.whistle);
  const options = $("bell").options;
  options[0].textContent = strings.whistleD;
  options[1].textContent = strings.whistleC;
  options[2].textContent = strings.whistleBb;
  options[3].textContent = strings.whistleG;
  options[4].textContent = strings.whistleF;
  options[5].textContent = strings.whistleA;
  $("metro-toggle").textContent = strings.metro;
  $("metro-toggle").setAttribute(
    "aria-expanded",
    state.metroOpen ? "true" : "false",
  );
  $("metro-toggle").setAttribute(
    "aria-pressed",
    state.metroOpen ? "true" : "false",
  );
  $("meter-name").textContent = strings.metroMeter;
  $("tempo-name").textContent = strings.tempo;
  $("beat-group").setAttribute("aria-label", strings.beatGroup);
  $("melody-group").setAttribute("aria-label", strings.melodyGroup);
  $("metro-panel").hidden = !sheetOpen() || !state.metroOpen;
  $("loop").textContent = strings.loop;
  $("file-menu").textContent = strings.moreMenu;
  if ($("practice-link"))
    $("practice-link").textContent = strings.heroPractice;
  if ($("resources-link"))
    $("resources-link").textContent = strings.heroResources;
  $("play-options").textContent = strings.playOptions;
  $("count-in").textContent = strings.countIn;
  $("count-in").setAttribute("aria-checked", state.countIn ? "true" : "false");
  $("auto-scroll").textContent = strings.autoScroll;
  $("auto-scroll").setAttribute(
    "aria-checked",
    state.autoScroll ? "true" : "false",
  );
  const draftPlayBtn = $("draft-play");
  if (draftPlayBtn) {
    draftPlayBtn.hidden = !sheetOpen() || !state.draft || !state.draftAudio;
    draftPlayBtn.textContent = strings.draftPlay;
    draftPlayBtn.setAttribute("aria-pressed", draftPlay ? "true" : "false");
  }
  if ($("lang")) {
    $("lang").hidden = true;
    $("lang").textContent = strings.lang;
  }
  if ($("llm-settings")) $("llm-settings").textContent = strings.llmSettings;
  paintLlmDialog();
  if (pageKind === "index") {
    const kicker = $("hero-kicker");
    const libraryKicker = $("library-kicker");
    const title = $("hero-title");
    const lead = $("hero-lead");
    const cta = $("hero-cta");
    if (kicker) kicker.textContent = strings.heroKicker;
    if (libraryKicker) libraryKicker.textContent = strings.heroKicker;
    if (title) title.textContent = strings.heroTitle;
    if (lead) lead.textContent = strings.heroLead;
    if (cta) cta.textContent = strings.heroCta;
    const fromAudio = $("hero-transcribe");
    if (fromAudio) fromAudio.textContent = strings.heroTranscribe;
    const practice = $("hero-practice");
    if (practice) practice.textContent = strings.heroPractice;
    const resources = $("hero-resources");
    if (resources) resources.textContent = strings.heroResources;
    const note = $("catalog-note");
    if (note) note.textContent = strings.libraryNote;
    const filter = $("catalog-filter");
    if (filter) {
      filter.placeholder = strings.catalogFilterPlaceholder;
      filter.setAttribute("aria-label", strings.catalogFilter);
    }
    paintCatalogFilters();
    const catalogIndex = $("catalog-index");
    if (catalogIndex)
      catalogIndex.setAttribute("aria-label", strings.catalogIndex);
    const empty = $("catalog-empty");
    if (empty) empty.textContent = strings.catalogEmpty;
    $("home").setAttribute(
      "aria-label",
      state.libraryOpen ? strings.heroClose : strings.brand,
    );
  }
  if (sheetOpen() && tune()) {
    $("abc").textContent = strings.exportAbc;
    $("pdf").textContent =
      strings.export + (viewsLabel() ? " · " + viewsLabel() : "");
    updatePlay();
    updateClick();
    updateTempo();
    paintLoop();
  }
  paintTranscribe();
  document.body.dataset.view = activeViews().join("-") || "staff";
  document.body.classList.toggle("is-combined", isCombinedStaffJianpu());
}

function applyView() {
  const combined = isCombinedStaffJianpu();
  const staffEl = $("view-staff");
  const jianpuEl = $("view-jianpu");
  const holesEl = $("view-holes");
  if (staffEl) staffEl.hidden = !state.views.staff;
  if (jianpuEl) jianpuEl.hidden = !state.views.jianpu || combined;
  if (holesEl) holesEl.hidden = !state.views.holes;
  const staffRead = staffEl && staffEl.querySelector(".read");
  if (staffRead) {
    staffRead.textContent = combined ? t().readCombined : t().readStaff;
  }
  paintChrome();
  if (state.views.staff) scheduleStaffNumbers();
  else clearStaffNumbers();
}

function toggleView(name) {
  const v = state.views;
  let next = null;
  if (name === "holes") {
    if (v.holes) return;
    next = { staff: false, jianpu: false, holes: true };
  } else if (name === "staff") {
    if (v.holes) next = { staff: true, jianpu: false, holes: false };
    else if (v.staff && !v.jianpu) return;
    else if (v.staff && v.jianpu)
      next = { staff: false, jianpu: true, holes: false };
    else next = { staff: true, jianpu: true, holes: false };
  } else if (name === "jianpu") {
    if (v.holes) next = { staff: false, jianpu: true, holes: false };
    else if (v.jianpu && !v.staff) return;
    else if (v.staff && v.jianpu)
      next = { staff: true, jianpu: false, holes: false };
    else next = { staff: true, jianpu: true, holes: false };
  } else {
    return;
  }
  state.views = next;
  saveViews();
  if (sheetOpen()) render();
  else paintChrome();
}

function clearStaffNumbers() {
  document.querySelectorAll(".staff-num-layer").forEach(function (layer) {
    layer.replaceChildren();
  });
}

function ensureStaffNumLayer(host) {
  let layer = host.querySelector(":scope > .staff-num-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "staff-num-layer";
    host.appendChild(layer);
  }
  return layer;
}

function buildStaffNumEl(note) {
  const el = document.createElement("div");
  el.className =
    "staff-num" +
    (note.rest ? " rest" : "") +
    ornamentCellClass(note) +
    (note.unsure && !note.rest ? " is-unsure" : "") +
    (note.suspect && !note.rest ? " is-suspect" : "");
  el.dataset.i = String(note.i);
  const high = document.createElement("div");
  high.className = "staff-num-high";
  appendHighMarks(high, note);
  if (note.oct > 0)
    high.appendChild(
      document.createTextNode(new Array(note.oct + 1).join("·")),
    );
  const fig = document.createElement("div");
  fig.className = "staff-num-fig";
  appendBeforeMarks(fig, note);
  if (note.acc) {
    const acc = document.createElement("span");
    acc.className = "acc";
    acc.textContent = note.acc;
    fig.appendChild(acc);
  }
  const num = document.createElement("span");
  num.className = "num";
  num.textContent = note.num;
  fig.appendChild(num);
  appendAfterMarks(fig, note);
  if (note.aug) {
    const aug = document.createElement("span");
    aug.className = "aug";
    aug.textContent = "·";
    fig.appendChild(aug);
  }
  const low = document.createElement("div");
  low.className = "staff-num-low";
  if (note.oct < 0) low.textContent = new Array(-note.oct + 1).join("·");
  el.appendChild(high);
  el.appendChild(fig);
  el.appendChild(low);
  return el;
}

function paintStaffNumbersIn(host, layer) {
  layer.replaceChildren();
  const hr = host.getBoundingClientRect();
  const staffBottomCache = new WeakMap();
  function staffBottom(glyph) {
    const wrap = glyph.closest(".abcjs-staff-wrapper");
    if (wrap && staffBottomCache.has(wrap)) return staffBottomCache.get(wrap);
    const staffEl = wrap && wrap.querySelector(".abcjs-staff");
    const box = (staffEl || glyph).getBoundingClientRect();
    const bottom = box.bottom;
    if (wrap) staffBottomCache.set(wrap, bottom);
    return bottom;
  }
  state.notes.forEach(function (note) {
    if (!note.svg || !host.contains(note.svg)) return;
    const head = note.svg.querySelector(".abcjs-notehead") || note.svg;
    const r = head.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const el = buildStaffNumEl(note);
    // Percentages keep under-staff numbers aligned when print/PDF scales the SVG.
    const x = r.left + r.width / 2 - hr.left + host.scrollLeft;
    const y = staffBottom(note.svg) - hr.top + host.scrollTop + 6;
    el.style.left = (hr.width ? (x / hr.width) * 100 : 0) + "%";
    el.style.top = (hr.height ? (y / hr.height) * 100 : 0) + "%";
    layer.appendChild(el);
  });
}

function paintStaffNumbers() {
  if (!isCombinedStaffJianpu() || !sheetOpen()) {
    clearStaffNumbers();
    return;
  }
  const host = $("staff");
  if (!host) return;
  const systems = host.querySelectorAll(".staff-system");
  if (systems.length) {
    const orphan = host.querySelector(":scope > .staff-num-layer");
    if (orphan) orphan.remove();
    systems.forEach(function (sys) {
      paintStaffNumbersIn(sys, ensureStaffNumLayer(sys));
    });
    return;
  }
  paintStaffNumbersIn(host, ensureStaffNumLayer(host));
  markSelection();
}

// Print cannot break a single tall SVG mid-page. Split each abcjs system into its
// own SVG so systems flow under the header and numbers stay with their staff.
function sliceStaffSystems(staff) {
  const svg = staff.querySelector(":scope > svg");
  if (!svg) {
    staff.style.height = "";
    return;
  }
  const wraps = Array.prototype.slice.call(
    svg.querySelectorAll(":scope > .abcjs-staff-wrapper"),
  );
  staff.style.height = "";
  staff.style.overflow = "visible";
  if (!state.printing || wraps.length <= 1) return;

  const vb = svg.viewBox && svg.viewBox.baseVal;
  const svgW = Number(svg.getAttribute("width")) || (vb && vb.width) || 0;
  const fullH = Number(svg.getAttribute("height")) || (vb && vb.height) || 0;
  const styleEl = svg.querySelector("style");
  const numPad = isCombinedStaffJianpu() ? 40 : 8;
  const fragment = document.createDocumentFragment();

  wraps.forEach(function (wrap, i) {
    const box = wrap.getBBox();
    const next = wraps[i + 1];
    const top = Math.max(0, box.y - 4);
    let bottom = box.y + box.height + numPad;
    if (next) {
      const nextTop = next.getBBox().y - 2;
      bottom = Math.min(Math.max(bottom, box.y + box.height + 8), nextTop);
    } else if (fullH > bottom) {
      bottom = fullH;
    }
    const height = Math.max(1, bottom - top);
    const sys = document.createElement("div");
    sys.className = "staff-system";
    const newSvg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    newSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    newSvg.setAttribute("width", String(svgW));
    newSvg.setAttribute("height", String(height));
    newSvg.setAttribute("viewBox", "0 " + top + " " + svgW + " " + height);
    newSvg.style.transform = "none";
    newSvg.style.overflow = "visible";
    if (styleEl) newSvg.appendChild(styleEl.cloneNode(true));
    newSvg.appendChild(wrap.cloneNode(true));
    sys.appendChild(newSvg);
    if (isCombinedStaffJianpu()) ensureStaffNumLayer(sys);
    fragment.appendChild(sys);
  });

  staff.replaceChildren();
  staff.appendChild(fragment);
}

function hidePrivateAnnotations(root) {
  if (!root) return;
  root.querySelectorAll(".abcjs-annotation").forEach(function (node) {
    if ((node.textContent || "").indexOf("@") >= 0) node.style.display = "none";
  });
}

function clearStaffMarks() {
  document.querySelectorAll(".staff-orn-layer").forEach(function (layer) {
    layer.remove();
  });
}

function paintStaffMarksIn(host, layer) {
  layer.replaceChildren();
  const hr = host.getBoundingClientRect();
  state.notes.forEach(function (note) {
    if (!hasPrivateMark(note) || !note.svg || !host.contains(note.svg)) return;
    const head = note.svg.querySelector(".abcjs-notehead") || note.svg;
    const r = head.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return;
    const el = document.createElement("div");
    el.className = "staff-orn";
    appendPrivateMarks(el, note);
    const x = r.left + r.width / 2 - hr.left + host.scrollLeft;
    const y = r.top - hr.top + host.scrollTop - 2;
    el.style.left = (hr.width ? (x / hr.width) * 100 : 0) + "%";
    el.style.top = (hr.height ? (y / hr.height) * 100 : 0) + "%";
    layer.appendChild(el);
  });
}

function paintStaffMarks() {
  clearStaffMarks();
  if (!sheetOpen() || !state.views.staff || isCombinedStaffJianpu()) return;
  const host = $("staff");
  if (!host) return;
  const systems = host.querySelectorAll(".staff-system");
  const targets = systems.length ? Array.prototype.slice.call(systems) : [host];
  targets.forEach(function (sys) {
    const layer = document.createElement("div");
    layer.className = "staff-orn-layer";
    sys.appendChild(layer);
    paintStaffMarksIn(sys, layer);
  });
}

function scheduleStaffNumbers() {
  if (state.printing) {
    paintStaffNumbers();
    paintStaffMarks();
    return;
  }
  window.requestAnimationFrame(function () {
    paintStaffNumbers();
    paintStaffMarks();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!state.printing) {
          paintStaffNumbers();
          paintStaffMarks();
        }
      });
    }
  });
}

// Draw slur/tie arcs over whichever custom view is currently visible.
function paintSlurs() {
  if (!sheetOpen() || !state.keyInfo) return;
  const spans = Whistle.slurSpans(state.notes);
  if (state.views.jianpu && !isCombinedStaffJianpu()) {
    Whistle.drawSlurs($("jianpu"), ".cell[data-i]", spans);
  }
  if (state.views.holes) {
    Whistle.drawSlurs($("holes"), ".hcell[data-i]", spans);
  }
}

function scheduleSlurs() {
  window.requestAnimationFrame(function () {
    paintSlurs();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        paintSlurs();
      });
    }
  });
}

function scrollLibraryNode(target) {
  window.requestAnimationFrame(function () {
    window.requestAnimationFrame(function () {
      if (target) target.scrollIntoView({ block: "start", behavior: "auto" });
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
  });
}

function scrollToLibraryTarget() {
  const letter = letterFromHash(window.location.hash);
  if (letter) ensureCatalogLetter(letter);
  const target = letter ? document.getElementById("letter-" + letter) : null;
  scrollLibraryNode(target);
}

const TUNE_BY_ID = {};
let catalogSearchTimer = 0;

function makeTuneCard(item) {
  const text = copyOf(item);
  const card = document.createElement("a");
  card.className = "tune-card";
  card.href = publicUrl("tunes/" + item.id + ".html");
  card.dataset.tuneId = item.id;
  const kicker = document.createElement("p");
  kicker.className = "card-kicker";
  const typeId = (item.tags || []).find(function (id) {
    return TAG_GROUPS.type.indexOf(id) >= 0;
  });
  const levelId = (item.tags || []).find(function (id) {
    return TAG_GROUPS.level.indexOf(id) >= 0;
  });
  kicker.textContent = [
    typeId ? tagLabel(typeId, lang()) : "",
    levelId ? tagLabel(levelId, lang()) : "",
    item.meterLabel,
    text.keyLabel,
  ]
    .filter(Boolean)
    .join(" · ");
  const title = document.createElement("h3");
  title.textContent = item.title;
  const why = document.createElement("p");
  why.className = "card-why";
  why.textContent = text.why;
  card.appendChild(kicker);
  card.appendChild(title);
  if (lang() !== "en") {
    const zh = document.createElement("p");
    zh.className = "card-zh";
    zh.textContent = item.titleZh;
    card.appendChild(zh);
  }
  card.appendChild(why);
  return card;
}

function catalogTuneById(id) {
  return TUNE_BY_ID[id] || null;
}

function ensureCatalogIndex() {
  const indexNav = $("catalog-index");
  if (!indexNav || indexNav.childElementCount) return;
  catalogLetters().forEach(function (letter) {
    const link = document.createElement("a");
    link.dataset.letter = letter;
    link.textContent = letter;
    indexNav.appendChild(link);
  });
  indexNav.addEventListener("click", function (event) {
    const link = event.target.closest("[data-letter]");
    if (!link) return;
    if (link.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      return;
    }
    const letter = link.dataset.letter;
    event.preventDefault();
    ensureCatalogLetter(letter);
    history.replaceState(null, "", "#letter-" + letter);
    scrollLibraryNode(document.getElementById("letter-" + letter));
  });
}

function bindCatalogPrefetch(list) {
  if (!list || list.dataset.prefetchBound) return;
  list.dataset.prefetchBound = "1";
  function cardFrom(event) {
    return event.target && event.target.closest
      ? event.target.closest(".tune-card")
      : null;
  }
  function schedule(event) {
    const card = cardFrom(event);
    if (!card || !card.dataset.tuneId) return;
    if (event.relatedTarget && card.contains(event.relatedTarget)) return;
    window.clearTimeout(catalogPrefetchTimer);
    catalogPrefetchTimer = window.setTimeout(function () {
      catalogPrefetchTimer = 0;
      prefetchTune(card.dataset.tuneId);
    }, 90);
  }
  function cancel(event) {
    const card = cardFrom(event);
    if (!card) return;
    if (event.relatedTarget && card.contains(event.relatedTarget)) return;
    window.clearTimeout(catalogPrefetchTimer);
    catalogPrefetchTimer = 0;
  }
  list.addEventListener("pointerover", schedule);
  list.addEventListener("pointerout", cancel);
  list.addEventListener("focusin", schedule);
}

function catalogMatchCount(grouped) {
  let total = (grouped.practice || []).length;
  (grouped.groups || []).forEach(function (group) {
    total += group.tunes.length;
  });
  return total;
}

function resetCatalogView(grouped) {
  if (catalogView.observer) {
    catalogView.observer.disconnect();
    catalogView.observer = null;
  }
  catalogView.grouped = grouped;
  catalogView.practiceIndex = 0;
  catalogView.groupIndex = 0;
  catalogView.tuneIndex = 0;
  catalogView.rendered = 0;
  catalogView.total = catalogMatchCount(grouped);
  catalogView.practiceGrid = null;
  catalogView.currentSection = null;
  catalogView.currentGrid = null;
}

function appendCatalogCards(limit) {
  const list = $("catalog-list");
  const grouped = catalogView.grouped;
  if (!list || !grouped) return;
  const frag = document.createDocumentFragment();
  const empty = $("catalog-empty");

  if (catalogView.practiceIndex < grouped.practice.length) {
    if (!catalogView.practiceGrid) {
      const practice = document.createElement("div");
      practice.className = "catalog-practice";
      const grid = document.createElement("div");
      grid.className = "catalog-grid";
      practice.appendChild(grid);
      catalogView.practiceGrid = grid;
      frag.appendChild(practice);
    }
    const practiceFrag = document.createDocumentFragment();
    while (
      catalogView.practiceIndex < grouped.practice.length &&
      catalogView.rendered < limit
    ) {
      const item = grouped.practice[catalogView.practiceIndex++];
      practiceFrag.appendChild(makeTuneCard(catalogTuneById(item.id) || item));
      catalogView.rendered += 1;
    }
    catalogView.practiceGrid.appendChild(practiceFrag);
  }

  while (
    catalogView.rendered < limit &&
    catalogView.groupIndex < grouped.groups.length
  ) {
    const group = grouped.groups[catalogView.groupIndex];
    if (!catalogView.currentSection || catalogView.currentSection.id !== "letter-" + group.letter) {
      const section = document.createElement("section");
      section.className = "catalog-letter";
      section.id = "letter-" + group.letter;
      const heading = document.createElement("h3");
      heading.className = "catalog-letter-heading";
      heading.textContent = group.letter;
      const grid = document.createElement("div");
      grid.className = "catalog-grid";
      section.appendChild(heading);
      section.appendChild(grid);
      catalogView.currentSection = section;
      catalogView.currentGrid = grid;
      frag.appendChild(section);
    }
    const tuneFrag = document.createDocumentFragment();
    while (
      catalogView.tuneIndex < group.tunes.length &&
      catalogView.rendered < limit
    ) {
      const item = group.tunes[catalogView.tuneIndex++];
      tuneFrag.appendChild(makeTuneCard(catalogTuneById(item.id) || item));
      catalogView.rendered += 1;
    }
    catalogView.currentGrid.appendChild(tuneFrag);
    if (catalogView.tuneIndex >= group.tunes.length) {
      catalogView.groupIndex += 1;
      catalogView.tuneIndex = 0;
      catalogView.currentSection = null;
      catalogView.currentGrid = null;
    } else {
      break;
    }
  }

  if (frag.childNodes.length) {
    if (empty) list.insertBefore(frag, empty);
    else list.appendChild(frag);
  }
}

function ensureCatalogRendered(count) {
  const target = Math.min(count, catalogView.total);
  while (catalogView.rendered < target) {
    appendCatalogCards(Math.min(target, catalogView.rendered + CATALOG_BATCH));
  }
  syncCatalogSentinel();
}

function ensureCatalogLetter(letter) {
  const grouped = catalogView.grouped;
  if (!grouped || !letter) return;
  let count = grouped.practice.length;
  for (let i = 0; i < grouped.groups.length; i++) {
    const group = grouped.groups[i];
    count += group.tunes.length;
    if (group.letter === letter) {
      ensureCatalogRendered(count);
      return;
    }
  }
}

function syncCatalogSentinel() {
  const list = $("catalog-list");
  if (!list) return;
  let sentinel = $("catalog-more");
  if (catalogView.rendered >= catalogView.total) {
    if (catalogView.observer) catalogView.observer.disconnect();
    if (sentinel) sentinel.remove();
    return;
  }
  if (!sentinel) {
    sentinel = document.createElement("div");
    sentinel.className = "catalog-more";
    sentinel.id = "catalog-more";
    list.appendChild(sentinel);
  }
  if (!catalogView.observer) {
    catalogView.observer = new IntersectionObserver(
      function (entries) {
        if (!entries[0] || !entries[0].isIntersecting) return;
        ensureCatalogRendered(catalogView.rendered + CATALOG_BATCH);
      },
      { root: null, rootMargin: "480px 0px", threshold: 0 },
    );
  }
  catalogView.observer.disconnect();
  catalogView.observer.observe(sentinel);
}

function paintCatalogLoading() {
  const list = $("catalog-list");
  if (!list) return;
  list.replaceChildren();
  const loading = document.createElement("p");
  loading.className = "catalog-empty";
  loading.id = "catalog-empty";
  loading.textContent = t().loadingCatalog;
  list.appendChild(loading);
}

async function ensureCatalogPainted() {
  if (pageKind !== "index") return;
  const list = $("catalog-list");
  if (!list) return;
  if (catalogTunes.length) {
    if (!list.querySelector(".tune-card")) paintCatalogList();
    return;
  }
  paintCatalogLoading();
  try {
    await loadCatalog();
    if (state.libraryOpen) paintCatalogList();
  } catch (error) {
    list.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "catalog-empty";
    empty.id = "catalog-empty";
    empty.textContent = t().catalogEmpty;
    list.appendChild(empty);
  }
}

function catalogFilterState() {
  if (!state.catalogFilters)
    state.catalogFilters = { type: [], collection: [], level: [] };
  return state.catalogFilters;
}

function toggleCatalogFilter(group, id) {
  const filters = catalogFilterState();
  const list = filters[group] || [];
  const at = list.indexOf(id);
  if (at >= 0) list.splice(at, 1);
  else list.push(id);
  filters[group] = list;
  syncCatalogFilterButtons();
  if (state.libraryOpen) paintCatalogList();
}

function syncCatalogFilterButtons() {
  const root = $("catalog-filters");
  if (!root) return;
  const filters = catalogFilterState();
  root.querySelectorAll(".catalog-chip").forEach(function (button) {
    const group = button.dataset.group;
    const on = (filters[group] || []).indexOf(button.dataset.tag) >= 0;
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.classList.toggle("is-on", on);
  });
}

function paintCatalogFilters() {
  const root = $("catalog-filters");
  if (!root) return;
  const strings = t();
  const groups = [
    ["type", strings.catalogFilterType],
    ["collection", strings.catalogFilterCollection],
    ["level", strings.catalogFilterLevel],
  ];
  root.replaceChildren();
  groups.forEach(function (pair) {
    const group = pair[0];
    const row = document.createElement("div");
    row.className = "catalog-filter-group";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", pair[1]);
    const label = document.createElement("p");
    label.className = "catalog-filter-label";
    label.textContent = pair[1];
    row.appendChild(label);
    const chips = document.createElement("div");
    chips.className = "catalog-filter-chips";
    TAG_GROUPS[group].forEach(function (id) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "catalog-chip";
      button.dataset.group = group;
      button.dataset.tag = id;
      button.textContent = tagLabel(id, lang());
      button.addEventListener("click", function () {
        toggleCatalogFilter(group, id);
      });
      chips.appendChild(button);
    });
    row.appendChild(chips);
    root.appendChild(row);
  });
  syncCatalogFilterButtons();
}

function paintCatalogList() {
  const list = $("catalog-list");
  const indexNav = $("catalog-index");
  if (!list || !indexNav) return;
  if (!catalogTunes.length) {
    paintCatalogLoading();
    return;
  }
  ensureCatalogIndex();
  bindCatalogPrefetch(list);
  const grouped = groupedCatalog(
    catalogTunes,
    state.catalogQuery,
    state.catalogFilters,
  );
  const present = {};
  grouped.groups.forEach(function (group) {
    present[group.letter] = true;
  });
  resetCatalogView(grouped);
  list.replaceChildren();

  const empty = document.createElement("p");
  empty.className = "catalog-empty";
  empty.id = "catalog-empty";
  empty.hidden = grouped.practice.length + grouped.groups.length > 0;
  empty.textContent = t().catalogEmpty;
  list.appendChild(empty);

  if (catalogView.total) ensureCatalogRendered(CATALOG_BATCH);
  else syncCatalogSentinel();

  indexNav.querySelectorAll("[data-letter]").forEach(function (link) {
    const letter = link.dataset.letter;
    if (present[letter]) {
      link.href = "#letter-" + letter;
      link.removeAttribute("aria-disabled");
      link.removeAttribute("tabindex");
      link.classList.remove("is-off");
    } else {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
      link.tabIndex = -1;
      link.classList.add("is-off");
    }
  });
}

function scheduleCatalogSearch(query) {
  state.catalogQuery = query;
  window.clearTimeout(catalogSearchTimer);
  catalogSearchTimer = window.setTimeout(function () {
    catalogSearchTimer = 0;
    if (state.libraryOpen) paintCatalogList();
  }, 120);
}

function renderIndex() {
  const strings = t();
  document.title = strings.brand;
  const main = $("main");
  main.replaceChildren();

  const hero = document.createElement("section");
  hero.className = "hero";
  hero.setAttribute("aria-label", strings.heroTitle);
  hero.innerHTML =
    '<div class="hero-ornament" aria-hidden="true">' +
    '<svg class="knot" viewBox="0 0 120 120" width="120" height="120">' +
    '<path d="M60 8c18 14 34 14 52 0-10 22-10 42 0 64-18-14-34-14-52 0 10-22 10-42 0-64z" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
    '<path d="M8 60c14-18 14-34 0-52 22 10 42 10 64 0-14 18-14 34 0 52-22-10-42-10-64 0z" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="60" cy="60" r="10" fill="none" stroke="currentColor" stroke-width="2"/>' +
    "</svg>" +
    "</div>" +
    '<div class="hero-copy">' +
    '<p class="hero-kicker" id="hero-kicker"></p>' +
    '<h1 class="hero-title" id="hero-title"></h1>' +
    '<p class="hero-lead" id="hero-lead"></p>' +
    '<div class="hero-actions">' +
    '<button type="button" class="hero-cta" id="hero-cta"></button>' +
    '<a class="hero-cta" id="hero-practice" href="' + publicUrl("practice.html") + '"></a>' +
    '<button type="button" class="hero-cta" id="hero-transcribe"></button>' +
    '<a class="hero-cta" id="hero-resources" href="' + publicUrl("resources.html") + '"></a>' +
    "</div>" +
    "</div>";

  const wrap = document.createElement("section");
  wrap.className = "catalog";
  wrap.id = "library";
  wrap.setAttribute("aria-labelledby", "library-heading");
  if (!state.libraryOpen) {
    wrap.setAttribute("inert", "");
    wrap.setAttribute("aria-hidden", "true");
  } else {
    wrap.setAttribute("aria-hidden", "false");
  }

  const heading = document.createElement("h2");
  heading.id = "library-heading";
  heading.className = "library-heading";
  heading.textContent = strings.back;

  const kicker = document.createElement("p");
  kicker.className = "hero-kicker";
  kicker.id = "library-kicker";
  kicker.textContent = strings.heroKicker;

  const note = document.createElement("p");
  note.className = "catalog-note";
  note.id = "catalog-note";
  note.textContent = strings.libraryNote;

  const tools = document.createElement("div");
  tools.className = "catalog-tools";
  const filterInput = document.createElement("input");
  filterInput.type = "search";
  filterInput.id = "catalog-filter";
  filterInput.className = "catalog-filter";
  filterInput.autocomplete = "off";
  filterInput.spellcheck = false;
  filterInput.value = state.catalogQuery;
  filterInput.placeholder = strings.catalogFilterPlaceholder;
  filterInput.setAttribute("aria-label", strings.catalogFilter);
  tools.appendChild(filterInput);
  const filters = document.createElement("div");
  filters.className = "catalog-filters";
  filters.id = "catalog-filters";
  tools.appendChild(filters);

  const list = document.createElement("div");
  list.className = "catalog-list";
  list.id = "catalog-list";

  const oldIndex = $("catalog-index");
  if (oldIndex) oldIndex.remove();
  const indexNav = document.createElement("nav");
  indexNav.className = "catalog-index";
  indexNav.id = "catalog-index";
  indexNav.setAttribute("aria-label", strings.catalogIndex);

  wrap.appendChild(kicker);
  wrap.appendChild(heading);
  wrap.appendChild(note);
  wrap.appendChild(tools);
  wrap.appendChild(list);
  main.appendChild(hero);
  main.appendChild(wrap);
  $("app").appendChild(indexNav);

  filterInput.addEventListener("input", function () {
    scheduleCatalogSearch(filterInput.value);
  });
  resetCatalogView({ practice: [], groups: [] });
  paintCatalogFilters();
  if (state.libraryOpen) {
    if (catalogTunes.length) paintCatalogList();
    else paintCatalogLoading();
  }

  $("hero-cta").addEventListener("click", function () {
    setLibraryOpen(true);
  });
  $("hero-transcribe").addEventListener("click", openTranscribe);

  paintChrome();
  document.body.classList.toggle("is-open", state.libraryOpen);
}

function renderOptions(width) {
  // scale:1 — abcjs scale uses CSS transform and the host sets overflow:hidden,
  // which clips the right edge of dense systems in screen and PDF export.
  const combined = isCombinedStaffJianpu();
  const item = tune();
  const transpose = item && item.degreeMode ? transposeOffset(item) : 0;
  const printing = state.printing;
  return {
    add_classes: true,
    foregroundColor: "#241c16",
    paddingleft: 0,
    // Leave room for the final barline / ledger so PDF export does not clip.
    paddingright: printing ? 16 : 12,
    paddingtop: 8,
    paddingbottom: combined ? 56 : 8,
    staffwidth: Math.round(width),
    scale: 1,
    visualTranspose: transpose,
    wrap: {
      // Print: tighter maxSpacing packs long-note systems instead of stretching
      // a few half/whole notes across the full page width.
      minSpacing: printing ? 1.2 : 1.35,
      maxSpacing: printing ? 1.75 : 2.4,
      preferredMeasuresPerLine: printing ? 4 : 4,
    },
    clickListener: function (elem) {
      if (elem && typeof elem._i === "number") onNote(elem._i);
    },
  };
}

function staffRenderWidth(paper) {
  if (state.printing) return PRINT_STAFF_WIDTH;
  return Math.max(280, paper.clientWidth - 56);
}

function bindSvg(staffEl, notes) {
  const glyphs = Array.prototype.filter.call(
    staffEl.querySelectorAll(".abcjs-note, .abcjs-rest"),
    function (el) {
      if (el.closest(".abcjs-grace")) return false;
      return !el.parentElement.closest(".abcjs-note, .abcjs-rest");
    },
  );
  if (glyphs.length !== notes.length) {
    console.warn("staff/jianpu count", glyphs.length, notes.length);
  }
  notes.forEach(function (note, i) {
    note.svg = glyphs[i] || null;
  });
}

function assignBars(bars) {
  let number = 0;
  let started = false;
  bars.forEach(function (bar) {
    const dur = bar.notes.reduce(function (sum, note) {
      return sum + note.duration;
    }, 0);
    if (!started && dur < state.barLen * 0.75) {
      bar.pickup = true;
      bar.number = 0;
      return;
    }
    started = true;
    number += 1;
    bar.number = number;
  });
}

function chunkBars(item, bars) {
  const chunks = [];
  let cursor = 0;
  item.lines.forEach(function (line) {
    const count = barsIn(line.abc);
    chunks.push({
      label: line.label,
      bars: bars.slice(cursor, cursor + count),
    });
    cursor += count;
  });
  if (cursor !== bars.length) {
    console.warn("bar split", cursor, bars.length);
    return [{ label: "", bars: bars }];
  }
  return chunks;
}

function draftButton(id, label, onClick, title) {
  const button = document.createElement("button");
  button.type = "button";
  button.id = id;
  button.textContent = label;
  if (title) button.title = title;
  button.addEventListener("click", onClick);
  return button;
}

function closePopMenus() {
  document.querySelectorAll(".menu-pop .menu-list").forEach(function (list) {
    list.hidden = true;
    const button =
      list.parentElement && list.parentElement.querySelector(":scope > button");
    if (button) button.setAttribute("aria-expanded", "false");
  });
}

function holdMenus() {
  menuLock += 1;
  window.requestAnimationFrame(function () {
    menuLock -= 1;
  });
}

function closeNoteMenu() {
  if (menuLock) return;
  noteMenuState = null;
  const menu = $("note-menu");
  const sub = $("note-submenu");
  if (menu) {
    menu.hidden = true;
    menu.replaceChildren();
  }
  if (sub) {
    sub.hidden = true;
    sub.replaceChildren();
  }
}

function closeMenus() {
  closePopMenus();
  closeNoteMenu();
}

function togglePop(buttonId, listId) {
  const list = $(listId);
  const button = $(buttonId);
  if (!list || !button) return;
  const willOpen = list.hidden;
  closePopMenus();
  closeNoteMenu();
  if (!willOpen) return;
  list.hidden = false;
  button.setAttribute("aria-expanded", "true");
}

function menuSep() {
  const sep = document.createElement("div");
  sep.className = "menu-sep";
  sep.setAttribute("role", "separator");
  return sep;
}

function menuButton(label, onClick, opts) {
  const options = opts || {};
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label;
  if (options.id) button.id = options.id;
  if (options.title) button.title = options.title;
  if (options.sub) {
    button.classList.add("has-sub");
    button.setAttribute("aria-haspopup", "true");
  }
  if (options.check) {
    button.setAttribute("role", "menuitemcheckbox");
    button.setAttribute("aria-checked", options.checked ? "true" : "false");
  } else {
    button.setAttribute("role", "menuitem");
  }
  if (options.disabled) button.disabled = true;
  button.addEventListener("click", function (event) {
    event.stopPropagation();
    if (!options.keep) closeMenus();
    onClick();
  });
  return button;
}

function placeFixed(el, x, y) {
  el.hidden = false;
  el.style.visibility = "hidden";
  el.style.left = "0px";
  el.style.top = "0px";
  const rect = el.getBoundingClientRect();
  let left = x;
  let top = y;
  if (left + rect.width > window.innerWidth - 8)
    left = Math.max(8, window.innerWidth - rect.width - 8);
  if (top + rect.height > window.innerHeight - 8)
    top = Math.max(8, window.innerHeight - rect.height - 8);
  el.style.left = Math.round(left) + "px";
  el.style.top = Math.round(top) + "px";
  el.style.visibility = "";
}

function placeSubmenu(el, anchor) {
  el.hidden = false;
  el.style.visibility = "hidden";
  el.style.left = "0px";
  el.style.top = "0px";
  const rect = el.getBoundingClientRect();
  const host = anchor.getBoundingClientRect();
  let left = host.right - 4;
  if (left + rect.width > window.innerWidth - 8)
    left = host.left - rect.width + 4;
  if (left < 8) left = 8;
  let top = host.top;
  if (top + rect.height > window.innerHeight - 8)
    top = Math.max(8, window.innerHeight - rect.height - 8);
  el.style.left = Math.round(left) + "px";
  el.style.top = Math.round(top) + "px";
  el.style.visibility = "";
}

function hideSubmenu() {
  if (!noteMenuState) return;
  noteMenuState.submenu = false;
  const sub = $("note-submenu");
  if (sub) sub.hidden = true;
}

function ornamentItems(note) {
  const strings = t();
  const marks = note.ornaments || emptyOrnaments();
  const spans = slurSpans(state.notes).filter(function (span) {
    return span.type === "slur";
  });
  const inSlur = spans.some(function (span) {
    return note.i >= span.from && note.i <= span.to;
  });
  const shortNote = note.duration < 0.375;
  let lowBell = false;
  if (note.midi != null && state.keyInfo) {
    const info = Whistle.fingeringFor(note.midi, state.bell, {
      flats: state.keyInfo.flats,
      sameHoles: true,
    });
    lowBell = info.playable && info.interval === 0;
  }
  let next = note.i + 1;
  while (next < state.notes.length && state.notes[next].rest) next += 1;
  return [
    { kind: "tongue", label: strings.ornTongue, checked: !!marks.tongue },
    {
      kind: "slur",
      label: strings.ornSlur,
      checked: inSlur,
      disabled: next >= state.notes.length && !inSlur,
    },
    { kind: "upperCut", label: strings.ornUpper, checked: !!marks.upperCut },
    { kind: "lowerCut", label: strings.ornLower, checked: !!marks.lowerCut },
    { kind: "tap", label: strings.ornTap, checked: !!marks.tap },
    {
      kind: "long",
      label: strings.ornRoll,
      title: shortNote ? strings.ornRollHint : "",
      checked: marks.roll === "long",
    },
    {
      kind: "short",
      label: strings.ornShort,
      title: shortNote ? strings.ornRollHint : "",
      checked: marks.roll === "short",
    },
    { kind: "slide", label: strings.ornSlide, checked: !!marks.slide },
    { kind: "fall", label: strings.ornFall, checked: !!marks.fall },
    {
      kind: "crann",
      label: strings.ornCrann,
      title: lowBell ? "" : strings.ornCrannHint,
      checked: !!marks.crann,
    },
    { kind: "breath", label: strings.ornBreath, checked: !!marks.breath },
    { sep: true },
    {
      kind: "reset",
      label: strings.ornReset,
      check: false,
      disabled: state.ornamentEdits.size === 0,
    },
  ];
}

function fillOrnamentMenu(host, note) {
  host.replaceChildren();
  ornamentItems(note).forEach(function (item) {
    if (item.sep) {
      host.appendChild(menuSep());
      return;
    }
    host.appendChild(
      menuButton(
        item.label,
        function () {
          onOrnament(item.kind);
        },
        {
          title: item.title,
          check: item.check !== false,
          checked: !!item.checked,
          disabled: !!item.disabled,
          keep: true,
        },
      ),
    );
  });
}

function openSubmenu(anchor) {
  const sub = $("note-submenu");
  const note = noteMenuState && state.notes[noteMenuState.index];
  if (!sub || !note) return;
  fillOrnamentMenu(sub, note);
  placeSubmenu(sub, anchor);
}

function paintNoteMenu() {
  const menu = $("note-menu");
  const sub = $("note-submenu");
  if (!noteMenuState || !menu || !sub) return;
  const note = state.notes[noteMenuState.index];
  if (!note) {
    noteMenuState = null;
    menu.hidden = true;
    sub.hidden = true;
    return;
  }
  const strings = t();
  const index = note.i;
  const editable = !!(state.draft && note.src >= 0);
  menu.replaceChildren();
  if (note.rest) {
    sub.hidden = true;
    if (!editable) {
      noteMenuState = null;
      menu.hidden = true;
      return;
    }
    menu.appendChild(
      menuButton(strings.noteDelete, function () {
        editSelected("delete", 1, index);
      }),
    );
    menu.appendChild(
      menuButton(strings.noteMerge, function () {
        editSelected("merge", 1, index);
      }),
    );
    placeFixed(menu, noteMenuState.x, noteMenuState.y);
    return;
  }
  if (!editable) {
    sub.hidden = true;
    fillOrnamentMenu(menu, note);
    placeFixed(menu, noteMenuState.x, noteMenuState.y);
    return;
  }
  [
    [strings.noteUp, "step", 1],
    [strings.noteDown, "step", -1],
    [strings.noteOctaveUp, "octave", 1],
    [strings.noteOctaveDown, "octave", -1],
  ].forEach(function (item) {
    const button = menuButton(item[0], function () {
      editSelected(item[1], item[2], index);
    });
    button.addEventListener("mouseenter", hideSubmenu);
    menu.appendChild(button);
  });
  const source =
    state.draft.draft && note.src >= 0
      ? state.draft.draft.notes[note.src]
      : null;
  if (source && source.alt != null) {
    const alt = menuButton(strings.noteAlt, function () {
      editSelected("alt", 1, index);
    });
    alt.addEventListener("mouseenter", hideSubmenu);
    menu.appendChild(alt);
  }
  const del = menuButton(strings.noteDelete, function () {
    editSelected("delete", 1, index);
  });
  const merge = menuButton(strings.noteMerge, function () {
    editSelected("merge", 1, index);
  });
  del.addEventListener("mouseenter", hideSubmenu);
  merge.addEventListener("mouseenter", hideSubmenu);
  menu.appendChild(del);
  menu.appendChild(merge);
  const sep = menuSep();
  sep.addEventListener("mouseenter", hideSubmenu);
  menu.appendChild(sep);
  const parent = menuButton(
    strings.ornMenu,
    function () {
      if (!noteMenuState) return;
      noteMenuState.submenu = true;
      const again = menu.querySelector(".has-sub");
      if (again) openSubmenu(again);
    },
    { sub: true, keep: true },
  );
  parent.addEventListener("mouseenter", function () {
    if (!noteMenuState) return;
    noteMenuState.submenu = true;
    openSubmenu(parent);
  });
  menu.appendChild(parent);
  placeFixed(menu, noteMenuState.x, noteMenuState.y);
  if (noteMenuState.submenu) openSubmenu(parent);
  else sub.hidden = true;
}

function noteFromPointer(event) {
  const target =
    event.target && event.target.nodeType === 1
      ? event.target
      : event.target && event.target.parentElement;
  if (!target || !target.closest) return null;
  const cell = target.closest(
    ".cell[data-i], .hcell[data-i], .staff-num[data-i]",
  );
  if (cell) return state.notes[Number(cell.dataset.i)] || null;
  if (!target.closest("#staff")) return null;
  let found = null;
  state.notes.forEach(function (note) {
    if (note.svg && (note.svg === target || note.svg.contains(target)))
      found = note;
  });
  return found;
}

function openNoteMenu(note, x, y) {
  closePopMenus();
  noteMenuState = { index: note.i, x: x, y: y, submenu: false };
  state.index = note.i;
  holdMenus();
  highlight(note);
  paintNoteMenu();
}

function onContextMenu(event) {
  const target =
    event.target && event.target.nodeType === 1
      ? event.target
      : event.target && event.target.parentElement;
  if (target && target.closest(".menu-list, .menu-pop")) {
    event.preventDefault();
    return;
  }
  if (!sheetOpen() || !state.notes.length) {
    closeMenus();
    return;
  }
  const note = noteFromPointer(event);
  if (!note) {
    closeMenus();
    return;
  }
  const editable = !!(state.draft && note.src >= 0);
  if (note.rest && !editable) return;
  event.preventDefault();
  openNoteMenu(note, event.clientX, event.clientY);
}

function draftMarkCount() {
  const notes = state.draft && state.draft.draft ? state.draft.draft.notes : [];
  return notes.filter(function (note) {
    return note.unsure || note.suspect;
  }).length;
}

function setDraftTempoScale(target) {
  const current = state.draftTempoScale || 1;
  if (target === current || !state.draft) return;
  forgetModelPlan();
  const factor = target / current;
  try {
    const next = reviseDraft(state.draft, { tempoScale: factor });
    state.draftTempoScale = target;
    applyDraft(next);
  } catch (error) {
    /* keep the current draft */
  }
}

function draftFactSelect(kind, strings) {
  const select = document.createElement("select");
  select.id = kind === "key" ? "draft-key" : "draft-meter";
  select.setAttribute(
    "aria-label",
    kind === "key" ? strings.key : strings.meter,
  );
  if (kind === "key") {
    const keys = transcribeApi ? transcribeApi.TRANSCRIBE_KEYS : [];
    keys.forEach(function (key) {
      const opt = document.createElement("option");
      opt.value = key.id;
      opt.textContent = keyOptionLabel(key, strings);
      select.appendChild(opt);
    });
    select.value = state.draft.key;
    select.addEventListener("change", function () {
      forgetModelPlan();
      try {
        applyDraft(reviseDraft(state.draft, { key: select.value }));
      } catch (error) {
        /* keep the current draft */
      }
    });
  } else {
    METERS.forEach(function (meter) {
      const opt = document.createElement("option");
      opt.value = meter;
      opt.textContent = meter;
      select.appendChild(opt);
    });
    select.value = state.draft.meter;
    select.addEventListener("change", function () {
      forgetModelPlan();
      try {
        applyDraft(reviseDraft(state.draft, { meter: select.value }));
      } catch (error) {
        /* keep the current draft */
      }
    });
  }
  return select;
}

function draftBar() {
  const bar = document.createElement("div");
  bar.className = "draft-tools";
  const strings = t();
  const scale = state.draftTempoScale || 1;

  if (state.variants && state.variants.length > 1) {
    const versions = document.createElement("div");
    versions.className = "draft-seg draft-versions";
    versions.setAttribute("role", "group");
    versions.setAttribute("aria-label", strings.draftVersions);
    const versionName = document.createElement("span");
    versionName.className = "draft-seg-label";
    versionName.textContent = strings.draftVersions;
    versions.appendChild(versionName);
    state.variants.forEach(function (variant, index) {
      const label =
        lang() === "en"
          ? variant.draft.variantLabelEn ||
            variant.draft.variantLabel ||
            String(index + 1)
          : variant.draft.variantLabel || String(index + 1);
      const button = draftButton(
        "draft-variant-" + index,
        label,
        function () {
          selectVariant(index);
        },
        strings.draftVersionHint,
      );
      button.setAttribute(
        "aria-pressed",
        index === state.variantIndex ? "true" : "false",
      );
      if (index === state.variantIndex) button.classList.add("is-active");
      versions.appendChild(button);
    });
    bar.appendChild(versions);
  }

  const review = document.createElement("div");
  review.className = "draft-group draft-review";
  const marked = draftMarkCount();
  const nextLabel = marked
    ? fmt(strings.draftNextCount, { n: marked })
    : strings.draftNext;
  review.appendChild(draftButton("draft-next", nextLabel, nextUnsure));

  const adjust = document.createElement("div");
  adjust.className = "menu-pop align-end";
  const adjustToggle = draftButton(
    "draft-adjust",
    strings.draftAdjust,
    function () {
      togglePop("draft-adjust", "draft-adjust-menu");
    },
  );
  adjustToggle.setAttribute("aria-haspopup", "true");
  adjustToggle.setAttribute("aria-expanded", "false");
  adjustToggle.setAttribute("aria-controls", "draft-adjust-menu");
  const adjustMenu = document.createElement("div");
  adjustMenu.id = "draft-adjust-menu";
  adjustMenu.className = "menu-list";
  adjustMenu.hidden = true;
  adjustMenu.setAttribute("role", "menu");
  adjustMenu.appendChild(
    menuButton(strings.draftBarBack, function () {
      forgetModelPlan();
      applyDraft(reviseDraft(state.draft, { phaseDelta: 1 }));
    }),
  );
  adjustMenu.appendChild(
    menuButton(strings.draftBarForward, function () {
      forgetModelPlan();
      applyDraft(reviseDraft(state.draft, { phaseDelta: -1 }));
    }),
  );
  adjustMenu.appendChild(menuSep());
  [
    { label: strings.draftSlower, title: strings.draftTempoHalf, value: 2 },
    { label: strings.draftTempoReset, title: strings.draftTempoOne, value: 1 },
    { label: strings.draftFaster, title: strings.draftTempoDouble, value: 0.5 },
  ].forEach(function (item) {
    adjustMenu.appendChild(
      menuButton(
        item.label,
        function () {
          setDraftTempoScale(item.value);
        },
        { title: item.title, check: true, checked: scale === item.value },
      ),
    );
  });
  adjustMenu.appendChild(menuSep());
  adjustMenu.appendChild(
    menuButton(strings.draftOctaveDown, function () {
      forgetModelPlan();
      applyDraft(reviseDraft(state.draft, { octaveDelta: -1 }));
    }),
  );
  adjustMenu.appendChild(
    menuButton(strings.draftOctaveUp, function () {
      forgetModelPlan();
      applyDraft(reviseDraft(state.draft, { octaveDelta: 1 }));
    }),
  );
  adjustMenu.appendChild(menuSep());
  adjustMenu.appendChild(menuButton(strings.draftNoise, dropSuspects));
  const regionReady = !!loopSpan();
  adjustMenu.appendChild(
    menuButton(strings.draftRegion, retranscribeLoop, {
      id: "draft-region",
      title: regionReady ? "" : strings.draftRegionHint,
      disabled: !regionReady,
    }),
  );
  adjust.appendChild(adjustToggle);
  adjust.appendChild(adjustMenu);
  review.appendChild(adjust);
  bar.appendChild(review);

  const status = document.createElement("p");
  status.id = "draft-status";
  status.className = "draft-status";
  status.textContent = state.folderNote || "";
  bar.appendChild(status);
  return bar;
}

let llmJob = 0;

function forgetModelPlan() {
  llmJob += 1;
  state.llm = null;
  state.undoTune = null;
}

function paintLlmDialog() {
  const strings = t();
  const title = $("llm-title");
  if (!title) return;
  title.textContent = strings.llmSettings;
  $("llm-lead").textContent = strings.llmLead;
  $("llm-base-name").textContent = strings.llmBaseUrl;
  $("llm-key-name").textContent = strings.llmApiKey;
  $("llm-model-name").textContent = strings.llmModel;
  $("llm-save").textContent = strings.llmSave;
  $("llm-test").textContent = strings.llmTest;
  $("llm-clear").textContent = strings.llmClear;
  $("llm-close").textContent = strings.llmClose;
}

async function openLlmSettings() {
  const llm = await loadLlm();
  const stored = llm.readLlmSettings();
  $("llm-base").value = stored.baseUrl;
  $("llm-key").value = stored.apiKey;
  $("llm-model").value = stored.model;
  $("llm-status").textContent = stored.connectionOk ? t().llmOk : "";
  state.llmOpen = true;
  $("llm-dialog").hidden = false;
  $("llm-key").focus();
}

function closeLlmSettings() {
  state.llmOpen = false;
  const dialog = $("llm-dialog");
  if (dialog) dialog.hidden = true;
}

function settingsFromForm() {
  const defaults = llmApi
    ? llmApi.DEFAULT_LLM_SETTINGS
    : { baseUrl: "", model: "" };
  return {
    baseUrl: $("llm-base").value.trim() || defaults.baseUrl,
    apiKey: $("llm-key").value.trim(),
    model: $("llm-model").value.trim() || defaults.model,
    connectionOk: false,
  };
}

function reviewPanel(item) {
  const strings = t();
  const review = item.draft.review;
  const box = document.createElement("section");
  box.className = "draft-eval";
  box.id = "draft-eval";
  const title = document.createElement("h2");
  title.textContent = strings.reviewTitle;
  box.appendChild(title);
  const verdict = document.createElement("p");
  verdict.className = "draft-verdict verdict-" + review.verdict;
  verdict.textContent = strings["verdict_" + review.verdict] || "";
  box.appendChild(verdict);
  const list = document.createElement("ul");
  list.className = "draft-axes";
  (review.axes || []).forEach(function (axis) {
    const li = document.createElement("li");
    li.className = axis.ok ? "is-ok" : "is-unsure";
    const name = strings["axis_" + axis.id] || axis.id;
    const mark = axis.ok ? strings.axisOk : strings.axisUnsure;
    const reason = strings["reason_" + axis.reason] || "";
    li.textContent = name + " · " + mark + (reason ? " · " + reason : "");
    list.appendChild(li);
  });
  box.appendChild(list);

  const actions = document.createElement("div");
  actions.className = "draft-llm-actions";
  const ask = document.createElement("button");
  ask.type = "button";
  ask.id = "llm-ask";
  ask.className = review.verdict === "ask" ? "is-primary" : "";
  const loading = state.llm && state.llm.status === "loading";
  ask.textContent = loading ? strings.llmAsking : strings.llmAsk;
  ask.disabled = !!loading;
  ask.addEventListener("click", askModel);
  actions.appendChild(ask);
  if (state.undoTune) {
    const undo = document.createElement("button");
    undo.type = "button";
    undo.id = "llm-undo";
    undo.textContent = strings.llmUndo;
    undo.addEventListener("click", undoModel);
    actions.appendChild(undo);
  }
  box.appendChild(actions);

  const model = state.llm;
  if (model && model.status === "error") {
    const err = document.createElement("p");
    err.className = "draft-llm-note is-unsure";
    err.textContent = model.message || strings.llmFail;
    box.appendChild(err);
  }
  if (model && model.prepared) {
    const prepared = model.prepared;
    if (prepared.summary) {
      const summary = document.createElement("p");
      summary.className = "draft-llm-note";
      summary.textContent = prepared.summary;
      box.appendChild(summary);
    }
    if (prepared.findings && prepared.findings.length) {
      const heading = document.createElement("h3");
      heading.textContent = strings.llmFindings;
      box.appendChild(heading);
      const findings = document.createElement("ul");
      findings.className = "draft-axes";
      prepared.findings.forEach(function (item) {
        const li = document.createElement("li");
        li.className = item.status === "ok" ? "is-ok" : "is-unsure";
        const name = strings["axis_" + item.axis] || item.axis;
        li.textContent = name + (item.detail ? " · " + item.detail : "");
        findings.appendChild(li);
      });
      box.appendChild(findings);
    }
    if (prepared.rejected && prepared.rejected.length) {
      const dropped = document.createElement("p");
      dropped.className = "draft-llm-note is-unsure";
      dropped.textContent = fmt(strings.llmDropped, {
        n: prepared.rejected.length,
      });
      box.appendChild(dropped);
    }
    const apply = document.createElement("button");
    apply.type = "button";
    apply.id = "llm-apply";
    apply.className = "is-primary";
    apply.textContent = strings.llmApply;
    apply.disabled = !prepared.applicable || model.status === "applied";
    if (
      !prepared.applicable &&
      !(prepared.rejected && prepared.rejected.length)
    ) {
      const none = document.createElement("p");
      none.className = "draft-llm-note";
      none.textContent = strings.llmNone;
      box.appendChild(none);
    }
    apply.addEventListener("click", applyModel);
    box.appendChild(apply);
    if (model.status === "applied") {
      const done = document.createElement("p");
      done.className = "draft-llm-note";
      done.textContent = strings.llmApplied;
      box.appendChild(done);
    }
  }
  return box;
}

function llmMessage(error) {
  if (llmApi && error instanceof llmApi.LlmError) {
    if (error.code === "missing_key") return t().llmMissing;
    if (error.code === "empty") return t().llmEmpty;
    if (error.code === "parse") return t().llmParse;
    if (error.code === "aborted") return "";
  }
  if (error && (error.code === "parse" || error.code === "shape"))
    return t().llmParse;
  return error && error.message ? error.message : t().llmFail;
}

async function askModel() {
  const tune = state.draft;
  if (!tune || !tune.draft || !tune.draft.review) return;
  const llm = await loadLlm();
  if (!llm.hasLlmApiKey()) {
    openLlmSettings();
    $("llm-status").textContent = t().llmMissing;
    return;
  }
  const job = ++llmJob;
  state.llm = { status: "loading" };
  render();
  try {
    const built = llm.buildLlmMessages(tune, lang());
    const text = await llm.chatCompletion({
      messages: built.messages,
      temperature: 0,
      maxTokens: 600,
      cache: { scope: "sheet.revise", payload: built.payload },
    });
    if (job !== llmJob || state.draft !== tune) return;
    const parsed = llm.parseLlmResponse(text);
    state.llm = { status: "ready", prepared: llm.preparePlan(tune, parsed) };
  } catch (error) {
    if (job !== llmJob) return;
    if (llmApi && error instanceof llmApi.LlmError && error.code === "aborted")
      return;
    state.llm = { status: "error", message: llmMessage(error) };
  }
  if (job === llmJob) render();
}

function applyModel() {
  const tune = state.draft;
  const prepared = state.llm && state.llm.prepared;
  if (!tune || !prepared || !prepared.applicable || !llmApi) return;
  state.undoTune = tune;
  try {
    const next = llmApi.applyPrepared(tune, prepared);
    state.llm = { status: "applied", prepared: prepared };
    applyDraft(next);
  } catch (error) {
    state.undoTune = null;
    state.llm = {
      status: "error",
      message: llmMessage(error),
      prepared: prepared,
    };
    render();
  }
}

function undoModel() {
  if (!state.undoTune) return;
  const previous = state.undoTune;
  state.undoTune = null;
  state.llm = null;
  applyDraft(previous);
}

function mountStaff(staff, abc, transpose) {
  if (!window.ABCJS) return null;
  const paper = staff.parentElement && staff.parentElement.parentElement;
  const width = staffRenderWidth(paper || staff);
  const options = renderOptions(width);
  options.visualTranspose = transpose;
  const rendered = window.ABCJS.renderAbc(staff, abc, options);
  staff.style.overflow = "visible";
  staff.querySelectorAll("svg").forEach(function (svg) {
    const w = Number(svg.getAttribute("width"));
    const h = Number(svg.getAttribute("height"));
    if (w > 0 && h > 0 && !svg.getAttribute("viewBox")) {
      svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    }
    svg.style.transform = "none";
  });
  hidePrivateAnnotations(staff);
  return rendered[0];
}

function scoreKey(keyInfo) {
  const sig = (keyInfo && keyInfo.raw) || {};
  let acc = "";
  if (sig.acc === "sharp" || sig.acc === "#") acc = "#";
  else if (sig.acc === "flat" || sig.acc === "b") acc = "b";
  let mode = String(sig.mode || "");
  if (!mode || mode === "major") mode = "";
  return (sig.root || "C") + acc + mode;
}

function editedScoreAbc(item) {
  return formatScore({
    title: item.title,
    meter: item.meter,
    unit: item.unit,
    tempo: item.tempoQ,
    key: scoreKey(state.keyInfo),
    keyInfo: state.keyInfo,
    bars: state.bars,
  });
}

function clearOrnamentSession() {
  state.ornamentEdits = new Map();
  state.ornamentUndo = [];
  state.ornamentRedo = [];
}

function captureOrnamentBase() {
  state.notes.forEach(function (note) {
    note.baseOrnaments = cloneOrnaments(note.ornaments || emptyOrnaments());
    note.baseSlurTo = !!note.slurTo;
    note.baseSlurFrom = !!note.slurFrom;
  });
}

function placePitch(pitch, shift) {
  if (!pitch) return null;
  if (pitch.midi == null || !shift) return Object.assign({}, pitch);
  const midi = pitch.midi + shift;
  const jp = jianpuOf(midi, state.keyInfo);
  return { midi: midi, num: jp.num, acc: jp.acc, oct: jp.oct };
}

function ornamentsAt(edit, note) {
  const shift = edit.anchor == null ? 0 : note.midi - edit.anchor;
  const source = cloneOrnaments(edit.ornaments);
  if (!shift) return source;
  source.upperCut = placePitch(source.upperCut, shift);
  source.tap = placePitch(source.tap, shift);
  source.slide = placePitch(source.slide, shift);
  return source;
}

function applyOrnamentEdits() {
  state.notes.forEach(function (note, index) {
    const edit = state.ornamentEdits.get(index);
    note.ornaments =
      edit && edit.ornaments
        ? ornamentsAt(edit, note)
        : cloneOrnaments(note.baseOrnaments);
    note.slurTo = edit && edit.slurTo != null ? edit.slurTo : !!note.baseSlurTo;
    note.slurFrom =
      edit && edit.slurFrom != null ? edit.slurFrom : !!note.baseSlurFrom;
    applyDerived(note);
  });
}

function serializeOrnamentEdits() {
  const rows = [];
  state.ornamentEdits.forEach(function (value, key) {
    rows.push([key, JSON.parse(JSON.stringify(value))]);
  });
  return rows;
}

function restoreOrnamentEdits(rows) {
  state.ornamentEdits = new Map(
    rows.map(function (row) {
      return [row[0], JSON.parse(JSON.stringify(row[1]))];
    }),
  );
}

function pushOrnamentUndo() {
  state.ornamentUndo.push(serializeOrnamentEdits());
  if (state.ornamentUndo.length > 50) state.ornamentUndo.shift();
  state.ornamentRedo = [];
}

function ornamentEdit(index) {
  let edit = state.ornamentEdits.get(index);
  if (!edit) {
    edit = {};
    state.ornamentEdits.set(index, edit);
  }
  return edit;
}

function visibleScoreViews() {
  return {
    jianpu: state.printing || (state.views.jianpu && !isCombinedStaffJianpu()),
    holes: state.printing || state.views.holes,
  };
}

function paintCustomViews(item) {
  const jianpuHost = $("jianpu");
  const holesHost = $("holes");
  if (!jianpuHost || !holesHost || !item) return;
  const need = visibleScoreViews();
  if (!need.jianpu && !need.holes) return;
  if (need.jianpu) jianpuHost.replaceChildren();
  if (need.holes) holesHost.replaceChildren();
  const labels = { pickup: t().pickup };
  const options = { fingers: false, pickupLabel: t().pickup };
  chunkBars(item, state.bars).forEach(function (chunk) {
    if (chunk.label && chunk.bars[0]) chunk.bars[0].part = chunk.label;
    if (!chunk.bars.length) return;
    if (chunk.label && need.jianpu) {
      const partJ = document.createElement("div");
      partJ.className = "part";
      partJ.textContent = chunk.label;
      jianpuHost.appendChild(partJ);
    }
    if (chunk.label && need.holes) {
      const partH = document.createElement("div");
      partH.className = "part";
      partH.textContent = chunk.label;
      holesHost.appendChild(partH);
    }
    if (need.jianpu)
      jianpuHost.appendChild(
        Whistle.renderBars(chunk.bars, state.beatLen, options),
      );
    if (need.holes) {
      holesHost.appendChild(
        Whistle.renderHoleLine(
          chunk.bars,
          state.beatLen,
          state.bell,
          state.keyInfo,
          lang(),
          labels,
        ),
      );
    }
  });
  if (need.holes) renderLegend();
  paintUnsure();
  scheduleSlurs();
}

function repaintScore() {
  const item = tune();
  const staff = $("staff");
  if (!item || !staff || !state.keyInfo) return;
  paintCustomViews(item);
  const transpose = item.degreeMode ? transposeOffset(item) : 0;
  mountStaff(
    staff,
    state.ornamentEdits.size ? editedScoreAbc(item) : fullAbc(item),
    state.ornamentEdits.size ? 0 : transpose,
  );
  sliceStaffSystems(staff);
  bindSvg(staff, state.notes);
  hidePrivateAnnotations(staff);
  paintUnsure();
  paintLoop();
  paintFootnote(item);
  scheduleStaffNumbers();
}

function refreshOrnamentNote() {
  applyOrnamentEdits();
  repaintScore();
  const index = noteMenuState ? noteMenuState.index : state.index;
  const note = state.notes[index];
  holdMenus();
  if (note) highlight(note);
  if (noteMenuState) paintNoteMenu();
}

function undoOrnament() {
  if (!state.ornamentUndo.length || !sheetOpen()) return;
  state.ornamentRedo.push(serializeOrnamentEdits());
  restoreOrnamentEdits(state.ornamentUndo.pop());
  refreshOrnamentNote();
}

function redoOrnament() {
  if (!state.ornamentRedo.length || !sheetOpen()) return;
  state.ornamentUndo.push(serializeOrnamentEdits());
  restoreOrnamentEdits(state.ornamentRedo.pop());
  refreshOrnamentNote();
}

function toggleSlurEdit(index) {
  const spans = slurSpans(state.notes).filter(function (span) {
    return span.type === "slur";
  });
  const span = spans.find(function (item) {
    return index >= item.from && index <= item.to;
  });
  if (span) {
    ornamentEdit(span.from).slurTo = false;
    ornamentEdit(span.to).slurFrom = false;
    return;
  }
  let next = index + 1;
  while (next < state.notes.length && state.notes[next].rest) next += 1;
  if (next >= state.notes.length) return;
  ornamentEdit(index).slurTo = true;
  ornamentEdit(next).slurFrom = true;
}

function pitchForNeighbor(note, dir) {
  const midi = neighborMidi(note.midi, state.keyInfo, dir);
  const jp = jianpuOf(midi, state.keyInfo);
  return { midi: midi, num: jp.num, acc: jp.acc, oct: jp.oct };
}

function onOrnament(kind) {
  const index = noteMenuState ? noteMenuState.index : state.index;
  const note = state.notes[index];
  if (!note || note.rest || !state.keyInfo) return;
  pushOrnamentUndo();
  if (kind === "reset") {
    state.ornamentEdits = new Map();
  } else if (kind === "slur") {
    toggleSlurEdit(index);
  } else {
    const edit = ornamentEdit(index);
    edit.anchor = note.midi;
    edit.ornaments = toggleOrnament(note.ornaments, kind, function (dir) {
      return pitchForNeighbor(note, dir);
    });
  }
  refreshOrnamentNote();
}

function ornamentLegend() {
  const found = collectMarks(state.notes);
  const strings = t();
  const bits = [];
  if (found.tongue) bits.push(strings.ornLegTongue);
  if (found.upperCut) bits.push(strings.ornLegUpper);
  if (found.lowerCut) bits.push(strings.ornLegLower);
  if (found.tap) bits.push(strings.ornLegTap);
  if (found.longRoll) bits.push(strings.ornLegRoll);
  if (found.shortRoll) bits.push(strings.ornLegShort);
  if (found.slide) bits.push(strings.ornLegSlide);
  if (found.fall) bits.push(strings.ornLegFall);
  if (found.breath) bits.push(strings.ornLegBreath);
  if (found.crann) bits.push(strings.ornLegCrann);
  if (found.slur) bits.push(strings.ornLegSlur);
  return bits.length ? bits.join("; ") + "." : "";
}

function downloadAbc() {
  const item = tune();
  if (!item || !state.bars.length || !state.keyInfo) return;
  const text = editedScoreAbc(item);
  const blob = new Blob([text], { type: "text/vnd.abc" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = (item.id || "tune") + ".abc";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}

function renderTune() {
  if (tune() && !window.ABCJS && !abcjsFailed) {
    showTuneLoading();
    loadAbcjs()
      .then(function () {
        if (sheetOpen()) render();
      })
      .catch(function () {
        abcjsFailed = true;
        if (sheetOpen()) render();
      });
    return;
  }
  closeMenus();
  stop();
  const item = tune();
  const main = $("main");
  main.replaceChildren();
  if (!item) {
    document.title = t().brand;
    const missing = document.createElement("p");
    missing.className = "catalog-lead";
    missing.textContent = t().back;
    const link = document.createElement("a");
    link.href = homeHref;
    link.textContent = t().brand;
    main.appendChild(missing);
    main.appendChild(link);
    return;
  }
  const text = copyOf(item);
  const tuneKey = item.id || "draft";
  if (state.renderedTune !== tuneKey) {
    state.renderedTune = tuneKey;
    clearOrnamentSession();
    state.tuneBell = item.bell || 62;
    state.bell = state.tuneBell;
    $("bell").value = String(state.bell);
  }
  document.title =
    (lang() === "en" ? item.title : item.titleZh) + " · " + t().brand;

  const paper = document.createElement("article");
  paper.className = "paper";
  paper.id = "paper";

  const head = document.createElement("header");
  head.className = "piece";
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = t().brand;
  const h1 = document.createElement("h1");
  h1.textContent = item.title;
  const credit = document.createElement("p");
  credit.className = "credit";
  credit.textContent = text.credit;
  const facts = document.createElement("dl");
  facts.className = "facts";
  const why = document.createElement("p");
  why.className = "why";
  why.textContent = text.why;
  head.appendChild(eyebrow);
  head.appendChild(h1);
  if (lang() !== "en") {
    const zh = document.createElement("p");
    zh.className = "zh";
    zh.textContent = item.titleZh;
    head.appendChild(zh);
  }
  head.appendChild(credit);
  const masthead = document.createElement("p");
  masthead.className = "print-masthead";
  masthead.id = "print-masthead";
  head.appendChild(masthead);
  head.appendChild(facts);
  head.appendChild(why);
  paper.appendChild(head);
  if (item.draft) paper.appendChild(draftBar());
  if (item.draft && item.draft.review) paper.appendChild(reviewPanel(item));

  const warn = document.createElement("p");
  warn.id = "whistle-warn";
  warn.className = "warn";
  warn.textContent = text.warn || t().warn;
  paper.appendChild(warn);

  const staffView = document.createElement("section");
  staffView.id = "view-staff";
  staffView.className = "view";
  const staffRead = document.createElement("p");
  staffRead.className = "read";
  staffRead.textContent = t().readStaff;
  const staff = document.createElement("div");
  staff.id = "staff";
  staff.className = "staff";
  staffView.appendChild(staffRead);
  staffView.appendChild(staff);

  const jianpuView = document.createElement("section");
  jianpuView.id = "view-jianpu";
  jianpuView.className = "view";
  const jianpuRead = document.createElement("p");
  jianpuRead.className = "read";
  jianpuRead.textContent = t().readJianpu;
  const jianpuHost = document.createElement("div");
  jianpuHost.id = "jianpu";
  jianpuView.appendChild(jianpuRead);
  jianpuView.appendChild(jianpuHost);

  const holesView = document.createElement("section");
  holesView.id = "view-holes";
  holesView.className = "view";
  const holesRead = document.createElement("p");
  holesRead.className = "read";
  holesRead.textContent = t().readHoles;
  const holesHost = document.createElement("div");
  holesHost.id = "holes";
  const legend = document.createElement("div");
  legend.id = "legend";
  legend.className = "legend";
  holesView.appendChild(holesRead);
  holesView.appendChild(holesHost);
  holesView.appendChild(legend);

  paper.appendChild(staffView);
  paper.appendChild(jianpuView);
  paper.appendChild(holesView);

  const tip = document.createElement("p");
  tip.className = "tip";
  tip.textContent = text.tip;
  paper.appendChild(tip);

  const foot = document.createElement("p");
  foot.className = "footnote";
  foot.id = "sheet-footnote";
  paper.appendChild(foot);
  main.appendChild(paper);

  staffView.hidden = false;
  const visual = mountStaff(
    staff,
    fullAbc(item),
    item.degreeMode ? transposeOffset(item) : 0,
  );
  state.keyInfo = Whistle.keyInfoFrom(visual);
  state.beatLen = visual.getBeatLength();
  state.barLen = visual.getBarLength();
  if (state.metroTuneId !== item.id) {
    state.metroTuneId = item.id;
    state.meter = item.meter || "4/4";
    state.bpm = suggestedBpm(item);
    ensureMeterOption(state.meter);
    $("tempo").value = String(state.bpm);
  }

  const bars = Whistle.parseLine(visual, state.keyInfo);
  assignBars(bars);
  state.notes = [];
  let cursor = 0;
  bars.forEach(function (bar) {
    bar.notes.forEach(function (note) {
      note.i = cursor;
      note.bar = bar.number;
      note.el._i = cursor;
      state.notes.push(note);
      cursor += 1;
    });
  });
  if (
    item.draft &&
    item.draft.tokens &&
    item.draft.tokens.length === state.notes.length
  ) {
    state.notes.forEach(function (note, index) {
      note.t0 = item.draft.tokens[index].start;
      note.t1 = item.draft.tokens[index].end;
      note.src = item.draft.tokens[index].note;
      note.unsure = !!item.draft.tokens[index].unsure;
      note.suspect = !!item.draft.tokens[index].suspect;
    });
  }
  state.bars = bars;
  captureOrnamentBase();
  applyOrnamentEdits();
  if (state.ornamentEdits.size) mountStaff(staff, editedScoreAbc(item), 0);
  // Slice before bindSvg so note.svg points at the print-time clones.
  sliceStaffSystems(staff);
  bindSvg(staff, state.notes);
  hidePrivateAnnotations(staff);

  paintCustomViews(item);

  fillFacts(item, text);
  paintFootnote(item);
  paintUnsure();
  warn.hidden = item.degreeMode
    ? true
    : state.draft
      ? state.bell === state.draft.bell
      : state.bell === state.tuneBell;
  applyView();
  scheduleSlurs();
  paintLoop();
  updateTempo();
  showNow(null);
  placeNow();
}

function currentTonic(item) {
  if (item && item.degreeMode && state.keyInfo)
    return prettyKey(state.keyInfo.tonicLabel);
  return prettyKey(item.key);
}

function paintPrintMasthead(item) {
  const el = $("print-masthead");
  if (!el || !state.keyInfo || !item) return;
  el.textContent = fmt(t().printMasthead, {
    whistle: whistleName(state.bell),
    k: currentTonic(item),
    n: Whistle.degreeOf(state.bell, state.keyInfo),
  });
}

function paintFootnote(item) {
  const foot = $("sheet-footnote");
  if (!foot || !item) return;
  const legend = ornamentLegend();
  if (state.printing) {
    if (item.publicDomain === false) {
      foot.hidden = false;
      foot.textContent = t().footStudyPrint + (legend ? " " + legend : "");
    } else if (legend) {
      foot.hidden = false;
      foot.textContent = legend;
    } else {
      foot.hidden = true;
      foot.textContent = "";
    }
    return;
  }
  foot.hidden = false;
  if (item.publicDomain === false) foot.textContent = t().footStudy;
  else foot.textContent = (legend ? legend + " " : "") + t().footPublic;
}

function fillFacts(item, text) {
  const facts = document.querySelector(".facts");
  if (!facts) return;
  const strings = t();
  const degree = Whistle.degreeOf(state.bell, state.keyInfo);
  const tonic = currentTonic(item);
  const isDraft = !!item.draft;
  facts.replaceChildren();
  [
    [strings.meter, item.meterLabel, isDraft ? "draft-meter-fact" : ""],
    [strings.key, text.keyLabel, isDraft ? "draft-key-fact" : ""],
    ["1", tonic, "key-fact"],
    [strings.closedAs, degree, "closed-fact"],
    [strings.whistle, whistleName(state.bell), "whistle-fact"],
    [strings.speed, "", "tempo-fact"],
    [strings.level, text.level, ""],
  ].forEach(function (fact) {
    const wrap = document.createElement("div");
    const dt = document.createElement("dt");
    dt.textContent =
      fact[0] === "1" ? strings.jianpuLine.replace("1 = {k}", "1") : fact[0];
    if (fact[2] === "key-fact") dt.textContent = "1 =";
    const dd = document.createElement("dd");
    if (fact[2] === "draft-meter-fact")
      dd.appendChild(draftFactSelect("meter", strings));
    else if (fact[2] === "draft-key-fact")
      dd.appendChild(draftFactSelect("key", strings));
    else dd.textContent = fact[1];
    if (
      fact[2] &&
      fact[2] !== "draft-meter-fact" &&
      fact[2] !== "draft-key-fact"
    )
      dd.id = fact[2];
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    facts.appendChild(wrap);
  });
  paintPrintMasthead(item);
}

function refreshWhistle() {
  if (!state.keyInfo) return;
  const degree = Whistle.degreeOf(state.bell, state.keyInfo);
  const closed = $("closed-fact");
  if (closed) closed.textContent = degree;
  const whistle = $("whistle-fact");
  if (whistle) whistle.textContent = whistleName(state.bell);
  const holes = $("holes");
  if (holes) Whistle.paintTubes(holes, state.bell, state.keyInfo, lang());
  renderLegend();
  paintPrintMasthead(tune());
  const warn = $("whistle-warn");
  const currentTune = tune();
  if (warn)
    warn.hidden =
      currentTune && currentTune.degreeMode
        ? true
        : state.draft
          ? state.bell === state.draft.bell
          : state.bell === state.tuneBell;
  const current = document.querySelector(".is-on");
  if (current) {
    const i = current.dataset.i;
    if (i !== undefined) showNow(state.notes[Number(i)]);
  }
}

function tubeCard(info, label, tag) {
  const card = document.createElement("div");
  card.className = "legend-card";
  const num = document.createElement("div");
  num.className = "legend-num";
  num.textContent = label;
  card.appendChild(num);
  if (info.playable) card.appendChild(Whistle.tubeSvg(info.holes, false));
  const plus = document.createElement("div");
  plus.className = "hplus";
  plus.textContent = "·".repeat(info.octaves || 0);
  card.appendChild(plus);
  const name = document.createElement("div");
  name.className = "pname";
  name.textContent = info.noteName;
  card.appendChild(name);
  if (tag) {
    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = tag;
    card.appendChild(badge);
  }
  card.title = Whistle.holesLabel(info, lang());
  return card;
}

function renderLegend() {
  const host = $("legend");
  if (!host || !state.keyInfo) return;
  host.replaceChildren();
  const flats = Whistle.whistleUsesFlats(state.bell);
  const natural = [0, 2, 4, 5, 7, 9, 11, 12].map(function (interval) {
    const midi = state.bell + interval;
    const info = Whistle.fingeringFor(midi, state.bell, {
      flats: flats,
      sameHoles: true,
    });
    return { info: info, label: Whistle.degreeOf(midi, state.keyInfo) };
  });
  host.appendChild(
    legendBlock(t().scaleTitle, t().scaleText, natural, false, "legend-scale"),
  );

  const seen = new Map();
  state.notes.forEach(function (note) {
    if (note.rest || note.midi === null) return;
    const info = Whistle.fingeringFor(note.midi, state.bell, {
      flats: state.keyInfo.flats,
      sameHoles: true,
    });
    if (!info.playable || !(info.half || info.cross)) return;
    const key =
      info.holes.join(",") + "|" + info.noteName + "|" + (info.octaves || 0);
    if (!seen.has(key)) {
      seen.set(key, {
        info: info,
        label: Whistle.degreeOf(note.midi, state.keyInfo),
        tag: info.half ? t().half : t().cross,
      });
    }
  });
  const specials = Array.from(seen.values());
  host.appendChild(
    legendBlock(
      t().specialTitle,
      specials.length ? t().specialSome : t().specialEmpty,
      specials,
      true,
      "legend-special" + (specials.length ? "" : " is-empty"),
    ),
  );
}

function legendBlock(title, text, items, tagged, extraClass) {
  const section = document.createElement("section");
  section.className = "legend-block" + (extraClass ? " " + extraClass : "");
  const h = document.createElement("h3");
  h.textContent = title;
  const p = document.createElement("p");
  p.textContent = text;
  const row = document.createElement("div");
  row.className = "legend-row";
  items.forEach(function (item) {
    row.appendChild(tubeCard(item.info, item.label, tagged ? item.tag : ""));
  });
  section.appendChild(h);
  section.appendChild(p);
  if (items.length) section.appendChild(row);
  return section;
}

function placeNow() {
  const now = $("now");
  const paper = document.querySelector(".paper");
  if (!now || now.hidden || !sheetOpen()) return;
  if (!paper) {
    now.style.top = "7.25rem";
    now.style.right = "12px";
    now.style.left = "auto";
    return;
  }
  const pr = paper.getBoundingClientRect();
  const gutterLeft = pr.right;
  const gutterRight = window.innerWidth;
  const gutter = gutterRight - gutterLeft;
  const nowW = Math.max(now.offsetWidth || 220, 220);
  if (gutter < nowW + 16) {
    now.style.left = "auto";
    now.style.right = "12px";
  } else {
    const center = gutterLeft + gutter / 2;
    now.style.left = Math.round(center - nowW / 2) + "px";
    now.style.right = "auto";
  }
  now.style.top = Math.round(Math.max(12, pr.top)) + "px";
}

function showNow(note, countText) {
  const holes = $("now-holes");
  const kicker = $("now-kicker");
  const name = $("now-name");
  const sub = $("now-sub");
  if (!holes) return;
  holes.replaceChildren();
  if (countText) {
    kicker.textContent = t().countKicker;
    name.textContent = countText;
    sub.textContent = t().countHint;
    return;
  }
  if (!note) {
    kicker.textContent = t().now;
    name.textContent = t().nowEmpty;
    sub.textContent = t().nowHint;
    return;
  }
  kicker.textContent =
    note.bar === 0 ? t().pickup : fmt(t().bar, { n: note.bar });
  if (note.rest) {
    name.textContent = t().rest;
    sub.textContent = "0";
    return;
  }
  const info = Whistle.fingeringFor(note.midi, state.bell, {
    flats: state.keyInfo.flats,
    sameHoles: true,
  });
  if (info.playable) holes.appendChild(Whistle.tubeSvg(info.holes, true));
  const plus = document.createElement("div");
  plus.className = "now-plus";
  plus.textContent = "·".repeat(info.octaves || 0);
  holes.appendChild(plus);
  const oct = note.oct > 0 ? t().high : note.oct < 0 ? t().low : "";
  name.textContent = info.playable
    ? info.noteName
    : info.interval < 0
      ? t().tooLow
      : t().tooHigh;
  const bits = [(oct ? oct + " " : "") + (note.acc || "") + note.num];
  if (info.octaves >= 2) bits.push(t().upper2);
  else if (info.overblow) bits.push(t().upper);
  if (info.half) bits.push(t().half);
  if (info.cross) bits.push(t().cross);
  if (!info.playable) bits.push(info.interval < 0 ? t().outLow : t().outHigh);
  sub.textContent = bits.join(" · ");
  holes.title = Whistle.holesLabel(info, lang());
  placeNow();
}

function paintUnsure() {
  state.notes.forEach(function (note) {
    if (note.rest) return;
    const mark = note.suspect ? "is-suspect" : note.unsure ? "is-unsure" : "";
    if (!mark) return;
    document
      .querySelectorAll(
        '.cell[data-i="' +
          note.i +
          '"], .hcell[data-i="' +
          note.i +
          '"], .staff-num[data-i="' +
          note.i +
          '"]',
      )
      .forEach(function (el) {
        el.classList.add(mark);
      });
    if (note.svg) note.svg.classList.add(mark);
  });
}

function dropSuspects() {
  const status = $("draft-status");
  const notes = state.draft && state.draft.draft ? state.draft.draft.notes : [];
  if (
    !notes.some(function (note) {
      return note.suspect;
    })
  ) {
    if (status) status.textContent = t().draftNoiseNone;
    return;
  }
  forgetModelPlan();
  try {
    applyDraft(reviseDraft(state.draft, { dropSuspects: true }));
  } catch (error) {
    /* keep the current draft */
  }
}

function nextUnsure() {
  const marked = state.notes.filter(function (note) {
    return (note.unsure || note.suspect) && !note.rest;
  });
  const status = $("draft-status");
  if (!marked.length) {
    if (status) status.textContent = t().draftNone;
    return;
  }
  const upcoming = marked.find(function (note) {
    return state.index == null || note.i > state.index;
  });
  const note = upcoming || marked[0];
  onNote(note.i);
  const target =
    document.querySelector('.staff-num[data-i="' + note.i + '"]') || note.svg;
  if (target && target.scrollIntoView)
    target.scrollIntoView({ block: "nearest", inline: "nearest" });
}

function clearHighlight() {
  state.noteChosen = false;
  document.querySelectorAll(".is-on").forEach(function (el) {
    el.classList.remove("is-on");
  });
}

function markSelection() {
  if (!state.noteChosen) return;
  const note = state.notes[state.index];
  if (!note) return;
  document
    .querySelectorAll(
      '.cell[data-i="' +
        note.i +
        '"], .hcell[data-i="' +
        note.i +
        '"], .staff-num[data-i="' +
        note.i +
        '"]',
    )
    .forEach(function (el) {
      el.classList.add("is-on");
    });
  if (note.svg) note.svg.classList.add("is-on");
}

function highlight(note) {
  clearHighlight();
  if (!note) return;
  state.noteChosen = true;
  const cells = document.querySelectorAll(
    '.cell[data-i="' +
      note.i +
      '"], .hcell[data-i="' +
      note.i +
      '"], .staff-num[data-i="' +
      note.i +
      '"]',
  );
  cells.forEach(function (el) {
    el.classList.add("is-on");
  });
  if (note.svg) note.svg.classList.add("is-on");
  if (state.autoScroll) {
    const target =
      Array.prototype.find.call(cells, function (el) {
        return el.offsetParent !== null;
      }) || note.svg;
    if (target) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  showNow(note);
}

function paintLoop() {
  document.querySelectorAll(".bar, .hbar").forEach(function (bar) {
    const n = Number(bar.dataset.bar);
    const on = state.loop && n >= state.loop.start && n <= state.loop.end;
    bar.classList.toggle("in-loop", !!on);
  });
  const region = $("draft-region");
  if (region) {
    const ready = !!loopSpan();
    region.disabled = !ready;
    region.title = ready ? "" : t().draftRegionHint;
  }
  const label = $("loop-label");
  if (!label) return;
  if (!state.selecting && !state.loop) {
    label.textContent = t().noLoop;
    return;
  }
  if (state.selecting && state.anchor === null) {
    label.textContent = t().loopPick;
    return;
  }
  if (state.loop && state.anchor !== null) {
    label.textContent = fmt(t().loopAgain, { n: state.loop.start });
    return;
  }
  if (state.loop) {
    label.textContent =
      state.loop.start === state.loop.end
        ? fmt(t().loopOne, { n: state.loop.start })
        : fmt(t().loopRange, { a: state.loop.start, b: state.loop.end });
  }
}

function beatSeconds() {
  return 60 / Math.max(40, state.bpm);
}

function melodyOptions() {
  return {
    bpm: state.bpm,
    beatLen: metroInfo().beatLen,
    loop: state.loop,
  };
}

function halt() {
  state.token += 1;
  if (state.playTimer) {
    window.clearTimeout(state.playTimer);
    state.playTimer = 0;
  }
  WhistleAudio.stopVoices();
  if (!state.clicking) WhistleAudio.stopTicks();
}

function preview(note, index) {
  const pass = takePass(state.notes, index, {
    bpm: state.bpm,
    beatLen: metroInfo().beatLen,
    loop: null,
  });
  const ev = pass.events[0];
  if (!ev || !ev.sound) return;
  const seconds = Math.min(0.7, Math.max(0.05, ev.hold * 0.9));
  WhistleAudio.stopVoices();
  WhistleAudio.voice(
    perform(note, seconds, state.keyInfo),
    WhistleAudio.now() + 0.02,
  );
}

function finishMelody(token) {
  if (token !== state.token) return;
  state.playing = false;
  state.index = 0;
  clearHighlight();
  showNow(null);
  updatePlay();
}

function runMelody(index, token, origin) {
  const notes = state.notes;
  let cursor = index;
  let builtUntil = origin;
  let more = true;
  const queue = [];
  let shown = -1;

  function enqueue() {
    let guard = 0;
    while (more && builtUntil < WhistleAudio.now() + 0.35 && guard < 6) {
      guard += 1;
      const pass = takePass(notes, cursor, melodyOptions());
      if (!pass.events.length) {
        if (pass.next == null) {
          more = false;
          return;
        }
        cursor = pass.next;
        continue;
      }
      pass.events.forEach(function (ev) {
        queue.push({
          when: builtUntil + ev.at,
          index: ev.index,
          grid: ev.grid,
          sound: ev.sound,
          hold: ev.hold,
          sent: false,
        });
      });
      const last = pass.events[pass.events.length - 1];
      const endAt = builtUntil + last.at + last.grid;
      if (endAt <= builtUntil) {
        more = false;
        return;
      }
      builtUntil = endAt;
      if (pass.next == null) {
        more = false;
        cursor = notes.length;
      } else {
        cursor = pass.next;
      }
    }
  }

  function pump() {
    if (token !== state.token) return;
    const now = WhistleAudio.now();
    enqueue();
    const horizon = now + 0.3;
    queue.forEach(function (ev) {
      if (ev.sent || !ev.sound) return;
      if (ev.when > horizon) return;
      const note = notes[ev.index];
      if (!note) return;
      WhistleAudio.voice(
        perform(note, Math.max(0.05, ev.hold * 0.9), state.keyInfo),
        ev.when,
      );
      ev.sent = true;
    });
    let current = null;
    queue.forEach(function (ev) {
      if (ev.when <= now + 0.02) current = ev;
    });
    if (current && current.index !== shown) {
      shown = current.index;
      state.index = current.index;
      highlight(notes[current.index]);
    }
    while (queue.length && queue[0].when + queue[0].grid < now - 1)
      queue.shift();
    const ended =
      !more &&
      queue.every(function (ev) {
        return ev.when + ev.grid <= now + 0.03;
      });
    if (ended) {
      finishMelody(token);
      return;
    }
    state.playTimer = window.setTimeout(pump, 50);
  }

  if (notes[index]) {
    state.index = index;
    highlight(notes[index]);
  }
  pump();
}

function nextDownbeat(after) {
  if (!state.clicking) return after;
  const beatSec = beatSeconds();
  const barSec = beatSec * Math.max(1, metroInfo().beats);
  const elapsed = after - state.clickStart;
  if (elapsed <= 0.02) return Math.max(after, state.clickStart);
  return state.clickStart + Math.ceil((elapsed - 0.02) / barSec) * barSec;
}

function countIn(token, done) {
  const beats = Math.max(1, metroInfo().beats);
  const beatSec = beatSeconds();
  const start = WhistleAudio.now() + 0.05;
  for (let i = 0; i < beats; i++)
    WhistleAudio.tick(i === 0, start + i * beatSec);
  const when = start + beats * beatSec;
  let beat = 0;
  const show = function () {
    if (token !== state.token) return;
    if (beat >= beats) {
      done(when);
      return;
    }
    showNow(null, String(beat + 1));
    beat += 1;
    state.playTimer = window.setTimeout(show, beatSec * 1000);
  };
  show();
}

function playFrom(index, withCount) {
  halt();
  state.playing = true;
  state.index = index;
  updatePlay();
  const token = state.token;
  const begin = function (when) {
    if (token !== state.token) return;
    runMelody(index, token, Math.max(when, WhistleAudio.now() + 0.02));
  };
  if (state.clicking) begin(nextDownbeat(WhistleAudio.now() + 0.05));
  else if (withCount && state.countIn) countIn(token, begin);
  else begin(WhistleAudio.now() + 0.05);
}

function stopClick() {
  state.clickToken += 1;
  state.clicking = false;
  if (state.clickTimer) {
    window.clearTimeout(state.clickTimer);
    state.clickTimer = 0;
  }
  WhistleAudio.stopTicks();
  updateClick();
}

function startClick() {
  if (state.clickTimer) {
    window.clearTimeout(state.clickTimer);
    state.clickTimer = 0;
  }
  WhistleAudio.stopTicks();
  state.clicking = true;
  const token = ++state.clickToken;
  let next = WhistleAudio.now() + 0.05;
  state.clickStart = next;
  let beat = 0;
  const pump = function () {
    if (token !== state.clickToken) return;
    const info = metroInfo();
    const beatSec = beatSeconds();
    const horizon = WhistleAudio.now() + 0.28;
    while (next < horizon) {
      WhistleAudio.tick(beat % info.beats === 0, next);
      beat += 1;
      next += beatSec;
    }
    state.clickTimer = window.setTimeout(pump, 70);
  };
  pump();
  updateClick();
}

function retimedClick() {
  if (!state.clicking) return;
  stopClick();
  startClick();
}

function toggle() {
  if (!sheetOpen() || !tune()) return;
  if (state.playing) {
    halt();
    state.playing = false;
    state.index = 0;
    clearHighlight();
    showNow(null);
    updatePlay();
    return;
  }
  playFrom(0, true);
}

function stop() {
  halt();
  stopClick();
  stopDraftPlayback();
  state.playing = false;
  state.index = 0;
  clearHighlight();
  showNow(null);
  updatePlay();
}

function onNote(index) {
  const note = state.notes[index];
  if (!note) return;
  if (state.selecting) {
    chooseBar(note.bar);
    return;
  }
  if (state.playing) {
    playFrom(index, false);
    return;
  }
  state.index = index;
  highlight(note);
  if (!note.rest && note.midi !== null) preview(note, index);
}

function chooseBar(barNumber) {
  if (!barNumber) return;
  if (state.anchor === null) {
    state.anchor = barNumber;
    state.loop = { start: barNumber, end: barNumber };
  } else {
    state.loop = {
      start: Math.min(state.anchor, barNumber),
      end: Math.max(state.anchor, barNumber),
    };
    state.anchor = null;
    state.selecting = false;
    $("loop").setAttribute("aria-pressed", "false");
  }
  paintLoop();
}

function updatePlay() {
  const button = $("play");
  if (!button) return;
  button.textContent = state.playing ? t().stop : t().play;
  button.setAttribute("aria-pressed", state.playing ? "true" : "false");
}

function updateClick() {
  const button = $("click");
  if (!button) return;
  button.textContent = state.clicking ? t().clickStop : t().click;
  button.setAttribute("aria-pressed", state.clicking ? "true" : "false");
}

function updateTempo() {
  const item = tune();
  if (!item || !$("tempo-read")) return;
  const now = Math.round(feltBpm());
  const suggested = suggestedBpm(item);
  $("tempo-read").textContent = beatName() + " = " + now;
  if ($("tempo") && document.activeElement !== $("tempo")) {
    $("tempo").value = String(now);
  }
  if ($("metro-meter") && document.activeElement !== $("metro-meter")) {
    ensureMeterOption(state.meter);
  }
  const fact = $("tempo-fact");
  if (fact) fact.textContent = fmt(t().suggested, { n: suggested, m: now });
}

let captureJob = 0;
let captureStream = null;
let captureSource = null;
let captureNode = null;
let captureMute = null;
let captureCtx = null;
let captureChunks = [];
let captureStarted = 0;
let captureTimer = 0;
let captureRecording = false;
let recordingDir = null;

function isTranscribeOpen() {
  const dialog = $("transcribe-dialog");
  return !!dialog && !dialog.hidden;
}

function paintTranscribe() {
  const dialog = $("transcribe-dialog");
  if (!dialog) return;
  const strings = t();
  $("transcribe-title").textContent = strings.transcribeTitle;
  $("transcribe-lead").textContent = strings.transcribeLead;
  const keyName = $("transcribe-key-name");
  const meterName = $("transcribe-meter-name");
  if (keyName) keyName.textContent = strings.key;
  if (meterName) meterName.textContent = strings.meter;
  const keySelect = $("transcribe-key");
  if (keySelect && keySelect.options.length) {
    keySelect.options[0].textContent = strings.transcribeAuto;
    const keys = transcribeApi ? transcribeApi.TRANSCRIBE_KEYS : [];
    keys.forEach(function (key, index) {
      const opt = keySelect.options[index + 1];
      if (opt) opt.textContent = keyOptionLabel(key, strings);
    });
  }
  const meterSelect = $("transcribe-meter");
  if (meterSelect && meterSelect.options.length)
    meterSelect.options[0].textContent = strings.transcribeAuto;
  $("transcribe-upload").textContent = strings.transcribeUpload;
  $("transcribe-record").textContent = strings.transcribeRecord;
  $("transcribe-loopback").textContent = strings.transcribeLoopback;
  $("transcribe-loopback").title = strings.transcribeLoopbackHint;
  $("transcribe-stop").textContent = strings.transcribeStop;
  $("transcribe-cancel").textContent = strings.transcribeCancel;
  $("transcribe-recording").textContent = strings.transcribeRecording;
}

function transcribeStatus(text) {
  const status = $("transcribe-status");
  if (status) status.textContent = text || "";
}

function transcribeMessage(error) {
  const code = error && error.code;
  if (code === "short") return t().transcribeTooShort;
  if (code === "long") return t().transcribeTooLong;
  if (code === "silent") return t().transcribeSilent;
  if (code === "mic") return t().transcribeMic;
  return t().transcribeDecode;
}

function setTranscribeBusy(busy) {
  $("transcribe-upload").disabled = busy;
  $("transcribe-record").disabled = busy;
  if ($("transcribe-loopback")) $("transcribe-loopback").disabled = busy;
  $("transcribe-cancel").disabled = busy;
  if ($("transcribe-key")) $("transcribe-key").disabled = busy;
  if ($("transcribe-meter")) $("transcribe-meter").disabled = busy;
}

function showTranscribeChoices() {
  $("transcribe-choices").hidden = false;
  $("transcribe-live").hidden = true;
  $("transcribe-stop").disabled = true;
}

function formatClock(seconds) {
  const whole = Math.max(0, Math.min(180, Math.floor(seconds)));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return mins + ":" + (secs < 10 ? "0" : "") + secs;
}

function fillTranscribeKeys() {
  const keySelect = $("transcribe-key");
  if (!keySelect || !transcribeApi || keySelect.options.length > 1) return;
  transcribeApi.TRANSCRIBE_KEYS.forEach(function (key) {
    const opt = document.createElement("option");
    opt.value = key.id;
    opt.textContent = keyOptionLabel(key, t());
    keySelect.appendChild(opt);
  });
}

async function openTranscribe() {
  captureJob += 1;
  showTranscribeChoices();
  setTranscribeBusy(false);
  transcribeStatus("");
  $("transcribe-file").value = "";
  $("transcribe-dialog").hidden = false;
  $("transcribe-upload").focus();
  await loadTranscribe();
  fillTranscribeKeys();
  paintTranscribe();
}

function releaseCapture() {
  captureRecording = false;
  window.clearTimeout(captureTimer);
  if (captureNode) {
    captureNode.onaudioprocess = null;
    try {
      captureNode.disconnect();
    } catch (e) {
      /* already stopped */
    }
  }
  if (captureSource) {
    try {
      captureSource.disconnect();
    } catch (e) {
      /* already stopped */
    }
  }
  if (captureMute) {
    try {
      captureMute.disconnect();
    } catch (e) {
      /* already stopped */
    }
  }
  if (captureStream) {
    captureStream.getTracks().forEach(function (track) {
      track.stop();
    });
  }
  const ctx = captureCtx;
  captureNode = null;
  captureSource = null;
  captureMute = null;
  captureStream = null;
  captureCtx = null;
  captureChunks = [];
  if (ctx) ctx.close();
  return ctx;
}

function closeTranscribe(abort) {
  if (abort) captureJob += 1;
  if (captureRecording || captureCtx) releaseCapture();
  showTranscribeChoices();
  setTranscribeBusy(false);
  const dialog = $("transcribe-dialog");
  if (dialog) dialog.hidden = true;
  const button = $("hero-transcribe");
  if (button) button.focus();
}

function selectVariant(index) {
  if (!state.variants || !state.variants[index]) return;
  forgetModelPlan();
  if (state.variants[state.variantIndex])
    state.variants[state.variantIndex] = state.draft;
  state.variantIndex = index;
  applyDraft(state.variants[index]);
}

function acceptDraft(tune) {
  forgetModelPlan();
  const list = tune.draft && tune.draft.variants;
  if (list && list.length) {
    list.forEach(function (variant) {
      if (variant.draft) delete variant.draft.variants;
    });
    state.variants = list;
    state.variantIndex = 0;
    tune = list[0];
  } else {
    state.variants = [];
    state.variantIndex = 0;
  }
  state.draft = tune;
  state.metroTuneId = "";
  state.draftTempoScale = 1;
  if (tune.bell) {
    state.bell = tune.bell;
    if ($("bell")) $("bell").value = String(tune.bell);
  }
  state.libraryOpen = false;
  closeTranscribe(false);
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function applyDraft(tune) {
  clearOrnamentSession();
  state.draft = tune;
  state.meter = tune.meter || "4/4";
  state.bpm = tune.quarterBpm;
  state.metroTuneId = tune.id;
  ensureMeterOption(state.meter);
  if ($("metro-meter")) $("metro-meter").value = state.meter;
  if ($("tempo")) $("tempo").value = String(state.bpm);
  if (tune.bell && $("bell")) {
    state.bell = tune.bell;
    $("bell").value = String(tune.bell);
  }
  render();
}

function transcribeOptions(job) {
  const key = $("transcribe-key") ? $("transcribe-key").value : "";
  const meter = $("transcribe-meter") ? $("transcribe-meter").value : "";
  return {
    key: key || undefined,
    meter: meter || undefined,
    shouldAbort: function () {
      return job !== captureJob;
    },
    onProgress: function (ratio) {
      if (job !== captureJob) return;
      const pct = Math.max(1, Math.min(99, Math.round(ratio * 100)));
      transcribeStatus(fmt(t().transcribeProgress, { n: pct }));
    },
  };
}

function runTranscribeWorker(audio, options) {
  return new Promise(function (resolve, reject) {
    let worker;
    try {
      worker = new Worker(new URL("./analyze/worker.js", import.meta.url), {
        type: "module",
      });
    } catch (error) {
      reject(error);
      return;
    }
    const samples = monoFrom(audio);
    worker.onmessage = function (event) {
      const msg = event.data || {};
      if (msg.type === "progress" && options.onProgress)
        options.onProgress(msg.ratio);
      if (msg.type === "done") {
        worker.terminate();
        resolve(msg.tune);
      }
      if (msg.type === "error") {
        worker.terminate();
        const err = new Error(msg.message || msg.code || "decode");
        err.code = msg.code || "decode";
        reject(err);
      }
    };
    worker.onerror = function (event) {
      worker.terminate();
      reject(event.error || new Error("decode"));
    };
    worker.postMessage({
      type: "transcribe",
      samples: samples,
      sampleRate: audio.sampleRate,
      options: {
        meter: options.meter || null,
        key: options.key || null,
      },
    });
  });
}

async function writeBuffer(audio, job) {
  setTranscribeBusy(true);
  transcribeStatus(t().transcribeListening);
  try {
    const opts = transcribeOptions(job);
    const transcribe = await loadTranscribe();
    let tune;
    try {
      tune = await runTranscribeWorker(audio, opts);
    } catch (workerError) {
      tune = await transcribe.transcribeAudioBuffer(audio, opts);
    }
    if (job !== captureJob) return;
    acceptDraft(tune);
  } catch (error) {
    if (job !== captureJob || (error && error.code === "abort")) return;
    transcribeStatus(transcribeMessage(error));
    showTranscribeChoices();
    setTranscribeBusy(false);
  }
}

function monoFrom(buffer) {
  const length = buffer.length;
  const channels = buffer.numberOfChannels;
  const mono = new Float32Array(length);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
  }
  return mono;
}

function encodeWav(samples, sampleRate) {
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  function write(offset, text) {
    for (let i = 0; i < text.length; i++)
      view.setUint8(offset + i, text.charCodeAt(i));
  }
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVE");
  write(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[i] || 0));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }
  return new Blob([bytes], { type: "audio/wav" });
}

function wavName() {
  const now = new Date();
  function pad(value) {
    return String(value).padStart(2, "0");
  }
  return (
    "whistle-" +
    now.getFullYear() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    "-" +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds()) +
    ".wav"
  );
}

function openHandleDb() {
  return new Promise(function (resolve, reject) {
    const request = indexedDB.open("whistle-recordings", 1);
    request.onupgradeneeded = function () {
      request.result.createObjectStore("handles");
    };
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error);
    };
  });
}

async function rememberDir(handle) {
  recordingDir = handle;
  try {
    const db = await openHandleDb();
    await new Promise(function (resolve, reject) {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(handle, "dir");
      tx.oncomplete = function () {
        resolve();
      };
      tx.onerror = function () {
        reject(tx.error);
      };
    });
    db.close();
  } catch (error) {
    /* the handle still works for this page */
  }
}

async function restoreDir() {
  try {
    const db = await openHandleDb();
    const handle = await new Promise(function (resolve, reject) {
      const request = db
        .transaction("handles", "readonly")
        .objectStore("handles")
        .get("dir");
      request.onsuccess = function () {
        resolve(request.result || null);
      };
      request.onerror = function () {
        reject(request.error);
      };
    });
    db.close();
    if (handle) recordingDir = handle;
  } catch (error) {
    /* the next recording can ask again */
  }
}

function pickRecordingDir() {
  if (!window.showDirectoryPicker) return Promise.resolve(null);
  return window
    .showDirectoryPicker({
      id: "whistle-recordings",
      startIn: "desktop",
      mode: "readwrite",
    })
    .then(
      function (handle) {
        rememberDir(handle);
        return handle;
      },
      function () {
        return null;
      },
    );
}

function noteFolder(text) {
  state.folderNote = text || "";
  const status = $("draft-status");
  if (status && !status.textContent) status.textContent = state.folderNote;
  if (status && text) status.textContent = text;
}

async function persistRecording(picking, samples, rate) {
  try {
    const handle = picking ? await picking : recordingDir;
    if (!handle) {
      noteFolder(t().transcribeNoFolder);
      return;
    }
    let perm = "prompt";
    if (handle.queryPermission)
      perm = await handle.queryPermission({ mode: "readwrite" });
    if (perm !== "granted" && handle.requestPermission) {
      perm = await handle.requestPermission({ mode: "readwrite" });
    }
    if (perm !== "granted") {
      noteFolder(t().transcribeNoFolder);
      return;
    }
    const file = await handle.getFileHandle(wavName(), { create: true });
    const writable = await file.createWritable();
    await writable.write(encodeWav(samples, rate));
    await writable.close();
    noteFolder("");
  } catch (error) {
    noteFolder(t().transcribeNoFolder);
  }
}

function editSelected(op, dir, index) {
  const note = state.notes[index == null ? state.index : index];
  if (!state.draft || !state.draft.draft || !note || !(note.src >= 0)) return;
  closeNoteMenu();
  try {
    forgetModelPlan();
    applyDraft(
      reviseDraft(state.draft, { note: { index: note.src, op: op, dir: dir } }),
    );
  } catch (error) {
    if (error && error.code === "silent") return;
  }
}

function stopDraftPlayback() {
  if (!draftPlay) return;
  try {
    draftPlay.src.onended = null;
    draftPlay.src.stop();
  } catch (error) {
    /* already stopped */
  }
  try {
    draftPlay.ctx.close();
  } catch (error) {
    /* already closed */
  }
  draftPlay = null;
  paintDraftPlay();
}

function followRecording() {
  if (!draftPlay) return;
  const time = draftPlay.ctx.currentTime - draftPlay.started;
  let found = null;
  state.notes.forEach(function (note) {
    if (note.t0 == null) return;
    if (time >= note.t0 && time < note.t1) found = note;
  });
  if (found) highlight(found);
  window.requestAnimationFrame(followRecording);
}

function paintDraftPlay() {
  const button = $("draft-play");
  if (!button) return;
  button.setAttribute("aria-pressed", draftPlay ? "true" : "false");
}

async function playRecording() {
  if (!state.draftAudio) return;
  if (draftPlay) {
    stopDraftPlayback();
    clearHighlight();
    return;
  }
  halt();
  state.playing = false;
  updatePlay();
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  if (ctx.state === "suspended") await ctx.resume();
  const src = ctx.createBufferSource();
  src.buffer = state.draftAudio;
  src.connect(ctx.destination);
  draftPlay = { ctx: ctx, src: src, started: ctx.currentTime };
  paintDraftPlay();
  src.onended = function () {
    if (!draftPlay || draftPlay.src !== src) return;
    draftPlay = null;
    clearHighlight();
    paintDraftPlay();
  };
  src.start();
  followRecording();
}

function loopSpan() {
  if (!state.loop) return null;
  let start = Infinity;
  let end = 0;
  state.notes.forEach(function (note) {
    if (
      note.bar < state.loop.start ||
      note.bar > state.loop.end ||
      note.t0 == null
    )
      return;
    if (note.t0 < start) start = note.t0;
    if (note.t1 > end) end = note.t1;
  });
  if (!isFinite(start) || end <= start) return null;
  return { start: start, end: end };
}

async function retranscribeLoop() {
  const status = $("draft-status");
  const span = loopSpan();
  if (!span || !state.draftSamples) {
    if (status) status.textContent = t().draftRegionHint;
    return;
  }
  const job = ++captureJob;
  if (status) status.textContent = t().transcribeListening;
  try {
    const transcribe = await loadTranscribe();
    const tune = await transcribe.retranscribeSpan(
      state.draftSamples,
      state.draftRate,
      state.draft,
      span.start,
      span.end,
      {
        shouldAbort: function () {
          return job !== captureJob;
        },
        onProgress: function (ratio) {
          if (!status || job !== captureJob) return;
          status.textContent = fmt(t().transcribeProgress, {
            n: Math.round(ratio * 100),
          });
        },
      },
    );
    if (job !== captureJob) return;
    forgetModelPlan();
    applyDraft(tune);
  } catch (error) {
    if (status)
      status.textContent =
        error && error.code === "silent"
          ? t().draftRegionEmpty
          : t().draftRegionHint;
  }
}

function stopRecording(commit, picking) {
  if (!captureCtx && !captureRecording) return;
  window.clearTimeout(captureTimer);
  const chunks = captureChunks.slice();
  const rate = captureCtx ? captureCtx.sampleRate : 48000;
  const elapsed = (performance.now() - captureStarted) / 1000;
  releaseCapture();
  showTranscribeChoices();
  if (!commit) {
    setTranscribeBusy(false);
    return;
  }
  const length = chunks.reduce(function (sum, chunk) {
    return sum + chunk.length;
  }, 0);
  const duration = length / rate;
  if (elapsed < 10 || duration < 8) {
    transcribeStatus(t().transcribeTooShort);
    setTranscribeBusy(false);
    return;
  }
  if (duration > 180.5) {
    transcribeStatus(t().transcribeTooLong);
    setTranscribeBusy(false);
    return;
  }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const buffer = ctx.createBuffer(1, Math.max(1, length), rate);
  const data = buffer.getChannelData(0);
  let offset = 0;
  chunks.forEach(function (chunk) {
    data.set(chunk, offset);
    offset += chunk.length;
  });
  ctx.close();
  state.draftAudio = buffer;
  state.draftSamples = data;
  state.draftRate = rate;
  persistRecording(picking || null, data, rate);
  writeBuffer(buffer, captureJob);
}

function tickCapture() {
  if (!captureRecording) return;
  const elapsed = (performance.now() - captureStarted) / 1000;
  $("transcribe-time").textContent = formatClock(elapsed);
  $("transcribe-stop").disabled = elapsed < 10;
  if (elapsed >= 180) {
    stopRecording(true);
    return;
  }
  captureTimer = window.setTimeout(tickCapture, 200);
}

async function startRecording(perm) {
  if (perm) {
    try {
      await perm;
    } catch (error) {
      /* record even if the folder permission was skipped */
    }
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    transcribeStatus(t().transcribeMic);
    return;
  }
  setTranscribeBusy(true);
  transcribeStatus("");
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (error) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      setTranscribeBusy(false);
      transcribeStatus(t().transcribeMic);
      return;
    }
  }
  if (!isTranscribeOpen()) {
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    return;
  }
  listenToStream(stream);
}

async function startLoopback(perm) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    transcribeStatus(t().transcribeLoopbackNone);
    return;
  }
  let display = null;
  try {
    display = navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: {
        suppressLocalAudioPlayback: true,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
      systemAudio: "include",
      selfBrowserSurface: "exclude",
    });
  } catch (error) {
    try {
      display = navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
    } catch (err) {
      transcribeStatus(t().transcribeLoopbackNone);
      return;
    }
  }
  setTranscribeBusy(true);
  transcribeStatus(t().transcribeLoopbackHint);
  if (perm) {
    try {
      await perm;
    } catch (error) {
      /* record even if the folder permission was skipped */
    }
  }
  let stream = null;
  try {
    stream = await display;
  } catch (error) {
    setTranscribeBusy(false);
    transcribeStatus("");
    return;
  }
  if (!isTranscribeOpen()) {
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    setTranscribeBusy(false);
    return;
  }
  if (!stream.getAudioTracks().length) {
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    setTranscribeBusy(false);
    transcribeStatus(t().transcribeLoopbackNone);
    return;
  }
  stream.getVideoTracks().forEach(function (track) {
    track.enabled = false;
  });
  listenToStream(stream);
}

async function listenToStream(stream) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  captureCtx = ctx;
  if (ctx.state === "suspended") await ctx.resume();
  if (!isTranscribeOpen() || captureCtx !== ctx) {
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    try {
      ctx.close();
    } catch (e) {
      /* already closed */
    }
    if (captureCtx === ctx) captureCtx = null;
    return;
  }
  if (typeof ctx.createScriptProcessor !== "function") {
    stream.getTracks().forEach(function (track) {
      track.stop();
    });
    ctx.close();
    captureCtx = null;
    setTranscribeBusy(false);
    transcribeStatus(t().transcribeMic);
    return;
  }
  captureStream = stream;
  stream.getTracks().forEach(function (track) {
    track.addEventListener("ended", function () {
      if (captureRecording && captureStream === stream) stopRecording(true);
    });
  });
  captureChunks = [];
  captureSource = captureCtx.createMediaStreamSource(stream);
  captureNode = captureCtx.createScriptProcessor(4096, 1, 1);
  captureMute = captureCtx.createGain();
  captureMute.gain.value = 0;
  captureRecording = true;
  captureStarted = performance.now();
  captureNode.onaudioprocess = function (event) {
    if (!captureRecording) return;
    const elapsed = (performance.now() - captureStarted) / 1000;
    if (elapsed >= 180) {
      stopRecording(true);
      return;
    }
    captureChunks.push(new Float32Array(event.inputBuffer.getChannelData(0)));
  };
  captureSource.connect(captureNode);
  captureNode.connect(captureMute);
  captureMute.connect(captureCtx.destination);
  $("transcribe-choices").hidden = true;
  $("transcribe-live").hidden = false;
  transcribeStatus("");
  $("transcribe-time").textContent = "0:00";
  $("transcribe-stop").disabled = true;
  $("transcribe-cancel").disabled = false;
  tickCapture();
}

async function onTranscribeFile(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  const job = ++captureJob;
  setTranscribeBusy(true);
  transcribeStatus(t().transcribeListening);
  try {
    const bytes = await file.arrayBuffer();
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    let audio = null;
    try {
      audio = await ctx.decodeAudioData(bytes.slice(0));
    } finally {
      ctx.close();
    }
    if (job !== captureJob) return;
    if (audio.duration < 10) {
      transcribeStatus(t().transcribeTooShort);
      setTranscribeBusy(false);
      return;
    }
    if (audio.duration > 180) {
      transcribeStatus(t().transcribeTooLong);
      setTranscribeBusy(false);
      return;
    }
    state.draftAudio = audio;
    state.draftSamples = monoFrom(audio);
    state.draftRate = audio.sampleRate;
    await writeBuffer(audio, job);
  } catch (error) {
    if (job !== captureJob) return;
    transcribeStatus(transcribeMessage(error));
    setTranscribeBusy(false);
  }
}

function bind() {
  $("transcribe-upload").addEventListener("click", function () {
    $("transcribe-file").click();
  });
  $("transcribe-file").addEventListener("change", onTranscribeFile);
  $("transcribe-record").addEventListener("click", function () {
    const perm =
      recordingDir && recordingDir.requestPermission
        ? recordingDir.requestPermission({ mode: "readwrite" })
        : null;
    startRecording(perm);
  });
  $("transcribe-loopback").addEventListener("click", function () {
    const perm =
      recordingDir && recordingDir.requestPermission
        ? recordingDir.requestPermission({ mode: "readwrite" })
        : null;
    startLoopback(perm);
  });
  $("transcribe-stop").addEventListener("click", function () {
    const picking = recordingDir ? null : pickRecordingDir();
    stopRecording(true, picking);
  });
  $("transcribe-cancel").addEventListener("click", function () {
    closeTranscribe(true);
  });
  $("transcribe-dialog").addEventListener("click", function (event) {
    if (event.target === $("transcribe-dialog")) closeTranscribe(true);
  });
  $("tabs").addEventListener("click", function (event) {
    const button = event.target.closest("button[data-view]");
    if (!button) return;
    toggleView(button.dataset.view);
  });
  $("metro-toggle").addEventListener("click", function () {
    state.metroOpen = !state.metroOpen;
    $("metro-panel").hidden = !state.metroOpen;
    $("metro-toggle").setAttribute(
      "aria-expanded",
      state.metroOpen ? "true" : "false",
    );
    $("metro-toggle").setAttribute(
      "aria-pressed",
      state.metroOpen ? "true" : "false",
    );
    placeNow();
  });
  $("bell").addEventListener("change", function (event) {
    state.bell = Number(event.target.value);
    const current = tune();
    if (current && current.degreeMode) renderTune();
    else refreshWhistle();
  });
  $("metro-meter").addEventListener("change", function (event) {
    state.meter = event.target.value;
    updateTempo();
    retimedClick();
  });
  $("tempo").addEventListener("change", function (event) {
    const value = Number(event.target.value);
    if (!Number.isFinite(value)) return;
    state.bpm = Math.max(40, Math.min(220, Math.round(value)));
    event.target.value = String(state.bpm);
    updateTempo();
    retimedClick();
  });
  $("click").addEventListener("click", function () {
    if (state.clicking) stopClick();
    else startClick();
  });
  $("count-in").addEventListener("click", function () {
    state.countIn = !state.countIn;
    $("count-in").setAttribute(
      "aria-checked",
      state.countIn ? "true" : "false",
    );
  });
  $("auto-scroll").addEventListener("click", function () {
    state.autoScroll = !state.autoScroll;
    $("auto-scroll").setAttribute(
      "aria-checked",
      state.autoScroll ? "true" : "false",
    );
  });
  $("play").addEventListener("click", toggle);
  $("draft-play").addEventListener("click", playRecording);
  $("file-menu").addEventListener("click", function () {
    togglePop("file-menu", "file-menu-list");
  });
  $("play-options").addEventListener("click", function () {
    togglePop("play-options", "play-options-list");
  });
  document.addEventListener("click", function (event) {
    const target =
      event.target && event.target.nodeType === 1
        ? event.target
        : event.target && event.target.parentElement;
    if (target && target.closest(".menu-list, .menu-pop")) return;
    closeMenus();
  });
  document.addEventListener("contextmenu", onContextMenu);
  $("loop").addEventListener("click", function () {
    state.selecting = !state.selecting;
    state.anchor = null;
    if (!state.selecting) state.loop = null;
    $("loop").setAttribute("aria-pressed", state.selecting ? "true" : "false");
    paintLoop();
  });
  $("pdf").addEventListener("click", function () {
    closeMenus();
    window.print();
  });
  $("abc").addEventListener("click", function () {
    closeMenus();
    downloadAbc();
  });
  $("llm-settings").addEventListener("click", function () {
    closeMenus();
    openLlmSettings();
  });
  $("llm-close").addEventListener("click", closeLlmSettings);
  $("llm-dialog").addEventListener("click", function (event) {
    if (event.target === $("llm-dialog")) closeLlmSettings();
  });
  $("llm-save").addEventListener("click", async function () {
    const llm = await loadLlm();
    llm.writeLlmSettings(settingsFromForm());
    $("llm-status").textContent = t().llmSaved;
  });
  $("llm-clear").addEventListener("click", async function () {
    const llm = await loadLlm();
    $("llm-key").value = "";
    llm.clearLlmApiKey();
    $("llm-status").textContent = t().llmMissing;
  });
  $("llm-test").addEventListener("click", async function () {
    const llm = await loadLlm();
    const next = settingsFromForm();
    llm.writeLlmSettings(next);
    $("llm-status").textContent = t().llmTesting;
    $("llm-test").disabled = true;
    try {
      await llm.testLlmConnection(next);
      llm.writeLlmSettings(Object.assign({}, next, { connectionOk: true }));
      $("llm-status").textContent = t().llmOk;
    } catch (error) {
      llm.writeLlmSettings(Object.assign({}, next, { connectionOk: false }));
      $("llm-status").textContent = llmMessage(error);
    }
    $("llm-test").disabled = false;
  });
  window.addEventListener("beforeprint", function () {
    closeMenus();
    if (!sheetOpen() || state.printing) return;
    state.printing = true;
    render();
  });
  window.addEventListener("afterprint", function () {
    if (!state.printing) return;
    state.printing = false;
    if (sheetOpen()) render();
  });
  // Language toggle kept in the DOM but hidden; English only for now.
  $("home").addEventListener("click", function (event) {
    if (pageKind !== "index") return;
    event.preventDefault();
    if (state.draft) {
      stop();
      forgetModelPlan();
      state.draft = null;
      state.variants = [];
      state.variantIndex = 0;
      state.draftAudio = null;
      state.draftSamples = null;
      state.folderNote = "";
      state.metroTuneId = "";
      state.metroOpen = false;
      state.draftTempoScale = 1;
      render();
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    if (state.libraryOpen) setLibraryOpen(false);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("app").addEventListener("click", function (event) {
    const cell = event.target.closest(
      ".cell[data-i], .hcell[data-i], .staff-num[data-i]",
    );
    if (cell) {
      onNote(Number(cell.dataset.i));
      return;
    }
    const bar = event.target.closest(".bar, .hbar");
    if (bar && state.selecting) chooseBar(Number(bar.dataset.bar));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && isTranscribeOpen()) {
      event.preventDefault();
      closeTranscribe(true);
      return;
    }
    if (event.key === "Escape" && $("llm-dialog") && !$("llm-dialog").hidden) {
      event.preventDefault();
      closeLlmSettings();
      return;
    }
    if (
      event.key === "Escape" &&
      (noteMenuState ||
        document.querySelector(".menu-pop .menu-list:not([hidden])"))
    ) {
      event.preventDefault();
      closeMenus();
      return;
    }
    if (
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      (event.key === "z" ||
        event.key === "Z" ||
        event.key === "y" ||
        event.key === "Y")
    ) {
      if (event.target.closest("input, textarea, select")) return;
      if (!sheetOpen()) return;
      event.preventDefault();
      const redo =
        event.key === "y" ||
        event.key === "Y" ||
        (event.shiftKey && (event.key === "z" || event.key === "Z"));
      if (redo) redoOrnament();
      else undoOrnament();
      return;
    }
    if (event.code !== "Space") return;
    if (isTranscribeOpen()) return;
    if ($("llm-dialog") && !$("llm-dialog").hidden) return;
    if (event.target.closest("button, select, input, a")) return;
    event.preventDefault();
    toggle();
  });
  let resizeTimer = 0;
  window.addEventListener("resize", function () {
    closeMenus();
    if (!sheetOpen()) return;
    placeNow();
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(render, 180);
  });
  window.addEventListener(
    "scroll",
    function () {
      closeMenus();
      if (sheetOpen()) placeNow();
      else if (
        pageKind === "index" &&
        state.libraryOpen &&
        catalogView.rendered < catalogView.total &&
        window.innerHeight + window.scrollY >= document.body.offsetHeight - 900
      ) {
        ensureCatalogRendered(catalogView.rendered + CATALOG_BATCH);
      }
    },
    { passive: true },
  );

  // Hidden scrollbar: drag the side gutters to scroll the page.
  let edgeDrag = null;
  function inSideGutter(clientX) {
    const block = document.querySelector(".paper, .catalog, .hero");
    if (!block) return clientX < 28 || clientX > window.innerWidth - 28;
    const r = block.getBoundingClientRect();
    return clientX >= r.right - 2 || clientX <= r.left + 2;
  }
  window.addEventListener("pointerdown", function (event) {
    if (event.button !== 0) return;
    if (
      event.target.closest(
        "button, a, input, select, label, textarea, .now, .metro, .tabs, .catalog-index, .catalog-filter, .catalog-filters",
      )
    )
      return;
    if (!inSideGutter(event.clientX)) return;
    edgeDrag = {
      y: event.clientY,
      scroll: window.scrollY,
      id: event.pointerId,
    };
    try {
      event.target.setPointerCapture(event.pointerId);
    } catch (e) {
      /* ignore */
    }
    event.preventDefault();
  });
  window.addEventListener("pointermove", function (event) {
    if (!edgeDrag || event.pointerId !== edgeDrag.id) return;
    window.scrollTo(0, edgeDrag.scroll + (edgeDrag.y - event.clientY));
  });
  function endEdgeDrag(event) {
    if (!edgeDrag || event.pointerId !== edgeDrag.id) return;
    edgeDrag = null;
  }
  window.addEventListener("pointerup", endEdgeDrag);
  window.addEventListener("pointercancel", endEdgeDrag);
}

function render() {
  closeMenus();
  paintChrome();
  syncTuneChrome();
  if (sheetOpen()) renderTune();
  else renderIndex();
}

function showTuneLoading() {
  const main = $("main");
  if (!main) return;
  const paper = document.createElement("article");
  paper.className = "paper";
  paper.id = "paper";
  const head = document.createElement("header");
  head.className = "piece";
  const h1 = document.createElement("h1");
  h1.textContent = document.title || t().brand;
  const lead = document.createElement("p");
  lead.className = "why";
  lead.textContent = t().loadingTune;
  head.appendChild(h1);
  head.appendChild(lead);
  paper.appendChild(head);
  main.replaceChildren(paper);
}

function recoverIndexPath() {
  if (pageKind !== "index") return false;
  const root = siteRoot();
  const path = window.location.pathname;
  if (path === root || path === root + "index.html") return false;
  if (root !== "/" && path === root.slice(0, -1)) return false;
  window.location.replace(root + window.location.search + window.location.hash);
  return true;
}

export async function boot() {
  if (recoverIndexPath()) return;
  WhistleI18n.set("en");
  buildShell();
  bind();
  restoreDir();
  paintChrome();
  syncTuneChrome();
  if (pageKind === "tune") {
    showTuneLoading();
    try {
      await loadAbcjs();
    } catch (error) {
      /* staff view stays empty if the renderer fails to load */
    }
    try {
      state.loadedTune = state.tuneId ? await loadTuneById(state.tuneId) : null;
    } catch (error) {
      state.loadedTune = null;
    }
  } else if (state.libraryOpen) {
    try {
      await loadCatalog();
    } catch (error) {
      catalogTunes = [];
    }
  }
  render();
  if (pageKind === "index" && state.libraryOpen) {
    window.requestAnimationFrame(scrollToLibraryTarget);
  }
}
