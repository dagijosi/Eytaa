import { RefObject } from "react";
import {
  ArrowLeft,
  ArrowUpDown,
  CheckCircle2,
  Disc3,
  Edit3,
  Music,
  Play,
} from "lucide-react";
import { LibraryItem } from "../../services/library/libraryService";
import { useThemeStore } from "../../stores/themeStore";
import { MusicArtistGroup } from "../../utils/musicGrouping";
import { SelectDropdown } from "../common/SelectDropdown";
import { MediaCard } from "./MediaCard";
import { VirtualizedMediaGrid, VirtualizedMediaList } from "./VirtualizedMediaGrid";
import {
  MEDIA_SORT_OPTIONS,
  SortOption,
  WatchFilter,
  formatBytes,
  formatDuration,
} from "./mediaCenterUtils";

export interface MusicViewProps {
  scrollRef: RefObject<HTMLDivElement | null>;
  musicGroupMode: "artists" | "tracks";
  setMusicGroupMode: (mode: "artists" | "tracks") => void;
  inspectingArtist: MusicArtistGroup | null;
  setInspectingArtistKey: (key: string | null) => void;
  musicArtists: MusicArtistGroup[];
  filteredMusic: LibraryItem[];
  watchFilter: WatchFilter;
  setWatchFilter: (filter: WatchFilter) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  viewMode: "grid" | "list";
  cardFormat: "poster" | "widescreen";
  onPlayItem: (filePath: string) => void;
  onPlayTracks: (tracks: LibraryItem[]) => void;
  onQueueItem: (filePath: string) => void;
  onEditItem: (item: LibraryItem) => void;
  onDeleteItem: (item: LibraryItem) => void;
  onToggleFavorite: (filePath: string) => void;
  onToggleWatched: (filePath: string, currentWatched: boolean) => void;
  onOpenContextMenu: (item: LibraryItem, x: number, y: number) => void;
}

