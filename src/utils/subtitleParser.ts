export interface SubtitleCue {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
}

function parseTimestamp(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");
  const parts = cleaned.split(":");
  if (parts.length === 3) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    const s = Number(parts[2]);
    if (Number.isFinite(h) && Number.isFinite(m) && Number.isFinite(s)) {
      return h * 3600 + m * 60 + s;
    }
  } else if (parts.length === 2) {
    const m = Number(parts[0]);
    const s = Number(parts[1]);
    if (Number.isFinite(m) && Number.isFinite(s)) {
      return m * 60 + s;
    }
  }
  return null;
}

function stripTags(raw: string): string {
  return raw
    .replace(/\{[^}]*\}/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\\N/g, "\n")
    .replace(/\r/g, "")
    .trim();
}

/**
 * Parses SRT, WebVTT, or ASS/SSA subtitle content into time-indexed cues.
 */
export function parseSubtitleContent(content: string): SubtitleCue[] {
  const normalized = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  if (/^\[Script Info\]/im.test(normalized) || /^Dialogue:/im.test(normalized)) {
    return parseAss(normalized);
  }
  return parseSrtOrVtt(normalized);
}

function parseSrtOrVtt(content: string): SubtitleCue[] {
  const blocks = content.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];
  let idx = 0;

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trimEnd())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (lines[0].startsWith("WEBVTT") || lines[0].startsWith("NOTE")) continue;

    const timeLineIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRaw] = lines[timeLineIdx].split("-->");
    const startTime = parseTimestamp(startRaw);
    const endTime = parseTimestamp((endRaw || "").trim().split(/\s+/)[0]);
    if (startTime === null || endTime === null) continue;

    const text = stripTags(lines.slice(timeLineIdx + 1).join("\n"));
    if (!text) continue;

    cues.push({
      id: idx++,
      startTime,
      endTime,
      text,
    });
  }

  return cues;
}

function parseAss(content: string): SubtitleCue[] {
  const cues: SubtitleCue[] = [];
  let idx = 0;
  for (const line of content.split("\n")) {
    if (!line.startsWith("Dialogue:")) continue;
    const payload = line.slice("Dialogue:".length).trim();
    // Standard ASS Dialogue has 9 commas before Text
    const parts = payload.split(",");
    if (parts.length < 10) continue;
    const startTime = parseTimestamp(parts[1]);
    const endTime = parseTimestamp(parts[2]);
    if (startTime === null || endTime === null) continue;
    const text = stripTags(parts.slice(9).join(","));
    if (!text) continue;
    cues.push({ id: idx++, startTime, endTime, text });
  }
  return cues;
}
