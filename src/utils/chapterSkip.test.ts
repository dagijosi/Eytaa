import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findSkippableChapter } from "./chapterSkip.ts";

describe("chapterSkip", () => {
  const chapters = [
    { index: 0, title: "Prologue", time: 0 },
    { index: 1, title: "Opening", time: 60 },
    { index: 2, title: "Episode Part A", time: 150 },
    { index: 3, title: "Ending Credits", time: 1320 },
  ];

  it("detects an active Opening/Intro chapter and targets the next chapter", () => {
    const hit = findSkippableChapter(chapters, 75, 1410);
    assert.ok(hit);
    assert.equal(hit.type, "intro");
    assert.equal(hit.label, "Skip Intro");
    assert.equal(hit.targetTime, 150);
  });

  it("detects Ending Credits near the end of an episode", () => {
    const hit = findSkippableChapter(chapters, 1330, 1410);
    assert.ok(hit);
    assert.equal(hit.type, "credits");
    assert.equal(hit.label, "Skip Credits");
    assert.equal(hit.targetTime, 1410);
  });

  it("returns null during main episode content", () => {
    assert.equal(findSkippableChapter(chapters, 300, 1410), null);
  });
});