export function MusicView({
  scrollRef,
  musicGroupMode,
  setMusicGroupMode,
  inspectingArtist,
  setInspectingArtistKey,
  musicArtists,
  filteredMusic,
  watchFilter,
  setWatchFilter,
  sortBy,
  setSortBy,
  viewMode,
  cardFormat,
  onPlayItem,
  onPlayTracks,
  onQueueItem,
  onEditItem,
  onDeleteItem,
  onToggleFavorite,
  onToggleWatched,
  onOpenContextMenu,
}: MusicViewProps) {
  const { accentColor, accentText } = useThemeStore();

  return (
    <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-4 space-y-4 relative">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-white/5">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-white/5 border border-white/10">
            {(
              [
                { id: "artists", label: "Artists & Albums" },
                { id: "tracks", label: "All Tracks" },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  setMusicGroupMode(mode.id);
                  setInspectingArtistKey(null);
                }}
                style={
                  musicGroupMode === mode.id
                    ? { backgroundColor: accentColor, color: accentText }
                    : undefined
                }
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  musicGroupMode === mode.id ? "shadow-sm" : "text-neutral-400 hover:text-white"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {[
            { id: "all", label: "All" },
            { id: "unwatched", label: "Unplayed" },
            { id: "watched", label: "Played" },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setWatchFilter(f.id as WatchFilter)}
              style={
                watchFilter === f.id
                  ? { backgroundColor: accentColor, borderColor: accentColor, color: accentText }
                  : {}
              }
              className={`px-3 py-1 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                watchFilter === f.id
                  ? "shadow-sm font-bold"
                  : "bg-white/5 border-transparent text-neutral-400 hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <SelectDropdown<SortOption>
          value={sortBy}
          onChange={setSortBy}
          options={MEDIA_SORT_OPTIONS}
          label="Sort by:"
          icon={<ArrowUpDown className="w-3.5 h-3.5" />}
          menuHeader="Sort Music By"
          width="w-56"
        />
      </div>

      {filteredMusic.length === 0 ? (
        <div className="py-20 flex flex-col items-center justify-center text-center space-y-2">
          <Music className="w-10 h-10 text-neutral-600" />
          <p className="text-sm font-bold text-neutral-300">No music found</p>
          <p className="text-xs text-neutral-500">
            Add a folder containing audio files (mp3, flac, wav, m4a) to see them here.
          </p>
        </div>
      ) : musicGroupMode === "artists" && inspectingArtist ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setInspectingArtistKey(null)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-200 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Artists</span>
              </button>
              <div>
                <h3 className="text-lg font-bold text-white">{inspectingArtist.artist}</h3>
                <p className="text-xs text-neutral-400">
                  {inspectingArtist.albums.length} album(s) • {inspectingArtist.tracks.length} track(s)
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onPlayTracks(inspectingArtist.tracks)}
              style={{ backgroundColor: accentColor, color: accentText }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold hover:brightness-110 transition cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play All</span>
            </button>
          </div>

          {inspectingArtist.albums.map((alb) => (
            <div
              key={alb.album}
              className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2">
                  <Disc3 className="w-4 h-4" style={{ color: accentColor }} />
                  <span className="text-sm font-bold text-white">{alb.album}</span>
                  <span className="text-xs text-neutral-500 font-mono">
                    ({alb.tracks.length} tracks)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onPlayTracks(alb.tracks)}
                  className="text-xs font-semibold text-neutral-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition cursor-pointer"
                >
                  Play Album
                </button>
              </div>
              <div className="divide-y divide-white/5">
                {alb.tracks.map((track, idx) => (
                  <div
                    key={track.file_path}
                    onClick={() => onPlayItem(track.file_path)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      onOpenContextMenu(track, e.clientX, e.clientY);
                    }}
                    className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-white/5 cursor-pointer transition group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-mono text-neutral-500 w-5 text-right shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-medium text-neutral-200 group-hover:text-white truncate">
                        {track.title}
                      </span>
                    </div>
                    <span className="text-xs font-mono text-neutral-500 shrink-0">
                      {track.duration ? formatDuration(track.duration) : "--:--"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : musicGroupMode === "artists" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {musicArtists.map((artist) => (
            <button
              key={artist.key}
              type="button"
              onClick={() => setInspectingArtistKey(artist.key)}
              className="group text-left rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-white/20 p-4 transition flex flex-col gap-3 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center border border-white/10 bg-neutral-900"
                  style={{ color: accentColor }}
                >
                  <Disc3 className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-neutral-300">
                  {artist.albums.length} album{artist.albums.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate group-hover:brightness-110">
                  {artist.artist}
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  {artist.tracks.length} track{artist.tracks.length === 1 ? "" : "s"} •{" "}
                  {formatDuration(artist.totalDuration)}
                </p>
              </div>
            </button>
          ))}
        </div>
      ) : viewMode === "grid" ? (
        <VirtualizedMediaGrid
          items={filteredMusic}
          scrollRef={scrollRef}
          getKey={(track) => track.file_path}
          cardFormat={cardFormat}
          rowEstimate={180}
          renderItem={(track) => (
            <MediaCard
              item={track}
              viewFormat={cardFormat}
              onPlay={() => onPlayItem(track.file_path)}
              onQueue={onQueueItem}
              onEdit={onEditItem}
              onDelete={onDeleteItem}
              onToggleFavorite={onToggleFavorite}
              onToggleWatched={onToggleWatched}
              onContextMenu={onOpenContextMenu}
            />
          )}
        />
      ) : (
        <VirtualizedMediaList
          items={filteredMusic}
          scrollRef={scrollRef}
          getKey={(track) => track.file_path}
          rowHeight={64}
          renderItem={(track) => (
            <div
              onClick={() => onPlayItem(track.file_path)}
              onContextMenu={(e) => {
                e.preventDefault();
                onOpenContextMenu(track, e.clientX, e.clientY);
              }}
              className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition cursor-pointer group border-b border-white/5 last:border-b-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-neutral-400 shrink-0">
                  <Music className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white truncate">{track.title}</h4>
                  <p className="text-[11px] text-neutral-500 font-mono truncate max-w-md">
                    {track.file_name} • {formatDuration(track.duration)} • {formatBytes(track.file_size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {track.is_watched && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditItem(track);
                  }}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}
