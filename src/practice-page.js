import { WhistleI18n } from "./i18n.js";
import { dailySession, specialtyList, specialtySession } from "./practice/curriculum.js";
import { createProgress } from "./practice/progress.js";
import { dayStamp } from "./practice/pitch.js";
import { createPlayer } from "./practice/player.js";
import { tubeSvg, fingeringFor, holesLabel } from "./fingering.js";

const progress = createProgress();
const hosts = {
  staff: null,
  jianpu: null,
  holes: null,
  onNow: showNow,
  onEnd: onDrillEnd,
  onCount: function () {}
};
const player = createPlayer(hosts);

const ui = {
  mode: "home",
  session: null,
  index: 0,
  views: { staff: true, jianpu: true, holes: true },
  demo: true,
  remain: 0,
  clock: 0
};

function siteUrl(path) {
  return (import.meta.env.BASE_URL || "/") + path;
}

function lang() {
  return WhistleI18n.get();
}

function t() {
  return WhistleI18n.str(lang());
}

function copy(drill, flute) {
  if (flute) return lang() === "en" ? drill.fluteEn : drill.fluteZh;
  return lang() === "en" ? drill.titleEn : drill.titleZh;
}

function hintOf(drill, flute) {
  if (flute) return lang() === "en" ? drill.fluteEn : drill.fluteZh;
  return lang() === "en" ? drill.hintEn : drill.hintZh;
}

function settings() {
  return progress.settings();
}

function whistleLabel(bell, strings) {
  if (bell === 69) return strings.whistleA;
  if (bell === 67) return strings.whistleG;
  if (bell === 65) return strings.whistleF;
  if (bell === 60) return strings.whistleC;
  if (bell === 58) return strings.whistleBb;
  return strings.whistleD;
}

function render() {
  const strings = t();
  const saved = settings();
  document.documentElement.lang = lang() === "en" ? "en" : "zh-CN";
  document.title = strings.practiceTitle + " · " + strings.brand;
  document.body.classList.add("is-practice");

  const root = document.getElementById("app");
  root.replaceChildren();

  const header = document.createElement("header");
  header.className = "toolbar toolbar-practice";
  header.innerHTML =
    '<div class="toolbar-top">' +
      '<div class="brand">' +
        '<a class="wordmark" id="practice-home" href="' + siteUrl("index.html") + '"></a>' +
        '<p class="brand-sub" id="practice-brand-sub"></p>' +
      "</div>" +
      '<div class="end-actions">' +
        '<a class="ghost" id="practice-tunes" href="' + siteUrl("index.html") + '#library"></a>' +
      "</div>" +
    "</div>";
  root.appendChild(header);
  document.getElementById("practice-home").textContent = strings.brand;
  document.getElementById("practice-brand-sub").textContent = strings.practiceBrandSub;
  document.getElementById("practice-tunes").textContent = strings.heroCta;

  const main = document.createElement("main");
  main.className = "practice";
  main.id = "main";
  root.appendChild(main);

  if (ui.mode === "session") renderSession(main, strings, saved);
  else if (ui.mode === "done") renderDone(main, strings);
  else renderHome(main, strings, saved);
}

