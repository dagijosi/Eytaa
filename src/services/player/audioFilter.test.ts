import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildEqualizerFilter,
  composeAudioFilter,
  NIGHT_MODE_AUDIO_FILTER,
  EQ_PRESETS,
} from "./audioFilter.ts";

describe("audioFilter", () => {
  it("returns null when all EQ gains are zero", () => {
    assert.equal(buildEqualizerFilter([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), null);
    assert.equal(buildEqualizerFilter([]), null);
    assert.equal(buildEqualizerFilter(undefined), null);
  });

  it("clamps EQ gains to [-12, 12] and builds lavfi filter", () => {
    const filter = buildEqualizerFilter([20, -20, 0]);
    assert.equal(filter, "lavfi=[equalizer=f=31:t=q:w=1.4:g=12,equalizer=f=62:t=q:w=1.4:g=-12]");
  });

  it("composes base filter, EQ preset, and Night Mode without duplication", () => {
    const cinema = EQ_PRESETS.find((p) => p.id === "cinema")!;
    const result = composeAudioFilter("lavfi=[loudnorm=I=-16],dynaudnorm=old", true, cinema.gains);
    assert.ok(result.includes("lavfi=[loudnorm=I=-16]"));
    assert.ok(!result.includes("dynaudnorm=old"));
    assert.ok(result.includes(NIGHT_MODE_AUDIO_FILTER));
    assert.ok(result.includes("equalizer=f=31:t=q:w=1.4:g=4"));
  });
});
