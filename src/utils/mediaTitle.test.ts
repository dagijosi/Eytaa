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

    const akaFormatted = formatMediaTitle(
      null,
      "D:/Shows/Maxton.Hall.The.World.Between.Us.A.K.A.Die.Welt.zwischen.uns.S03E02.DUAL-AUDIO.GER-ENG.1080p.10bit.WEBRip.6CH.x265.HEVC-PSA.mkv",
    );
    assert.equal(akaFormatted, "Maxton Hall The World Between Us • S03E02");
    assert.equal(
      normalizeSeriesKey("Maxton Hall The World Between Us A K A Die Welt zwischen uns"),
      "maxton hall the world between us",
    );

    const multiEp = formatMediaTitle(null, "D:/Shows/Dark.S01E01-E02.1080p.WEB-DL.mkv");
    assert.equal(multiEp, "Dark • S01E01");

    const leadingEp = formatMediaTitle(
      null,
      "D:/Telegram/S01E06 The Devils Plan B 2026 720p X265.mkv",
    );
    assert.equal(leadingEp, "The Devils Plan B • S01E06");
  });

  it("formats music filenames by stripping track numbers and underscores", () => {
    const formatted = formatMediaTitle(null, "D:/Music/01 - Midnight_City.flac");
    assert.equal(formatted, "Midnight City");
  });
});
