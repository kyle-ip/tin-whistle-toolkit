import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { WHISTLE_TUNES } from "../src/tunes.js";
import {
  TAG_GROUPS,
  catalogLetter,
  catalogMatches,
  catalogSortKey,
  groupedCatalog,
  isLibraryHash,
  letterFromHash
} from "../src/catalog-index.js";

function titlesOf(items) {
  return items.map(function (item) { return item.title; });
}

function idsOf(grouped) {
  return grouped.practice.concat(grouped.groups.flatMap(function (group) { return group.tunes; }))
    .map(function (item) { return item.id; });
}

describe("catalog sort keys", () => {
  it("ignores a leading The or A", () => {
    assert.equal(catalogSortKey("The Irish Washerwoman"), "Irish Washerwoman");
    assert.equal(catalogSortKey("A Story You Won't Believe"), "Story You Won't Believe");
    assert.equal(catalogSortKey("the south wind"), "south wind");
    assert.equal(catalogLetter("The Irish Washerwoman"), "I");
    assert.equal(catalogLetter("A Story You Won't Believe"), "S");
    assert.equal(catalogLetter("Always with Me"), "A");
  });
});

describe("catalog grouping", () => {
  it("keeps the three practice tunes first in their original order", () => {
    const grouped = groupedCatalog(WHISTLE_TUNES, "");
    assert.deepEqual(
      grouped.practice.map(function (item) { return item.id; }),
      ["practice-one", "practice-two", "practice-three"]
    );
    grouped.groups.forEach(function (group) {
      group.tunes.forEach(function (item) {
        assert.equal(item.id.indexOf("practice-"), -1);
      });
    });
  });

  it("groups the rest by letter after ignoring The and A", () => {
    const grouped = groupedCatalog(WHISTLE_TUNES, "");
    const letters = grouped.groups.map(function (group) { return group.letter; });
    assert.deepEqual(letters, letters.slice().sort());
    grouped.groups.forEach(function (group) {
      const keys = group.tunes.map(function (item) { return catalogSortKey(item.title); });
      const sorted = keys.slice().sort(function (a, b) {
        return a.localeCompare(b, "en", { sensitivity: "base" });
      });
      assert.deepEqual(keys, sorted);
      group.tunes.forEach(function (item) {
        assert.equal(catalogLetter(item.title), group.letter);
      });
    });
    const rose = grouped.groups.find(function (group) { return group.letter === "L"; });
    assert.ok(rose.tunes.some(function (item) { return item.id === "the-last-rose-of-summer"; }));
    assert.equal(catalogLetter("The Last Rose of Summer"), "L");
  });
});

describe("catalog tags", () => {
  it("gives every tune one type, at least one collection, and a matching level", () => {
    WHISTLE_TUNES.forEach(function (item) {
      const tags = item.tags || [];
      const types = tags.filter(function (id) { return TAG_GROUPS.type.indexOf(id) >= 0; });
      const collections = tags.filter(function (id) { return TAG_GROUPS.collection.indexOf(id) >= 0; });
      const levels = tags.filter(function (id) { return TAG_GROUPS.level.indexOf(id) >= 0; });
      assert.equal(types.length, 1, item.id + " type");
      assert.ok(collections.length >= 1, item.id + " collection");
      assert.equal(levels.length, 1, item.id + " level");
      const expected = item.en && item.en.level === "Beginner" ? "beginner" : "intermediate";
      assert.equal(levels[0], expected, item.id);
    });
  });
});

