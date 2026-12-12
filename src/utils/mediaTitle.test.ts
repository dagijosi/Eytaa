import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatMediaTitle, normalizeSeriesKey } from "./mediaTitle.ts";

describe("mediaTitle", () => {
  it("normalizes series keys by stripping articles, years, and season tags", () => {
    assert.equal(normalizeSeriesKey("The Last of Us (2023)"), "last of us");
    assert.equal(normalizeSeriesKey("Attack.on.Titan.Season.4"), "attack on titan");
    assert.equal(normalizeSeriesKey(""), "");
  });

  it("formats TV series filenames into clean Show • SxxExx titles", () => {
    const formatted = formatMediaTitle(null, "D:/Shows/Severance.S02E03.1080p.WEB-DL.mkv");
    assert.ok(formatted.startsWith("Severance • S02E03"));
  });

  it("formats music filenames by stripping track numbers and underscores", () => {
    const formatted = formatMediaTitle(null, "D:/Music/01 - Midnight_City.flac");
    assert.equal(formatted, "Midnight City");
  });
});
