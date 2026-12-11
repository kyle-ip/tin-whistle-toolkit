/* Six-hole tin whistle fingerings.
   Holes are numbered from the mouthpiece: 1 2 3 (top hand), 4 5 6 (bottom hand).
   1 = closed, 0 = open, 0.5 = half covered.
   Patterns are relative to the bell note ("全按"), so any whistle key uses the same table. */
const SHARP_NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const FLAT_NAMES = ["C", "D♭", "D", "E♭", "E", "F", "G♭", "G", "A♭", "A", "B♭", "B"];

  // Semitone above the bell note.
  const SHAPES = {
    0: [1, 1, 1, 1, 1, 1],
    1: [1, 1, 1, 1, 1, 0.5],
    2: [1, 1, 1, 1, 1, 0],
    3: [1, 1, 1, 1, 0.5, 0],
    4: [1, 1, 1, 1, 0, 0],
    5: [1, 1, 1, 0, 0, 0],
    6: [1, 1, 0.5, 0, 0, 0],
    7: [1, 1, 0, 0, 0, 0],
    8: [1, 0.5, 0, 0, 0, 0],
    9: [1, 0, 0, 0, 0, 0],
    10: [0, 1, 1, 0, 0, 0],
    11: [0, 0, 0, 0, 0, 0]
  };

  function spell(midi, flats) {
    const names = flats ? FLAT_NAMES : SHARP_NAMES;
    const pc = ((midi % 12) + 12) % 12;
    return names[pc];
  }

  function whistleUsesFlats(bellMidi) {
    const pc = ((bellMidi % 12) + 12) % 12;
    return pc === 10 || pc === 3 || pc === 8 || pc === 1 || pc === 6;
  }

  function bellLabel(bellMidi) {
    const flats = whistleUsesFlats(bellMidi);
    return "全按作 " + spell(bellMidi, flats);
  }

  function isCross(holes) {
    let seenOpen = false;
    for (let i = 0; i < holes.length; i++) {
      if (holes[i] !== 1) seenOpen = true;
      else if (seenOpen) return true;
    }
    return false;
  }

  function fingeringFor(writtenMidi, bellMidi, opts) {
    const interval = writtenMidi - bellMidi;
    const flats = opts && opts.flats;
    const noteName = spell(writtenMidi, !!flats);
    if (interval < 0 || interval > 35) {
      return {
        playable: false,
        interval: interval,
        noteName: noteName,
        holes: null,
        overblow: false,
        octaves: 0,
        half: false,
        cross: false,
        vented: false
      };
    }
    const octave = Math.floor(interval / 12);
    const degree = interval % 12;
    const vented = !(opts && opts.sameHoles) && octave >= 1 && degree === 0;
    const holes = vented ? [0, 1, 1, 1, 1, 1] : SHAPES[degree].slice();
    return {
      playable: true,
      interval: interval,
      noteName: noteName,
      holes: holes,
      overblow: octave >= 1,
      octaves: octave,
      half: holes.some(function (h) { return h === 0.5; }),
      cross: !vented && isCross(holes),
      vented: vented
    };
  }

  function holesLabel(info, lang) {
    const en = lang === "en";
    if (!info || !info.playable) {
      if (info && info.interval < 0) return en ? "Below this whistle" : "比这支哨笛的最低音还低";
      return en ? "Above the usual range" : "超出常用音域";
    }
    const state = en ? ["open", "closed", "half"] : ["打开", "按住", "半孔"];
    const bits = info.holes.map(function (h, i) {
      const name = h === 0.5 ? state[2] : h === 1 ? state[1] : state[0];
      return en ? "hole " + (i + 1) + " " + name : "第" + (i + 1) + "孔" + name;
    });
    let extra = "";
    if (info.vented) extra = en ? "; high D, top hole open" : "，高音，第一孔打开";
    else if (info.overblow) extra = en ? "; upper octave, same holes" : "，高音区，指法与低八度相同";
    if (info.half) extra += en ? "; half-hole, check with a tuner" : "，半孔要对着校音器微调";
    if (info.cross) extra += en ? "; cross-fingering" : "，交叉指法";
    return info.noteName + (en ? ": " : "，") + bits.join(en ? ", " : "，") + extra;
  }

  function tubeSvg(holes, large) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const w = large ? 46 : 28;
    const h = large ? 132 : 78;
    svg.setAttribute("viewBox", "0 0 28 84");
    svg.setAttribute("width", w);
    svg.setAttribute("height", h);
    svg.setAttribute("class", "tube");
    svg.setAttribute("aria-hidden", "true");
    const body = document.createElementNS(ns, "rect");
    body.setAttribute("x", "7");
    body.setAttribute("y", "7");
    body.setAttribute("width", "14");
    body.setAttribute("height", "74");
    body.setAttribute("rx", "3");
    body.setAttribute("class", "tube-body");
    svg.appendChild(body);
    const lip = document.createElementNS(ns, "rect");
    lip.setAttribute("x", "9");
    lip.setAttribute("y", "1.5");
    lip.setAttribute("width", "10");
    lip.setAttribute("height", "7");
    lip.setAttribute("rx", "1.4");
    lip.setAttribute("class", "tube-lip");
    svg.appendChild(lip);
    if (!holes) return svg;
    holes.forEach(function (v, i) {
      const cy = 16 + i * 10.4;
      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", "14");
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", "3.15");
      circle.setAttribute("class", v === 1 ? "closed" : "open");
      svg.appendChild(circle);
      if (v === 0.5) {
        const half = document.createElementNS(ns, "path");
        half.setAttribute("d", "M 14 " + (cy - 3.15) + " A 3.15 3.15 0 0 0 14 " + (cy + 3.15) + " Z");
        half.setAttribute("class", "half-fill");
        svg.appendChild(half);
      }
    });
    return svg;
  }

  function holesSvg(holes, large) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 78 56");
    svg.setAttribute("width", large ? 84 : 48);
    svg.setAttribute("height", large ? 60 : 34);
    svg.setAttribute("class", "holes");
    svg.setAttribute("aria-hidden", "true");
    if (!holes) {
      const text = document.createElementNS(ns, "text");
      text.setAttribute("x", "39");
      text.setAttribute("y", "34");
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("class", "unplayable");
      text.textContent = "—";
      svg.appendChild(text);
      return svg;
    }
    const coords = [[16, 16], [39, 16], [62, 16], [16, 40], [39, 40], [62, 40]];
    holes.forEach(function (v, i) {
      const cx = coords[i][0];
      const cy = coords[i][1];
      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", cx);
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", "7.2");
      circle.setAttribute("class", v === 1 ? "closed" : "open");
      svg.appendChild(circle);
      if (v === 0.5) {
        const half = document.createElementNS(ns, "path");
        half.setAttribute("d", "M " + cx + " " + (cy - 7.2) + " A 7.2 7.2 0 0 0 " + cx + " " + (cy + 7.2) + " Z");
        half.setAttribute("class", "half-fill");
        svg.appendChild(half);
      }
    });
    return svg;
  }

  function chart(bellMidi) {
    const flats = whistleUsesFlats(bellMidi);
    function at(interval) {
      const info = fingeringFor(bellMidi + interval, bellMidi, { flats: flats });
      let tag = "";
      if (info.vented) tag = "开一孔";
      else if (info.half) tag = "半孔";
      else if (info.cross) tag = "交叉";
      else if (info.overblow) tag = "高音";
      return { info: info, tag: tag };
    }
    return {
      natural: [0, 2, 4, 5, 7, 9, 11, 12].map(at),
      chromatic: [1, 3, 6, 8, 10].map(at)
    };
  }

export {
  spell,
  whistleUsesFlats,
  bellLabel,
  fingeringFor,
  holesLabel,
  holesSvg,
  tubeSvg,
  chart
};
