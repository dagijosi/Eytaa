import type { ChapterInfo } from "../services/player/types.ts";

export interface SkippableChapter {
  index: number;
  type: "intro" | "credits";
  label: string;
  title: string;
  startTime: number;
  targetTime: number;
}

const INTRO_PATTERN = /\b(intro|opening|op|recap|previously)\b/i;
const CREDITS_PATTERN = /\b(credits|ending|ed|outro|end\s*credits)\b/i;

const MIN_SKIP_DURATION_SEC = 5;
const MAX_SKIP_DURATION_SEC = 240;

/**
 * Inspects media chapters and returns an active skippable Intro/Recap or Credits
 * segment for the current playback timestamp, if one applies.
 */
export function findSkippableChapter(
  chapters: ChapterInfo[],
  currentTime: number,
  duration: number,
): SkippableChapter | null {
  if (!chapters || chapters.length === 0 || duration <= 0) return null;

  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const next = chapters[i + 1];
    const startTime = ch.time;
    const endTime = next ? next.time : duration;
    const span = endTime - startTime;

    if (span < MIN_SKIP_DURATION_SEC || span > MAX_SKIP_DURATION_SEC) {
      continue;
    }

    if (currentTime < startTime || currentTime >= endTime - 1.5) {
      continue;
    }

    if (INTRO_PATTERN.test(ch.title)) {
      return {
        index: ch.index,
        type: "intro",
        label: "Skip Intro",
        title: ch.title,
        startTime,
        targetTime: Math.min(endTime, duration),
      };
    }

    if (CREDITS_PATTERN.test(ch.title)) {
      return {
        index: ch.index,
        type: "credits",
        label: "Skip Credits",
        title: ch.title,
        startTime,
        targetTime: Math.min(endTime, duration),
      };
    }
  }

  return null;
}
