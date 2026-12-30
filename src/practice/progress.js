/* Local practice progress. Storage is injected so tests can use a stub. */

const KEY = "whistle-practice";

function emptyState() {
  return {
    settings: { bell: 62, instrument: "whistle", degreeMode: 1 },
    daily: { date: 0, step: 0, done: false },
    streak: { lastDate: 0, count: 0 },
    specialty: {},
    tempos: {}
  };
}

function read(storage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw);
    const base = emptyState();
    return {
      settings: Object.assign(base.settings, parsed.settings || {}),
      daily: Object.assign(base.daily, parsed.daily || {}),
      streak: Object.assign(base.streak, parsed.streak || {}),
      specialty: parsed.specialty || {},
      tempos: parsed.tempos || {}
    };
  } catch (err) {
    return emptyState();
  }
}

function write(storage, state) {
  storage.setItem(KEY, JSON.stringify(state));
}

function createProgress(storage) {
  const store = storage || (typeof localStorage === "undefined" ? null : localStorage);

  function load() {
    if (!store) return emptyState();
    return read(store);
  }

  function save(state) {
    if (!store) return;
    write(store, state);
  }

  function settings() {
    return load().settings;
  }

  function saveSettings(patch) {
    const state = load();
    state.settings = Object.assign({}, state.settings, patch);
    save(state);
    return state.settings;
  }

  function dailyFor(date) {
    const state = load();
    if (state.daily.date !== date) return { date: date, step: 0, done: false };
    return state.daily;
  }

  function setDailyStep(date, step, done) {
    const state = load();
    state.daily = { date: date, step: step, done: !!done };
    if (done) {
      if (state.streak.lastDate === date) {
        /* already counted today */
      } else if (state.streak.lastDate && date - state.streak.lastDate === 1) {
        state.streak.count += 1;
        state.streak.lastDate = date;
      } else if (state.streak.lastDate && nextDay(state.streak.lastDate) === date) {
        state.streak.count += 1;
        state.streak.lastDate = date;
      } else {
        state.streak.count = 1;
        state.streak.lastDate = date;
      }
    }
    save(state);
    return state;
  }

  function markSpecialty(id, date) {
    const state = load();
    state.specialty[id] = { date: date, done: true };
    save(state);
    return state;
  }

  function tempoOf(id, fallback) {
    const state = load();
    return state.tempos[id] || fallback;
  }

  function saveTempo(id, bpm) {
    const state = load();
    state.tempos[id] = bpm;
    save(state);
  }

  return {
    load: load,
    settings: settings,
    saveSettings: saveSettings,
    dailyFor: dailyFor,
    setDailyStep: setDailyStep,
    markSpecialty: markSpecialty,
    tempoOf: tempoOf,
    saveTempo: saveTempo
  };
}

function nextDay(stamp) {
  const y = Math.floor(stamp / 10000);
  const m = Math.floor((stamp % 10000) / 100);
  const d = stamp % 100;
  const date = new Date(y, m - 1, d + 1);
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

export { KEY, createProgress, emptyState, nextDay };
