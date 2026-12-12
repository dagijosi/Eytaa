import { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Film,
  Flame,
  FolderHeart,
  FolderPlus,
  Heart,
  History,
  Music,
  Play,
  Shuffle,
  SlidersHorizontal,
  Tv,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { FavoriteItem, LibraryItem } from "../../services/library/libraryService";
import { useThemeStore } from "../../stores/themeStore";
import { useResolvedPoster } from "../../hooks/useResolvedPoster";
import { SelectDropdown } from "../common/SelectDropdown";
import { MediaCard } from "./MediaCard";
import { ProceduralPoster } from "./ProceduralPoster";
import { SeriesCard } from "./SeriesCard";
import {
  MediaCenterTab,
  RECENT_LIMIT_OPTIONS,
  SeriesGroupItem,
  WatchFilter,
  formatBytes,
  formatDuration,
  formatRelativeTime,
} from "./mediaCenterUtils";

export interface HubViewProps {
  spotlightItem: LibraryItem | null;
  cardFormat: "poster" | "widescreen";
  moviesCount: number;
  musicCount?: number;
  totalDurationSeconds: number;
  seriesCount: number;
  continueWatchingItems: LibraryItem[];
  favoritesCount: number;
  nextUpEpisodes: { seriesName: string; episode: LibraryItem }[];
  seriesGroups: SeriesGroupItem[];
  recentlyAddedFiltered: LibraryItem[];
  recentFilter: "all" | "movie" | "series" | "audio";
  setRecentFilter: (filter: "all" | "movie" | "series" | "audio") => void;
  recentLimit: number;
  setRecentLimit: (limit: number) => void;
  items: LibraryItem[];
  favorites: FavoriteItem[];
  collectionsList?: Array<{ id: number; name: string }>;
  onAddFolder?: () => void;
  setActiveTab: (tab: MediaCenterTab) => void;
  setWatchFilter: (filter: WatchFilter) => void;
  setInspectingSeriesName: (name: string | null) => void;
  setEditingItem: (item: LibraryItem | null) => void;
  setEditingSeriesInfo: (
    info: { seriesName: string; sampleItem: LibraryItem; episodesCount: number } | null,
  ) => void;
  setDeletingItem: (item: LibraryItem | null) => void;
  handlePlayMediaWithAutoQueue: (item: LibraryItem) => void;
  handleQueueItem: (filePath: string) => void;
  handleToggleFavorite: (filePath: string) => void;
  handleToggleWatched: (filePath: string, currentWatched: boolean) => void;
  handleOpenContextMenu: (item: LibraryItem, x: number, y: number) => void;
  handlePickSeriesCover: (group: SeriesGroupItem) => void;
}

type DiscoveryMode = "all" | "unwatched" | "short" | "audio";

function HorizontalRail({
  children,
  railRef,
}: {
  children: React.ReactNode;
  railRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={railRef}
      className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth"
    >
      {children}
    </div>
  );
}

export function HubView({
  spotlightItem,
  cardFormat,
  moviesCount,
  musicCount = 0,
  totalDurationSeconds,
  seriesCount,
  continueWatchingItems,
  favoritesCount,
  nextUpEpisodes,
  seriesGroups,
  recentlyAddedFiltered,
  recentFilter,
  setRecentFilter,
  recentLimit,
  setRecentLimit,
  items,
  collectionsList = [],
  onAddFolder,
  setActiveTab,
  setWatchFilter,
  setInspectingSeriesName,
  setEditingItem,
  setEditingSeriesInfo,
  setDeletingItem,
  handlePlayMediaWithAutoQueue,
  handleQueueItem,
  handleToggleFavorite,
  handleToggleWatched,
  handleOpenContextMenu,
  handlePickSeriesCover,
}: HubViewProps) {
  const { accentColor, accentGlow, accentText, ecoBlur } = useThemeStore();

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>("all");

  const upNextRailRef = useRef<HTMLDivElement>(null);
  const continueRailRef = useRef<HTMLDivElement>(null);

  const scrollRail = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    if (!ref.current) return;
    ref.current.scrollBy({ left: dir * 420, behavior: "smooth" });
  };

  // Build deduplicated spotlight carousel candidates (max 6)
  const spotlightCandidates = useMemo(() => {
    const seen = new Set<string>();
    const list: LibraryItem[] = [];
    const push = (it?: LibraryItem | null) => {
      if (!it || seen.has(it.file_path)) return;
      seen.add(it.file_path);
      list.push(it);
    };

    push(spotlightItem);
    continueWatchingItems.slice(0, 3).forEach(push);
    nextUpEpisodes.slice(0, 2).forEach((e) => push(e.episode));
    items.filter((i) => !i.is_watched && i.media_type !== "audio").slice(0, 4).forEach(push);
    items.filter((i) => i.is_favorite).slice(0, 2).forEach(push);
    return list.slice(0, 6);
  }, [spotlightItem, continueWatchingItems, nextUpEpisodes, items]);

  const activeSpotlight =
    spotlightCandidates.length > 0
      ? spotlightCandidates[spotlightIdx % spotlightCandidates.length]
      : null;

  const [spotlightThumb, setSpotlightThumb] = useResolvedPoster(
    activeSpotlight?.custom_poster,
    activeSpotlight?.file_path,
  );

  // Quick discovery picks based on active chip
  const discoveryItems = useMemo(() => {
    if (discoveryMode === "all") return [];
    if (discoveryMode === "unwatched") {
      return items.filter((i) => !i.is_watched && i.media_type !== "audio").slice(0, 6);
    }
    if (discoveryMode === "short") {
      return items
        .filter((i) => i.media_type !== "audio" && (i.duration ?? 0) > 0 && (i.duration ?? 0) <= 45 * 60 && !i.is_watched)
        .slice(0, 6);
    }
    return items.filter((i) => i.media_type === "audio").slice(0, 6);
  }, [discoveryMode, items]);

  const unwatchedMoviesCount = useMemo(
    () => items.filter((i) => i.media_type !== "audio" && !i.series_name && !i.is_watched).length,
    [items],
  );

  const handleSurpriseMe = () => {
    const pool = items.filter((i) => !i.is_watched && i.media_type !== "audio");
    const fallback = items.filter((i) => i.media_type !== "audio");
    const source = pool.length > 0 ? pool : fallback.length > 0 ? fallback : items;
    if (source.length === 0) return;
    const pick = source[Math.floor(Math.random() * source.length)];
    handlePlayMediaWithAutoQueue(pick);
  };

  // Empty Library Onboarding State
  if (items.length === 0) {
    return (
      <div className="flex-1 overflow-y-auto px-6 py-10 flex items-center justify-center">
        <div className="ui-card max-w-md w-full p-8 text-center space-y-4">
          <div
            style={{ backgroundColor: `${accentColor}20`, color: accentColor }}
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center border border-white/10"
          >
            <Film className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">Your Media Hub is Ready</h2>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Add a movies, TV shows, or music folder to populate your spotlight, resume queue, and smart shelves.
            </p>
          </div>
          {onAddFolder && (
            <button
              type="button"
              onClick={onAddFolder}
              style={{ backgroundColor: accentColor, color: accentText }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold ui-press cursor-pointer shadow-lg hover:brightness-110"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Add Media Folder</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
      {/* HERO SPOTLIGHT CAROUSEL */}
      {activeSpotlight && (
        <div
          style={{ borderRadius: "var(--ui-radius)" }}
          className="relative overflow-hidden border border-white/10 bg-gradient-to-r from-neutral-950 via-neutral-900/90 to-neutral-950 p-4 sm:p-6 lg:p-7 flex flex-row items-center gap-4 sm:gap-6 shadow-2xl"
        >
          {/* Eco-Blur Safe Ambient Backdrop */}
          {spotlightThumb && !ecoBlur && (
            <div className="absolute right-0 top-0 bottom-0 w-3/4 sm:w-1/2 overflow-hidden pointer-events-none opacity-20">
              <img src={spotlightThumb} alt="" className="w-full h-full object-cover blur-2xl scale-125" />
              <div className="absolute inset-0 bg-gradient-to-l from-transparent via-neutral-950/70 to-neutral-950" />
            </div>
          )}

          {/* Poster / Frame */}
          <div
            className={`relative rounded-2xl overflow-hidden bg-neutral-950 shrink-0 shadow-2xl border border-white/10 ${
              cardFormat === "widescreen"
                ? "aspect-video w-44 sm:w-56 md:w-64 lg:w-72 xl:w-80"
                : "aspect-[2/3] w-28 sm:w-36 md:w-44"
            }`}
          >
            {spotlightThumb ? (
              <>
                {!ecoBlur && (
                  <img
                    src={spotlightThumb}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
                  />
                )}
                <img
                  src={spotlightThumb}
                  alt={activeSpotlight.title}
                  className="relative w-full h-full object-contain drop-shadow-md"
                  onError={() => setSpotlightThumb(null)}
                />
              </>
            ) : (
              <ProceduralPoster
                title={activeSpotlight.series_name || activeSpotlight.title}
                category={activeSpotlight.category || (activeSpotlight.media_type === "audio" ? "music" : "movie")}
                year={activeSpotlight.year}
                aspectRatio={cardFormat === "widescreen" ? "video" : "poster"}
              />
            )}
          </div>

          {/* Spotlight Details */}
          <div className="flex-1 flex flex-col justify-between space-y-3 z-10 w-full min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSpotlight.file_path}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-2"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      style={{ backgroundColor: accentColor, color: accentText, borderColor: accentColor }}
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      {activeSpotlight.resume_position && activeSpotlight.resume_position > 10
                        ? "Resume Watching"
                        : "Featured Spotlight"}
                    </span>
                    {activeSpotlight.series_name && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
                        TV SERIES
                      </span>
                    )}
                    {activeSpotlight.year && (
                      <span className="text-[11px] text-neutral-400 font-mono">{activeSpotlight.year}</span>
                    )}
                  </div>

                  {/* Carousel Controls */}
                  {spotlightCandidates.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSpotlightIdx((i) => (i - 1 + spotlightCandidates.length) % spotlightCandidates.length)
                        }
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-neutral-300 hover:text-white ui-press cursor-pointer"
                        title="Previous spotlight"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-neutral-400 px-1 tabular-nums">
                        {(spotlightIdx % spotlightCandidates.length) + 1}/{spotlightCandidates.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSpotlightIdx((i) => (i + 1) % spotlightCandidates.length)}
                        className="p-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-neutral-300 hover:text-white ui-press cursor-pointer"
                        title="Next spotlight"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <h1 className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tight break-words line-clamp-2">
                  {activeSpotlight.series_name
                    ? `${activeSpotlight.series_name}: ${activeSpotlight.title}`
                    : activeSpotlight.title}
                </h1>

                <p className="text-xs text-neutral-400 font-mono break-words">
                  {activeSpotlight.season_number && activeSpotlight.episode_number
                    ? `Season ${activeSpotlight.season_number} • Episode ${activeSpotlight.episode_number} • `
                    : ""}
                  {formatDuration(activeSpotlight.duration)} • {formatBytes(activeSpotlight.file_size)}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Progress bar if in progress */}
            {activeSpotlight.resume_position && activeSpotlight.resume_position > 10 && activeSpotlight.duration ? (
              <div className="space-y-1 max-w-md">
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>{Math.round((activeSpotlight.resume_position / activeSpotlight.duration) * 100)}% watched</span>
                  <span>{formatDuration(activeSpotlight.duration - activeSpotlight.resume_position)} left</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, (activeSpotlight.resume_position / activeSpotlight.duration) * 100)}%`,
                      backgroundColor: accentColor,
                    }}
                    className="h-full rounded-full transition-all"
                  />
                </div>
              </div>
            ) : null}

            {/* Spotlight Action Bar */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handlePlayMediaWithAutoQueue(activeSpotlight)}
                style={{ backgroundColor: accentColor, color: accentText, boxShadow: `0 4px 16px ${accentGlow}` }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs ui-press hover:brightness-110 cursor-pointer shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {activeSpotlight.resume_position && activeSpotlight.resume_position > 10
                    ? "Resume Playing"
                    : "Play Now"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleQueueItem(activeSpotlight.file_path)}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white ui-press cursor-pointer shrink-0"
              >
                Add to Queue
              </button>

              <button
                type="button"
                onClick={() => handleToggleFavorite(activeSpotlight.file_path)}
                className={`p-2.5 rounded-xl border ui-press cursor-pointer shrink-0 ${
                  activeSpotlight.is_favorite
                    ? "bg-rose-500/20 border-rose-500/40 text-rose-300"
                    : "bg-white/5 hover:bg-white/10 border-white/10 text-neutral-400 hover:text-white"
                }`}
                title={activeSpotlight.is_favorite ? "Remove from Favorites" : "Add to Favorites"}
              >
                <Heart className={`w-4 h-4 ${activeSpotlight.is_favorite ? "fill-current" : ""}`} />
              </button>

              <button
                type="button"
                onClick={() => handleToggleWatched(activeSpotlight.file_path, Boolean(activeSpotlight.is_watched))}
                className={`p-2.5 rounded-xl border ui-press cursor-pointer shrink-0 ${
                  activeSpotlight.is_watched
                    ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                    : "bg-white/5 hover:bg-white/10 border-white/10 text-neutral-400 hover:text-white"
                }`}
                title={activeSpotlight.is_watched ? "Mark Unwatched" : "Mark Watched"}
              >
                <CheckCircle2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setEditingItem(activeSpotlight)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white ui-press cursor-pointer shrink-0"
                title="Edit Details"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK DISCOVERY & SURPRISE ME BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl bg-[var(--ui-card-bg)] border border-white/10 px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 px-1.5 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3 h-3 text-neutral-400" />
            <span>Discover</span>
          </span>
          {(
            [
              { id: "all", label: "Overview" },
              { id: "unwatched", label: "Unwatched" },
              { id: "short", label: "Under 45m" },
              ...(musicCount > 0 ? [{ id: "audio", label: "Music" }] : []),
            ] as Array<{ id: DiscoveryMode; label: string }>
          ).map((chip) => {
            const active = discoveryMode === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setDiscoveryMode(chip.id)}
                style={active ? { backgroundColor: accentColor, color: accentText } : undefined}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ui-press cursor-pointer whitespace-nowrap ${
                  active ? "font-bold shadow-sm" : "bg-white/[0.04] text-neutral-300 hover:text-white hover:bg-white/[0.09]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleSurpriseMe}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-xs font-semibold text-white ui-press cursor-pointer shrink-0 whitespace-nowrap"
          title="Play a random unwatched title from your library"
        >
          <Shuffle className="w-3.5 h-3.5" style={{ color: accentColor }} />
          <span>Surprise Me</span>
        </button>
      </div>

      {/* DYNAMIC DISCOVERY SHELF (when a filter chip is active) */}
      {discoveryMode !== "all" && (
        <section className="space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">
                {discoveryMode === "unwatched"
                  ? "Unwatched Picks"
                  : discoveryMode === "short"
                  ? "Quick Watch (Under 45m)"
                  : "Music & Audio"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDiscoveryMode("all")}
              className="text-xs text-neutral-400 hover:text-white font-mono cursor-pointer"
            >
              Clear Filter ✕
            </button>
          </div>

          {discoveryItems.length === 0 ? (
            <div className="ui-card py-6 text-center text-xs text-neutral-400 font-mono">
              No matching titles found for this filter.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {discoveryItems.map((item) => (
                <MediaCard
                  key={item.file_path}
                  item={item}
                  viewFormat={cardFormat}
                  onDelete={setDeletingItem}
                  onPlay={() => handlePlayMediaWithAutoQueue(item)}
                  onQueue={handleQueueItem}
                  onEdit={(it) => setEditingItem(it)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleWatched={handleToggleWatched}
                  onContextMenu={handleOpenContextMenu}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ACTIONABLE GLANCE METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setWatchFilter("all");
            setActiveTab("movies");
          }}
          className="rounded-2xl bg-[var(--ui-card-bg)] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 ui-press p-4 flex flex-col justify-between gap-2.5 text-left group cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              Movies
            </span>
            <div className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-neutral-400 group-hover:text-white transition shrink-0">
              <Film className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-black text-white tabular-nums leading-none">
              {moviesCount}
            </span>
            <span className="text-[11px] text-neutral-400 group-hover:text-white font-mono whitespace-nowrap transition">
              Browse →
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 font-mono truncate">
            {unwatchedMoviesCount} unwatched • {Math.round(totalDurationSeconds / 3600)}h total
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("series")}
          className="rounded-2xl bg-[var(--ui-card-bg)] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 ui-press p-4 flex flex-col justify-between gap-2.5 text-left group cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              TV Series
            </span>
            <div className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-neutral-400 group-hover:text-white transition shrink-0">
              <Tv className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-black text-white tabular-nums leading-none">
              {seriesCount}
            </span>
            <span className="text-[11px] text-neutral-400 group-hover:text-white font-mono whitespace-nowrap transition">
              Browse →
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 font-mono truncate">
            {nextUpEpisodes.length} episodes up next
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setWatchFilter("in_progress");
            setActiveTab("movies");
          }}
          className="rounded-2xl bg-[var(--ui-card-bg)] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 ui-press p-4 flex flex-col justify-between gap-2.5 text-left group cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              In Progress
            </span>
            <div className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-neutral-400 group-hover:text-white transition shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span style={{ color: accentColor }} className="text-2xl font-black tabular-nums leading-none">
              {continueWatchingItems.length}
            </span>
            <span className="text-[11px] text-neutral-400 group-hover:text-white font-mono whitespace-nowrap transition">
              Resume →
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 font-mono truncate">
            {continueWatchingItems.length > 0 ? "Ready to continue" : "Nothing in progress"}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab(musicCount > 0 && favoritesCount === 0 ? "music" : "favorites")}
          className="rounded-2xl bg-[var(--ui-card-bg)] hover:bg-white/[0.06] border border-white/10 hover:border-white/20 ui-press p-4 flex flex-col justify-between gap-2.5 text-left group cursor-pointer min-w-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400">
              {musicCount > 0 && favoritesCount === 0 ? "Music" : "Favorites"}
            </span>
            <div className="w-7 h-7 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center shrink-0">
              {musicCount > 0 && favoritesCount === 0 ? (
                <Music className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition" />
              ) : (
                <Heart className="w-3.5 h-3.5 text-rose-400/80 group-hover:text-rose-400 transition" />
              )}
            </div>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-black text-white tabular-nums leading-none">
              {musicCount > 0 && favoritesCount === 0 ? musicCount : favoritesCount}
            </span>
            <span className="text-[11px] text-neutral-400 group-hover:text-white font-mono whitespace-nowrap transition">
              View →
            </span>
          </div>
          <div className="text-[11px] text-neutral-400 font-mono truncate">
            {musicCount > 0 && favoritesCount === 0 ? "Audio tracks in library" : "Saved favorites"}
          </div>
        </button>
      </div>

      {/* COLLECTIONS QUICK STRIP (if user has collections) */}
      {collectionsList.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderHeart className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Your Collections</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("collections")}
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono cursor-pointer"
            >
              <span>Manage</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {collectionsList.slice(0, 8).map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => setActiveTab("collections")}
                className="rounded-xl bg-[var(--ui-card-bg)] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 ui-press px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:text-white flex items-center gap-2 cursor-pointer"
              >
                <FolderHeart className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />
                <span>{col.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* UP NEXT / NEXT EPISODE HORIZONTAL RAIL */}
      {nextUpEpisodes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Up Next in Your Shows</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollRail(upNextRailRef, -1)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white ui-press cursor-pointer"
                title="Scroll left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(upNextRailRef, 1)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white ui-press cursor-pointer"
                title="Scroll right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("series")}
                className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono ml-1 cursor-pointer"
              >
                <span>All Series</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <HorizontalRail railRef={upNextRailRef}>
            {nextUpEpisodes.map(({ episode }) => (
              <div key={episode.file_path} className="w-64 sm:w-72 shrink-0 snap-start">
                <MediaCard
                  item={episode}
                  viewFormat="widescreen"
                  badge="UP NEXT"
                  onPlay={() => handlePlayMediaWithAutoQueue(episode)}
                  onQueue={handleQueueItem}
                  onEdit={(it) => setEditingItem(it)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleWatched={handleToggleWatched}
                  onContextMenu={handleOpenContextMenu}
                />
              </div>
            ))}
          </HorizontalRail>
        </section>
      )}

      {/* CONTINUE WATCHING HORIZONTAL RAIL */}
      {continueWatchingItems.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Continue Watching</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
                {continueWatchingItems.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollRail(continueRailRef, -1)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white ui-press cursor-pointer"
                title="Scroll left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(continueRailRef, 1)}
                className="p-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white ui-press cursor-pointer"
                title="Scroll right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setWatchFilter("in_progress");
                  setActiveTab("movies");
                }}
                className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono ml-1 cursor-pointer"
              >
                <span>View All</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <HorizontalRail railRef={continueRailRef}>
            {continueWatchingItems.map((item) => (
              <div key={item.file_path} className="w-64 sm:w-72 shrink-0 snap-start">
                <MediaCard
                  item={item}
                  viewFormat="widescreen"
                  onDelete={setDeletingItem}
                  badge="RESUME"
                  onPlay={() => handlePlayMediaWithAutoQueue(item)}
                  onQueue={handleQueueItem}
                  onEdit={(it) => setEditingItem(it)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleWatched={handleToggleWatched}
                  onContextMenu={handleOpenContextMenu}
                />
              </div>
            ))}
          </HorizontalRail>
        </section>
      )}

      {/* TV SERIES ROW ON HUB */}
      {seriesGroups.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Your TV Series</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
                {seriesCount}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("series")}
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono cursor-pointer"
            >
              <span>View All Shows</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className={`grid gap-4 ${
              cardFormat === "widescreen"
                ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
            }`}
          >
            {seriesGroups.slice(0, 5).map((group) => (
              <SeriesCard
                key={group.seriesKey || group.seriesName}
                group={group}
                viewFormat={cardFormat}
                onClick={() => setInspectingSeriesName(group.seriesName)}
                onCoverChange={handlePickSeriesCover}
                onEdit={() => {
                  setEditingSeriesInfo({
                    seriesName: group.seriesName,
                    sampleItem: group.sampleItem,
                    episodesCount: group.episodesCount,
                  });
                  setEditingItem(group.sampleItem);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* RECENTLY ADDED SHELF */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-1 border-b border-white/5">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4" style={{ color: accentColor }} />
            <h2 className="text-sm font-bold tracking-wide uppercase">Recently Added to Library</h2>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
              {recentlyAddedFiltered.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white/5 rounded-xl p-0.5 border border-white/5 text-[11px]">
              {[
                { id: "all", label: "All" },
                { id: "movie", label: "Movies" },
                { id: "series", label: "Episodes" },
                { id: "audio", label: "Music" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setRecentFilter(f.id as "all" | "movie" | "series" | "audio")}
                  style={recentFilter === f.id ? { backgroundColor: accentColor, color: accentText } : {}}
                  className={`px-2.5 py-1 rounded-lg font-semibold ui-press cursor-pointer ${
                    recentFilter === f.id ? "shadow-sm font-bold" : "text-neutral-400 hover:text-white"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <SelectDropdown<number>
              value={recentLimit}
              onChange={setRecentLimit}
              options={RECENT_LIMIT_OPTIONS}
              size="xs"
              width="w-40"
            />
          </div>
        </div>

        {recentlyAddedFiltered.length === 0 ? (
          <div className="py-8 text-center text-xs text-neutral-500 font-mono">
            No recently added items found in this category.
          </div>
        ) : (
          <div
            className={`grid gap-3.5 ${
              cardFormat === "widescreen"
                ? "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
            }`}
          >
            {recentlyAddedFiltered.map((item) => (
              <MediaCard
                key={item.file_path}
                item={item}
                viewFormat={cardFormat}
                onDelete={setDeletingItem}
                badge={formatRelativeTime(item.added_at)}
                onPlay={() => handlePlayMediaWithAutoQueue(item)}
                onQueue={handleQueueItem}
                onEdit={(it) => setEditingItem(it)}
                onToggleFavorite={handleToggleFavorite}
                onToggleWatched={handleToggleWatched}
                onContextMenu={handleOpenContextMenu}
              />
            ))}
          </div>
        )}
      </section>

      {/* TOP FAVORITES ON HUB */}
      {items.some((i) => i.is_favorite) && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-400" />
              <h2 className="text-sm font-bold tracking-wide uppercase">Your Favorites</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("favorites")}
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono cursor-pointer"
            >
              <span>View All Favorites</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {items
              .filter((i) => i.is_favorite)
              .slice(0, 6)
              .map((item) => (
                <MediaCard
                  key={item.file_path}
                  item={item}
                  viewFormat="poster"
                  onDelete={setDeletingItem}
                  onPlay={() => handlePlayMediaWithAutoQueue(item)}
                  onQueue={handleQueueItem}
                  onEdit={(it) => setEditingItem(it)}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleWatched={handleToggleWatched}
                  onContextMenu={handleOpenContextMenu}
                />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
