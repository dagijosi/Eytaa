import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseSubtitleContent } from "./subtitleParser.ts";

describe("subtitleParser", () => {
  it("parses SRT blocks and strips HTML tags", () => {
    const srt = `1
00:00:01,500 --> 00:00:04,000
<i>Hello</i> world!

2
00:00:05,000 --> 00:00:07,250
Second line
`;
    const cues = parseSubtitleContent(srt);
    assert.equal(cues.length, 2);
    assert.equal(cues[0].startTime, 1.5);
    assert.equal(cues[0].endTime, 4);
    assert.equal(cues[0].text, "Hello world!");
  });

  it("parses ASS Dialogue lines and strips override tags", () => {
    const ass = `[Script Info]
Title: Test
[Events]
Dialogue: 0,0:01:02.50,0:01:05.00,Default,,0,0,0,,{\\pos(320,200)}Welcome\\Nback`;
    const cues = parseSubtitleContent(ass);
    assert.equal(cues.length, 1);
    assert.equal(cues[0].startTime, 62.5);
    assert.equal(cues[0].text, "Welcome\nback");
  });
});
