import { WhistleI18n } from "./i18n.js";
import { RESOURCE_SECTIONS } from "./resources.js";

function siteUrl(path) {
  return (import.meta.env.BASE_URL || "/") + path;
}

function lang() {
  return WhistleI18n.get();
}

function t() {
  return WhistleI18n.str(lang());
}

function copyOf(item) {
  return lang() === "en" ? item.en : item.zh;
}

function tagText(strings, item) {
  const bits = [];
  if (item.access === "free") bits.push(strings.resourcesFree);
  if (item.access === "paid") bits.push(strings.resourcesPaid);
  if (item.focus === "whistle") bits.push(strings.resourcesWhistle);
  if (item.focus === "flute") bits.push(strings.resourcesFlute);
  if (item.focus === "both") bits.push(strings.resourcesBoth);
  if (item.focus === "general") bits.push(strings.resourcesGeneral);
  if (!item.href) bits.push(strings.resourcesNameOnly);
  return bits.join(" · ");
}

function renderCard(item, strings) {
  const text = copyOf(item);
  const card = document.createElement(item.href ? "a" : "article");
  card.className = "resource-card" + (item.href ? "" : " is-plain");
  if (item.href) {
    card.href = item.href;
    if (!item.internal) {
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    }
  }
  const kicker = document.createElement("p");
  kicker.className = "card-kicker";
  kicker.textContent = tagText(strings, item);
  const title = document.createElement("h3");
  title.textContent = text.title;
  const why = document.createElement("p");
  why.className = "card-why";
  why.textContent = text.why;
  card.appendChild(kicker);
  card.appendChild(title);
  card.appendChild(why);
  return card;
}

function render() {
  const strings = t();
  document.documentElement.lang = lang() === "en" ? "en" : "zh-CN";
  document.title = strings.resourcesTitle + " · " + strings.brand;

  const root = document.getElementById("app");
  root.replaceChildren();

  const header = document.createElement("header");
  header.className = "toolbar toolbar-resources";
  header.innerHTML =
    '<div class="toolbar-top">' +
      '<div class="brand">' +
        '<a class="wordmark" id="resources-home" href="' + siteUrl("index.html") + '"></a>' +
        '<p class="brand-sub" id="resources-brand-sub"></p>' +
      "</div>" +
      '<div class="end-actions">' +
        '<a class="ghost" id="resources-tunes" href="' + siteUrl("index.html") + '#library"></a>' +
      "</div>" +
    "</div>";
  root.appendChild(header);

  const main = document.createElement("main");
  main.className = "resources";
  main.id = "main";

  const intro = document.createElement("header");
  intro.className = "resources-intro";
  const kicker = document.createElement("p");
  kicker.className = "hero-kicker";
  kicker.id = "resources-kicker";
  const title = document.createElement("h1");
  title.className = "resources-title";
  title.id = "resources-title";
  const lead = document.createElement("p");
  lead.className = "resources-lead";
  lead.id = "resources-lead";
  const note = document.createElement("p");
  note.className = "resources-note";
  note.id = "resources-note";
  intro.appendChild(kicker);
  intro.appendChild(title);
  intro.appendChild(lead);
  intro.appendChild(note);

  const jump = document.createElement("nav");
  jump.className = "resources-jump";
  jump.id = "resources-jump";
  jump.setAttribute("aria-label", strings.resourcesJump);

  RESOURCE_SECTIONS.forEach(function (section) {
    const sectionCopy = copyOf(section);
    const link = document.createElement("a");
    link.href = "#" + section.id;
    link.textContent = sectionCopy.title;
    jump.appendChild(link);
  });

  main.appendChild(intro);
  main.appendChild(jump);

  RESOURCE_SECTIONS.forEach(function (section) {
    const sectionCopy = copyOf(section);
    const block = document.createElement("section");
    block.className = "resource-section";
    block.id = section.id;
    block.setAttribute("aria-labelledby", section.id + "-heading");

    const heading = document.createElement("h2");
    heading.id = section.id + "-heading";
    heading.textContent = sectionCopy.title;
    const sectionLead = document.createElement("p");
    sectionLead.className = "resource-section-lead";
    sectionLead.textContent = sectionCopy.lead;
    const grid = document.createElement("div");
    grid.className = "resource-grid";
    section.items.forEach(function (item) {
      grid.appendChild(renderCard(item, strings));
    });

    block.appendChild(heading);
    block.appendChild(sectionLead);
    block.appendChild(grid);
    main.appendChild(block);
  });

  const foot = document.createElement("p");
  foot.className = "resources-foot";
  foot.id = "resources-foot";
  main.appendChild(foot);
  root.appendChild(main);

  document.getElementById("resources-home").textContent = strings.brand;
  document.getElementById("resources-brand-sub").textContent = strings.resourcesBrandSub;
  document.getElementById("resources-tunes").textContent = strings.heroCta;
  kicker.textContent = strings.resourcesKicker;
  title.textContent = strings.resourcesTitle;
  lead.textContent = strings.resourcesLead;
  note.textContent = strings.resourcesNote;
  foot.textContent = strings.resourcesFoot;
}

WhistleI18n.set("en");
render();