describe("catalog filter", () => {
  it("matches a partial title regardless of case", () => {
    const rose = WHISTLE_TUNES.find(function (item) { return item.id === "the-last-rose-of-summer"; });
    assert.equal(catalogMatches(rose, "rose"), true);
    assert.equal(catalogMatches(rose, "ROSE"), true);
    assert.equal(catalogMatches(rose, "  Rose  "), true);
    assert.equal(catalogMatches(rose, "zzz"), false);
  });

  it("matches a Chinese title substring", () => {
    const rose = WHISTLE_TUNES.find(function (item) { return item.id === "the-last-rose-of-summer"; });
    assert.equal(catalogMatches(rose, "玫瑰"), true);
  });

  it("matches Chinese and English tag labels", () => {
    const jig = WHISTLE_TUNES.find(function (item) { return item.id === "the-irish-washer-woman"; });
    const carol = WHISTLE_TUNES.find(function (item) { return item.id === "silent-night"; });
    assert.equal(catalogMatches(jig, "jig"), true);
    assert.equal(catalogMatches(jig, "吉格"), true);
    assert.equal(catalogMatches(carol, "christmas"), true);
    assert.equal(catalogMatches(carol, "圣诞"), true);
    assert.equal(catalogMatches(jig, "圣诞"), false);
  });

  it("treats a blank query as the full catalog", () => {
    const all = groupedCatalog(WHISTLE_TUNES, "");
    const blank = groupedCatalog(WHISTLE_TUNES, "   ");
    assert.equal(blank.practice.length, all.practice.length);
    assert.equal(blank.groups.length, all.groups.length);
  });

  it("keeps matching practice tunes and hides empty letter groups", () => {
    const grouped = groupedCatalog(WHISTLE_TUNES, "practice");
    assert.equal(grouped.practice.length, 3);
    assert.equal(grouped.groups.length, 0);
  });

  it("filters the library down to matching letter groups", () => {
    const grouped = groupedCatalog(WHISTLE_TUNES, "rose");
    assert.equal(grouped.practice.length, 0);
    const titles = grouped.groups.flatMap(function (group) { return titlesOf(group.tunes); });
    assert.ok(titles.indexOf("The Last Rose of Summer") >= 0);
    assert.ok(titles.indexOf("Primrose's Theme") >= 0);
    titles.forEach(function (title) {
      const item = WHISTLE_TUNES.find(function (tune) { return tune.title === title; });
      assert.equal(catalogMatches(item, "rose"), true, title);
    });
  });

  it("uses OR within a tag group and AND across groups", () => {
    const jigs = groupedCatalog(WHISTLE_TUNES, "", { type: ["jig"], collection: [], level: [] });
    assert.ok(idsOf(jigs).length >= 2);
    idsOf(jigs).forEach(function (id) {
      const item = WHISTLE_TUNES.find(function (tune) { return tune.id === id; });
      assert.ok(item.tags.indexOf("jig") >= 0, id);
    });

    const either = groupedCatalog(WHISTLE_TUNES, "", { type: ["jig", "reel"], collection: [], level: [] });
    idsOf(either).forEach(function (id) {
      const item = WHISTLE_TUNES.find(function (tune) { return tune.id === id; });
      assert.ok(item.tags.indexOf("jig") >= 0 || item.tags.indexOf("reel") >= 0, id);
    });
    assert.ok(idsOf(either).length > idsOf(jigs).length);

    const beginnerIrish = groupedCatalog(WHISTLE_TUNES, "", {
      type: [],
      collection: ["irish"],
      level: ["beginner"]
    });
    idsOf(beginnerIrish).forEach(function (id) {
      const item = WHISTLE_TUNES.find(function (tune) { return tune.id === id; });
      assert.ok(item.tags.indexOf("irish") >= 0, id);
      assert.ok(item.tags.indexOf("beginner") >= 0, id);
    });
    assert.ok(idsOf(beginnerIrish).indexOf("blind-mary") >= 0);
    assert.equal(idsOf(beginnerIrish).indexOf("toss-the-feathers"), -1);
  });
});

describe("library hashes", () => {
  it("treats the library hash and letter hashes as an open catalog", () => {
    assert.equal(isLibraryHash("#library"), true);
    assert.equal(isLibraryHash("#letter-M"), true);
    assert.equal(isLibraryHash("#letter-m"), false);
    assert.equal(isLibraryHash(""), false);
    assert.equal(letterFromHash("#letter-S"), "S");
    assert.equal(letterFromHash("#library"), "");
  });
});
