import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { WHISTLE_TUNES } from "../src/tunes.js";
import {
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
    const byLetter = {};
    grouped.groups.forEach(function (group) {
      byLetter[group.letter] = titlesOf(group.tunes);
    });
    assert.deepEqual(byLetter.A, ["Always with Me"]);
    assert.deepEqual(byLetter.B, ["Blind Mary", "The Britches Full of Stitches"]);
    assert.deepEqual(byLetter.I, ["The Irish Washerwoman", "Isara"]);
    assert.deepEqual(byLetter.L, [
      "The Last Rose of Summer",
      "The Leg of Duck",
      "The Level Plain",
      "Littleroot Town"
    ]);
    assert.deepEqual(byLetter.S, [
      "The Slopes of the Blessure",
      "The South Wind",
      "Stonefire",
      "A Story You Won't Believe",
      "Susan Said"
    ]);
    assert.deepEqual(byLetter.T, ["Tori no Uta", "Toss the Feathers"]);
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
    assert.deepEqual(
      grouped.groups.map(function (group) { return group.letter; }),
      ["L", "P"]
    );
    assert.deepEqual(titlesOf(grouped.groups[0].tunes), ["The Last Rose of Summer"]);
    assert.deepEqual(titlesOf(grouped.groups[1].tunes), ["Primrose's Theme"]);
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