function renderHome(main, strings, saved) {
  const today = dayStamp();
  const daily = progress.dailyFor(today);
  const intro = document.createElement("header");
  intro.className = "practice-intro";
  intro.innerHTML =
    '<p class="hero-kicker"></p>' +
    "<h1></h1>" +
    '<p class="practice-lead"></p>';
  intro.querySelector(".hero-kicker").textContent = strings.practiceKicker;
  intro.querySelector("h1").textContent = strings.practiceTitle;
  intro.querySelector(".practice-lead").textContent = strings.practiceLead;
  main.appendChild(intro);

  const setup = document.createElement("section");
  setup.className = "practice-setup paper";
  setup.innerHTML =
    '<label class="field"><span id="practice-whistle-label"></span><select id="practice-bell"></select></label>' +
    '<label class="field"><span id="practice-inst-label"></span><select id="practice-inst"></select></label>' +
    '<label class="field"><span id="practice-mode-label"></span><select id="practice-mode"></select></label>';
  main.appendChild(setup);

  const bell = setup.querySelector("#practice-bell");
  [62, 60, 58, 67, 65, 69].forEach(function (value) {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = whistleLabel(value, strings);
    bell.appendChild(option);
  });
  bell.value = String(saved.bell);
  setup.querySelector("#practice-whistle-label").textContent = strings.whistle;

  const inst = setup.querySelector("#practice-inst");
  inst.innerHTML = '<option value="whistle"></option><option value="flute"></option>';
  inst.options[0].textContent = strings.practiceWhistle;
  inst.options[1].textContent = strings.practiceFlute;
  inst.value = saved.instrument;
  setup.querySelector("#practice-inst-label").textContent = strings.practiceInstrument;

  const mode = setup.querySelector("#practice-mode");
  mode.innerHTML = '<option value="1"></option><option value="5"></option><option value="2"></option>';
  mode.options[0].textContent = strings.practiceMode1;
  mode.options[1].textContent = strings.practiceMode5;
  mode.options[2].textContent = strings.practiceMode2;
  mode.value = String(saved.degreeMode);
  setup.querySelector("#practice-mode-label").textContent = strings.practiceMode;

  function persist() {
    progress.saveSettings({
      bell: Number(bell.value),
      instrument: inst.value,
      degreeMode: Number(mode.value)
    });
  }
  bell.addEventListener("change", function () { persist(); render(); });
  inst.addEventListener("change", function () { persist(); render(); });
  mode.addEventListener("change", function () { persist(); render(); });

  const start = document.createElement("button");
  start.type = "button";
  start.className = "hero-cta practice-start";
  start.id = "practice-start";
  start.textContent = daily.done
    ? strings.practiceAgain
    : progress.load().daily.date === today && !daily.done
      ? strings.practiceContinue
      : strings.practiceStart;
  start.addEventListener("click", function () {
    persist();
    startDaily();
  });
  main.appendChild(start);

  const streak = document.createElement("p");
  streak.className = "practice-streak";
  const count = progress.load().streak.count;
  streak.textContent = count ? strings.practiceStreak.replace("{n}", String(count)) : strings.practiceStreakNone;
  main.appendChild(streak);

  const specHead = document.createElement("h2");
  specHead.className = "practice-spec-title";
  specHead.textContent = strings.practiceSpecialty;
  main.appendChild(specHead);
  const specLead = document.createElement("p");
  specLead.className = "practice-lead";
  specLead.textContent = strings.practiceSpecialtyLead;
  main.appendChild(specLead);

  const grid = document.createElement("div");
  grid.className = "practice-grid";
  specialtyList().forEach(function (item) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "practice-card";
    card.dataset.specialty = item.id;
    const title = document.createElement("strong");
    title.textContent = lang() === "en" ? item.en : item.zh;
    const meta = document.createElement("span");
    const done = progress.load().specialty[item.id];
    meta.textContent = (lang() === "en" ? item.minutes + " min" : item.minutes + " 分钟") +
      (done && done.date === today ? " · " + strings.practiceDoneMark : "");
    card.appendChild(title);
    card.appendChild(meta);
    card.addEventListener("click", function () {
      persist();
      startSpecialty(item.id);
    });
    grid.appendChild(card);
  });
  main.appendChild(grid);

  const after = document.createElement("p");
  after.className = "practice-after";
  const tune = saved.degreeMode === 5 ? "practice-two" : saved.degreeMode === 2 ? "practice-three" : "practice-one";
  after.innerHTML = strings.practiceAfter + ' <a href="' + siteUrl("tunes/" + tune + ".html") + '"></a>';
  after.querySelector("a").textContent = strings.practiceTuneLink;
  main.appendChild(after);
}

function startDaily() {
  const saved = settings();
  ui.session = dailySession({ bell: saved.bell, degreeMode: saved.degreeMode });
  const daily = progress.dailyFor(ui.session.date);
  ui.index = daily.done ? 0 : Math.min(daily.step, ui.session.drills.length - 1);
  if (!daily.done) progress.setDailyStep(ui.session.date, ui.index, false);
  ui.mode = "session";
  render();
  beginDrill();
}

function startSpecialty(id) {
  const saved = settings();
  ui.session = specialtySession(id, { bell: saved.bell, degreeMode: saved.degreeMode });
  ui.index = 0;
  ui.mode = "session";
  render();
  beginDrill();
}

function currentDrill() {
  return ui.session && ui.session.drills[ui.index];
}

