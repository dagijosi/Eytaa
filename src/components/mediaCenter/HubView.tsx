import {
  ChevronRight,
  Clock,
  Edit3,
  Film,
  Flame,
  Heart,
  History,
  Play,
  Tv,
} from "lucide-react";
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

export function HubView({
  spotlightItem,
  cardFormat,
  moviesCount,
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
  const { accentColor, accentText } = useThemeStore();
  const [spotlightThumb, setSpotlightThumb] = useResolvedPoster(
    spotlightItem?.custom_poster,
    spotlightItem?.file_path,
  );

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
      {/* HERO SPOTLIGHT BANNER */}
      {spotlightItem && (
        <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-gradient-to-r from-neutral-950 via-neutral-900/90 to-neutral-950 p-4 sm:p-6 lg:p-7 flex flex-row items-center gap-4 sm:gap-6 shadow-2xl">
          {/* Cinematic Ambient Backdrop from spotlight artwork */}
          {spotlightThumb && (
            <div className="absolute right-0 top-0 bottom-0 w-3/4 sm:w-1/2 overflow-hidden pointer-events-none opacity-20">
              <img src={spotlightThumb} alt="" className="w-full h-full object-cover blur-2xl scale-125" />
              <div className="absolute inset-0 bg-gradient-to-l from-transparent via-neutral-950/70 to-neutral-950" />
            </div>
          )}

          {/* Backdrop / Poster image */}
          <div
            className={`relative rounded-2xl overflow-hidden bg-neutral-950 shrink-0 shadow-2xl border border-white/10 group ${
              cardFormat === "widescreen"
                ? "aspect-video w-44 sm:w-56 md:w-64 lg:w-72 xl:w-80"
                : "aspect-[2/3] w-28 sm:w-36 md:w-44"
            }`}
          >
            {spotlightThumb ? (
              <>
                <img
                  src={spotlightThumb}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
                />
                <img
                  src={spotlightThumb}
                  alt={spotlightItem.title}
                  className="relative w-full h-full object-contain drop-shadow-md"
                  onError={() => setSpotlightThumb(null)}
                />
              </>
            ) : (
              <ProceduralPoster
                title={spotlightItem.series_name || spotlightItem.title}
                category={spotlightItem.category || (spotlightItem.media_type === "audio" ? "music" : "movie")}
                year={spotlightItem.year}
                aspectRatio={cardFormat === "widescreen" ? "video" : "poster"}
              />
            )}
          </div>

          {/* Spotlight details */}
          <div className="flex-1 flex flex-col justify-between space-y-3 z-10 w-full min-w-0">
            <div>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span
                  style={{ backgroundColor: accentColor, color: accentText, borderColor: accentColor }}
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current " />
                  {spotlightItem.resume_position && spotlightItem.resume_position > 10
                    ? "Resume Watching"
                    : "Featured Spotlight"}
                </span>
                {spotlightItem.series_name && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
                    TV SERIES
                  </span>
                )}
                {spotlightItem.year && (
                  <span className="text-[11px] text-neutral-500 font-mono">{spotlightItem.year}</span>
                )}
              </div>

              <h1 className="text-lg sm:text-xl md:text-2xl font-black text-white tracking-tight break-words line-clamp-2">
                {spotlightItem.series_name
                  ? `${spotlightItem.series_name}: ${spotlightItem.title}`
                  : spotlightItem.title}
              </h1>

              <p className="text-xs text-neutral-400 font-mono mt-1 break-words">
                {spotlightItem.season_number && spotlightItem.episode_number
                  ? `Season ${spotlightItem.season_number} • Episode ${spotlightItem.episode_number} • `
                  : ""}
                {formatDuration(spotlightItem.duration)} • {formatBytes(spotlightItem.file_size)}
              </p>
            </div>

            {/* Progress bar if in progress */}
            {spotlightItem.resume_position && spotlightItem.resume_position > 10 && spotlightItem.duration ? (
              <div className="space-y-1 max-w-md">
                <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400">
                  <span>{Math.round((spotlightItem.resume_position / spotlightItem.duration) * 100)}% watched</span>
                  <span>{formatDuration(spotlightItem.duration - spotlightItem.resume_position)} left</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${Math.min(100, (spotlightItem.resume_position / spotlightItem.duration) * 100)}%`,
                      backgroundColor: accentColor,
                    }}
                    className="h-full rounded-full transition-all"
                  />
                </div>
              </div>
            ) : null}

            {/* Play actions */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <button
                onClick={() => handlePlayMediaWithAutoQueue(spotlightItem)}
                style={{ backgroundColor: accentColor, color: accentText }}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs transition hover:brightness-110 active:scale-95 cursor-pointer shadow-lg shrink-0"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {spotlightItem.resume_position && spotlightItem.resume_position > 10
                    ? "Resume Playing"
                    : "Play Now"}
                </span>
              </button>

              <button
                onClick={() => handleQueueItem(spotlightItem.file_path)}
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition cursor-pointer shrink-0"
              >
                Add to Queue
              </button>

              <button
                onClick={() => setEditingItem(spotlightItem)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-400 hover:text-white transition cursor-pointer shrink-0"
                title="Edit Details"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Interactive Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => {
            setWatchFilter("all");
            setActiveTab("movies");
          }}
          className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-white/15 transition flex flex-col justify-between text-left group cursor-pointer shadow-sm hover:shadow-md"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-mono uppercase tracking-wider">Movies</span>
            <Film className="w-4 h-4 text-neutral-500 group-hover:text-white transition" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{moviesCount}</span>
              <span className="text-xs text-neutral-500 font-mono">
                titles ({Math.round(totalDurationSeconds / 3600)}h)
              </span>
            </div>
            <span className="text-[10px] text-neutral-500 group-hover:text-neutral-300 font-mono transition">
              Browse →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("series")}
          className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-white/15 transition flex flex-col justify-between text-left group cursor-pointer shadow-sm hover:shadow-md"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-mono uppercase tracking-wider">TV Series</span>
            <Tv className="w-4 h-4 text-neutral-500 group-hover:text-white transition" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{seriesCount}</span>
              <span className="text-xs text-neutral-500 font-mono">shows</span>
            </div>
            <span className="text-[10px] text-neutral-500 group-hover:text-neutral-300 font-mono transition">
              Browse →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setWatchFilter("in_progress");
            setActiveTab("movies");
          }}
          className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-white/15 transition flex flex-col justify-between text-left group cursor-pointer shadow-sm hover:shadow-md"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-mono uppercase tracking-wider">In Progress</span>
            <Clock className="w-4 h-4 text-neutral-500 group-hover:text-white transition" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span style={{ color: accentColor }} className="text-2xl font-black">
                {continueWatchingItems.length}
              </span>
              <span className="text-xs text-neutral-500 font-mono">active</span>
            </div>
            <span className="text-[10px] text-neutral-500 group-hover:text-neutral-300 font-mono transition">
              Resume →
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("favorites")}
          className="p-4 rounded-2xl bg-white/[0.03] hover:bg-white/[0.07] border border-white/5 hover:border-white/15 transition flex flex-col justify-between text-left group cursor-pointer shadow-sm hover:shadow-md"
        >
          <div className="flex items-center justify-between text-neutral-400">
            <span className="text-[11px] font-mono uppercase tracking-wider">Favorites</span>
            <Heart className="w-4 h-4 text-rose-400/80 group-hover:text-rose-400 transition" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">{favoritesCount}</span>
              <span className="text-xs text-neutral-500 font-mono">saved</span>
            </div>
            <span className="text-[10px] text-neutral-500 group-hover:text-neutral-300 font-mono transition">
              View →
            </span>
          </div>
        </button>
      </div>

      {/* UP NEXT / NEXT EPISODE ROW */}
      {nextUpEpisodes.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Up Next in Your Shows</h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("series")}
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono"
            >
              <span>All Series</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {nextUpEpisodes.map(({ episode }) => (
              <MediaCard
                key={episode.file_path}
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
            ))}
          </div>
        </section>
      )}

      {/* CONTINUE WATCHING ROW */}
      {continueWatchingItems.length > 1 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" style={{ color: accentColor }} />
              <h2 className="text-sm font-bold tracking-wide uppercase">Continue Watching</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-neutral-300">
                {continueWatchingItems.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {continueWatchingItems.slice(1, 5).map((item) => (
              <MediaCard
                key={item.file_path}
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
            ))}
          </div>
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
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono"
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
                  className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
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
              className="text-xs text-neutral-400 hover:text-white transition flex items-center gap-1 font-mono"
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
