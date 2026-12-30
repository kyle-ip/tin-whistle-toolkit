/* Daily full set and specialty groups. */

import { buildDailyDrills, specialtyDrills } from "./drills.js";
import { buildEtude } from "./etude.js";
import { dayStamp } from "./pitch.js";

const SPECIALTIES = [
  { id: "tone", minutes: 4, zh: "气息与音色", en: "Tone and breath" },
  { id: "hold", minutes: 2, zh: "持管与按孔", en: "Holding and covering" },
  { id: "scale", minutes: 3, zh: "音阶", en: "Scales" },
  { id: "leaps", minutes: 3, zh: "跳进", en: "Leaps" },
  { id: "octave", minutes: 3, zh: "八度与音区", en: "Octaves" },
  { id: "accidentals", minutes: 3, zh: "变化音", en: "Accidentals" },
  { id: "tongue", minutes: 2, zh: "吐音与连奏", en: "Tonguing and slurs" },
  { id: "ornaments", minutes: 4, zh: "装饰音", en: "Ornaments" },
  { id: "rhythm", minutes: 3, zh: "节奏与律动", en: "Rhythm" },
  { id: "etude", minutes: 3, zh: "迁移练习", en: "Transfer study" }
];

function sessionOpts(opts) {
  const date = opts && opts.date ? opts.date : new Date();
  return {
    bell: (opts && opts.bell) || 62,
    degreeMode: (opts && opts.degreeMode) || 1,
    seed: dayStamp(date),
    date: date
  };
}

function dailySession(opts) {
  const session = sessionOpts(opts);
  const drills = buildDailyDrills(session);
  drills.push(buildEtude(session));
  const minutes = drills.reduce(function (sum, drill) { return sum + drill.minutes; }, 0);
  return {
    kind: "daily",
    date: session.seed,
    bell: session.bell,
    degreeMode: session.degreeMode,
    minutes: minutes,
    drills: drills
  };
}

function specialtySession(id, opts) {
  const session = sessionOpts(opts);
  let drills;
  if (id === "etude") drills = [buildEtude(session)];
  else drills = specialtyDrills(id, session);
  const minutes = drills.reduce(function (sum, drill) { return sum + drill.minutes; }, 0);
  return {
    kind: "specialty",
    specialty: id,
    date: session.seed,
    bell: session.bell,
    degreeMode: session.degreeMode,
    minutes: minutes,
    drills: drills
  };
}

function specialtyList() {
  return SPECIALTIES.slice();
}

function dailyMinutes() {
  return SPECIALTIES.reduce(function (sum, item) { return sum + item.minutes; }, 0);
}

export {
  SPECIALTIES,
  dailySession,
  specialtySession,
  specialtyList,
  dailyMinutes
};