function renderSession(main, strings, saved) {
  const drill = currentDrill();
  const flute = saved.instrument === "flute";
  const wrap = document.createElement("section");
  wrap.className = "practice-session";

  const top = document.createElement("div");
  top.className = "practice-session-top";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "ghost";
  back.id = "practice-back";
  back.textContent = strings.practiceBack;
  back.addEventListener("click", leaveSession);
  const pos = document.createElement("p");
  pos.className = "practice-pos";
  pos.textContent = strings.practiceStep
    .replace("{n}", String(ui.index + 1))
    .replace("{total}", String(ui.session.drills.length));
  top.appendChild(back);
  top.appendChild(pos);
  wrap.appendChild(top);

  const paper = document.createElement("article");
  paper.className = "paper practice-paper";
  const title = document.createElement("h1");
  title.textContent = copy(drill, false);
  const hint = document.createElement("p");
  hint.className = "practice-hint";
  hint.textContent = hintOf(drill, flute);
  paper.appendChild(title);
  paper.appendChild(hint);

  const views = document.createElement("div");
  views.className = "practice-views";
  ["staff", "jianpu", "holes"].forEach(function (name) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost" + (ui.views[name] ? " is-on" : "");
    button.dataset.view = name;
    button.textContent = name === "staff" ? strings.staff : name === "jianpu" ? strings.jianpu : strings.holes;
    button.addEventListener("click", function () {
      ui.views[name] = !ui.views[name];
      if (!ui.views.staff && !ui.views.jianpu && !ui.views.holes) ui.views[name] = true;
      player.setViews(ui.views);
      render();
      beginDrill(true);
    });
    views.appendChild(button);
  });
  paper.appendChild(views);

  const staff = document.createElement("div");
  staff.id = "practice-staff";
  staff.className = "staff";
  const jianpu = document.createElement("div");
  jianpu.id = "practice-jianpu";
  const holes = document.createElement("div");
  holes.id = "practice-holes";
  paper.appendChild(staff);
  paper.appendChild(jianpu);
  paper.appendChild(holes);

  const body = document.createElement("div");
  body.className = "practice-session-body";
  body.appendChild(paper);

  const side = document.createElement("aside");
  side.className = "practice-side";
  const now = document.createElement("div");
  now.className = "practice-now";
  now.id = "practice-now";
  const controls = document.createElement("div");
  controls.className = "practice-controls";
  controls.innerHTML =
    '<button type="button" class="primary" id="practice-play"></button>' +
    '<button type="button" id="practice-demo"></button>' +
    '<label class="field"><span id="practice-tempo-label"></span><input id="practice-tempo" type="number" min="40" max="160" step="1"></label>' +
    '<div class="practice-steps">' +
    '<button type="button" id="practice-prev"></button>' +
    '<button type="button" id="practice-next"></button>' +
    "</div>";
  side.appendChild(now);
  side.appendChild(controls);
  body.appendChild(side);
  wrap.appendChild(body);
  main.appendChild(wrap);

  document.getElementById("practice-play").textContent = strings.practicePlay;
  document.getElementById("practice-demo").textContent = ui.demo ? strings.practiceDemoOn : strings.practiceDemoOff;
  document.getElementById("practice-tempo-label").textContent = strings.speed;
  document.getElementById("practice-prev").textContent = strings.practicePrev;
  document.getElementById("practice-next").textContent = strings.practiceNext;
  document.getElementById("practice-prev").disabled = ui.index <= 0;
  const tempo = document.getElementById("practice-tempo");
  tempo.value = String(progress.tempoOf(drill.id, drill.bpm));

  document.getElementById("practice-play").addEventListener("click", function () {
    if (player.state.playing) {
      player.stop();
      document.getElementById("practice-play").textContent = strings.practicePlay;
    } else {
      beginDrill();
    }
  });
  document.getElementById("practice-demo").addEventListener("click", function () {
    ui.demo = !ui.demo;
    player.setDemo(ui.demo);
    document.getElementById("practice-demo").textContent = ui.demo ? strings.practiceDemoOn : strings.practiceDemoOff;
  });
  tempo.addEventListener("change", function () {
    const bpm = Math.max(40, Math.min(160, Number(tempo.value) || drill.bpm));
    tempo.value = String(bpm);
    progress.saveTempo(drill.id, bpm);
    player.setBpm(bpm);
  });
  document.getElementById("practice-prev").addEventListener("click", prevDrill);
  document.getElementById("practice-next").addEventListener("click", nextDrill);

  hosts.staff = staff;
  hosts.jianpu = jianpu;
  hosts.holes = holes;
}

