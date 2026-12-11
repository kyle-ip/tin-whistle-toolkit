/* Fingering chart: a numbered note with a vertical six-hole
   tube drawn under it. A + under the tube means the upper octave. */
import { fingeringFor, tubeSvg, holesLabel } from "./fingering.js";
import { glyph } from "./numbered.js";

function dots(count) {
  if (count <= 0) return "";
  return new Array(count + 1).join("·");
}

function infoFor(note, bell, keyInfo) {
  if (note.rest || note.midi === null) return null;
  return fingeringFor(note.midi, bell, {
    flats: keyInfo.flats,
    sameHoles: true
  });
}

  function numBox(note) {
    const box = document.createElement("div");
    box.className = "hnum";
    const high = document.createElement("div");
    high.className = "hidots";
    if (note && note.roll) {
      const roll = document.createElement("span");
      roll.className = "roll";
      roll.textContent = "~";
      high.appendChild(roll);
    }
    high.appendChild(document.createTextNode(dots(note ? note.oct : 0)));
    const fig = document.createElement("div");
    fig.className = "fig";
    if (note && note.graces) {
      note.graces.forEach(function (g) {
        const grace = document.createElement("span");
        grace.className = "grace";
        grace.textContent = (g.acc || "") + g.num;
        fig.appendChild(grace);
      });
    }
    if (note && note.acc) {
      const acc = document.createElement("span");
      acc.className = "acc";
      acc.textContent = note.acc;
      fig.appendChild(acc);
    }
    const num = document.createElement("span");
    num.className = "num" + (note ? "" : " dash-mark");
    num.textContent = note ? note.num : "—";
    fig.appendChild(num);
    if (note && note.aug) {
      const aug = document.createElement("span");
      aug.className = "aug";
      aug.textContent = "·";
      fig.appendChild(aug);
    }
    const low = document.createElement("div");
    low.className = "lodots";
    low.textContent = note ? dots(note.oct < 0 ? -note.oct : 0) : "";
    box.appendChild(high);
    box.appendChild(fig);
    box.appendChild(low);
    return box;
  }

  function cellFor(note, bell, keyInfo, lang) {
    const cell = document.createElement("div");
    cell.className = "hcell " + (note.kind || "q") + (note.rest ? " rest" : "");
    if (note.graces && note.graces.length) cell.classList.add("has-grace");
    if (note.roll) cell.classList.add("has-roll");
    cell.dataset.i = String(note.i);
    cell.appendChild(numBox(note));
    const tube = document.createElement("div");
    tube.className = "htube";
    const plus = document.createElement("div");
    plus.className = "hplus";
    if (!note.rest) {
      const info = infoFor(note, bell, keyInfo);
      tube.dataset.midi = String(note.midi);
      if (info && info.playable) {
        tube.appendChild(tubeSvg(info.holes, false));
        if (info.octaves > 0) plus.textContent = dots(info.octaves);
      } else {
        plus.textContent = info && info.interval < 0 ? "↓" : "↑";
      }
      cell.title = holesLabel(info, lang);
    }
    cell.appendChild(tube);
    cell.appendChild(plus);
    return cell;
  }

  function dashCell() {
    const cell = document.createElement("div");
    cell.className = "hcell dash";
    cell.appendChild(numBox(null));
    const tube = document.createElement("div");
    tube.className = "htube";
    cell.appendChild(tube);
    const plus = document.createElement("div");
    plus.className = "hplus";
    cell.appendChild(plus);
    return cell;
  }

  function appendGroups(parent, notes, beatLen, bell, keyInfo, lang) {
    const groups = [];
    let group = [];
    let acc = 0;
    notes.forEach(function (note) {
      if (group.length && acc >= beatLen - 0.015) {
        groups.push(group);
        group = [];
        acc = 0;
      }
      group.push(note);
      acc += note.duration;
    });
    if (group.length) groups.push(group);
    groups.forEach(function (items) {
      const under = items.reduce(function (max, note) { return Math.max(max, note.under); }, 0);
      let host = parent;
      if (under > 0) {
        host = document.createElement("div");
        host.className = "run";
        host.dataset.under = String(under);
        parent.appendChild(host);
      }
      items.forEach(function (note) {
        host.appendChild(cellFor(note, bell, keyInfo, lang));
        const dashes = under > 0 ? parent : host;
        for (let d = 0; d < note.dashes; d++) dashes.appendChild(dashCell());
      });
    });
  }

  function renderLine(bars, beatLen, bell, keyInfo, lang, labels) {
    const line = document.createElement("div");
    line.className = "hline";
    bars.forEach(function (bar) {
      const el = document.createElement("div");
      el.className = "hbar" + (bar.pickup ? " pickup" : "");
      el.dataset.bar = String(bar.number);
      const mark = document.createElement("button");
      mark.type = "button";
      mark.className = "barno";
      mark.textContent = bar.pickup ? labels.pickup : String(bar.number);
      el.appendChild(mark);
      if (bar.ending) {
        const ending = document.createElement("div");
        ending.className = "ending";
        ending.textContent = bar.ending + ".";
        el.appendChild(ending);
      }
      const left = glyph(bar.left);
      if (left) {
        const g = document.createElement("div");
        g.className = "hglyph";
        g.textContent = left;
        el.appendChild(g);
      }
      const notes = document.createElement("div");
      notes.className = "hnotes";
      appendGroups(notes, bar.notes, beatLen, bell, keyInfo, lang);
      el.appendChild(notes);
      const right = glyph(bar.right);
      if (right) {
        const g = document.createElement("div");
        g.className = "hglyph";
        g.textContent = right;
        el.appendChild(g);
      }
      line.appendChild(el);
    });
    return line;
  }

  function paintTubes(root, bell, keyInfo, lang) {
    root.querySelectorAll(".htube[data-midi]").forEach(function (holder) {
      const midi = Number(holder.dataset.midi);
      const info = fingeringFor(midi, bell, {
        flats: keyInfo.flats,
        sameHoles: true
      });
      holder.replaceChildren();
      const plus = holder.parentElement.querySelector(".hplus");
      if (!info.playable) {
        if (plus) plus.textContent = info.interval < 0 ? "↓" : "↑";
        holder.parentElement.title = holesLabel(info, lang);
        return;
      }
      holder.appendChild(tubeSvg(info.holes, false));
      if (plus) plus.textContent = info.octaves > 0 ? dots(info.octaves) : "";
      holder.parentElement.title = holesLabel(info, lang);
    });
  }

export {
  renderLine as renderHoleLine,
  paintTubes,
  infoFor as tubeInfo
};
