import { LibraryItem } from "../../services/library/libraryService";
import { SelectDropdownOption } from "../common/SelectDropdown";

export type MediaCenterTab =
  | "hub"
  | "movies"
  | "series"
  | "music"
  | "collections"
  | "all"
  | "favorites"
  | "duplicates"
  | "reports"
  | "folders";

export type WatchFilter = "all" | "in_progress" | "unwatched" | "watched";
export type ResolutionFilter = "all" | "4k" | "1080p" | "720p" | "sd";
export type SortOption = "recent" | "title" | "year" | "duration" | "size";

export interface SeriesGroupItem {
  seriesKey: string;
  seriesName: string;
  sampleItem: LibraryItem;
  poster?: string;
  seasonsCount: number;
  episodesCount: number;
  watchedCount: number;
  progressPercent: number;
}

export const MEDIA_SORT_OPTIONS: SelectDropdownOption<SortOption>[] = [
  { value: "recent", label: "Recently Added", desc: "Newest items added to library first" },
  { value: "title", label: "Title (A – Z)", desc: "Alphabetical by title" },
  { value: "year", label: "Release Year", desc: "Newest release year first" },
  { value: "duration", label: "Duration", desc: "Longest playback runtime first" },
  { value: "size", label: "File Size", desc: "Largest files first (helpful for freeing space)" },
];

export const RECENT_LIMIT_OPTIONS: SelectDropdownOption<number>[] = [
  { value: 6, label: "Show 6 items", shortLabel: "Show 6" },
  { value: 12, label: "Show 12 items", shortLabel: "Show 12" },
  { value: 24, label: "Show 24 items", shortLabel: "Show 24" },
  { value: 48, label: "Show 48 items", shortLabel: "Show 48" },
];

export function formatDuration(seconds?: number): string {
  if (!seconds || isNaN(seconds) || seconds <= 0) return "--:--";
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function formatRelativeTime(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (isNaN(diffMs)) return undefined;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return "JUST IN";
    if (diffHours < 24) return `${diffHours}H AGO`;
    if (diffDays === 1) return "YESTERDAY";
    if (diffDays < 7) return `${diffDays}D AGO`;
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
  } catch {
    return undefined;
  }
}