function beginDrill(keepClock) {
  const drill = currentDrill();
  if (!drill) return;
  const saved = settings();
  hosts.staff = document.getElementById("practice-staff");
  hosts.jianpu = document.getElementById("practice-jianpu");
  hosts.holes = document.getElementById("practice-holes");
  const bpm = progress.tempoOf(drill.id, drill.bpm);
  player.load(drill, {
    bell: saved.bell,
    bpm: bpm,
    demo: ui.demo,
    loop: true,
    views: ui.views,
    lang: lang()
  });
  player.play();
  const playBtn = document.getElementById("practice-play");
  if (playBtn) playBtn.textContent = t().practicePause;
  if (!keepClock) startClock(drill.minutes);
}

function startClock(minutes) {
  window.clearInterval(ui.clock);
  ui.remain = Math.round(minutes * 60);
  ui.clock = window.setInterval(function () {
    if (!player.state.playing) return;
    ui.remain -= 1;
    if (ui.remain <= 0) nextDrill();
  }, 1000);
}

function nextDrill() {
  window.clearInterval(ui.clock);
  player.stop();
  if (!ui.session) return;
  if (ui.index + 1 >= ui.session.drills.length) {
    finishSession();
    return;
  }
  ui.index += 1;
  if (ui.session.kind === "daily") progress.setDailyStep(ui.session.date, ui.index, false);
  render();
  beginDrill();
}

function prevDrill() {
  window.clearInterval(ui.clock);
  player.stop();
  if (!ui.session || ui.index <= 0) return;
  ui.index -= 1;
  if (ui.session.kind === "daily") progress.setDailyStep(ui.session.date, ui.index, false);
  render();
  beginDrill();
}

function onDrillEnd() {
  if (player.state.loop) return;
  nextDrill();
}

function finishSession() {
  window.clearInterval(ui.clock);
  player.stop();
  if (ui.session.kind === "daily") progress.setDailyStep(ui.session.date, ui.session.drills.length, true);
  else progress.markSpecialty(ui.session.specialty, ui.session.date);
  ui.mode = "done";
  render();
}

function leaveSession() {
  window.clearInterval(ui.clock);
  player.stop();
  if (ui.session && ui.session.kind === "daily") {
    progress.setDailyStep(ui.session.date, ui.index, false);
  }
  ui.mode = "home";
  ui.session = null;
  render();
}

function renderDone(main, strings) {
  const box = document.createElement("section");
  box.className = "practice-done paper";
  const title = document.createElement("h1");
  title.textContent = strings.practiceDone;
  const lead = document.createElement("p");
  lead.textContent = strings.practiceDoneLead;
  const back = document.createElement("button");
  back.type = "button";
  back.className = "hero-cta";
  back.textContent = strings.practiceBack;
  back.addEventListener("click", function () {
    ui.mode = "home";
    ui.session = null;
    render();
  });
  box.appendChild(title);
  box.appendChild(lead);
  box.appendChild(back);
  main.appendChild(box);
}

function showNow(note, state) {
  const host = document.getElementById("practice-now");
  if (!host) return;
  host.replaceChildren();
  if (!note || note.rest) {
    host.textContent = note && note.rest ? t().rest : "";
    return;
  }
  const info = fingeringFor(note.midi, settings().bell, {
    flats: state && state.keyInfo && state.keyInfo.flats,
    sameHoles: true
  });
  if (info.playable) host.appendChild(tubeSvg(info.holes, true));
  const name = document.createElement("p");
  name.textContent = info.noteName + " · " + (note.acc || "") + note.num;
  host.appendChild(name);
  host.title = holesLabel(info, lang());
}

let resizeTimer = 0;
window.addEventListener("resize", function () {
  if (ui.mode !== "session") return;
  window.clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(function () {
    if (ui.mode === "session" && player.redraw) player.redraw();
  }, 180);
});

function bootPractice() {
  WhistleI18n.set("en");
  render();
}

bootPractice();
