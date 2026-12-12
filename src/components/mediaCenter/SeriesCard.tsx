import { useState, useEffect, useRef } from "react";
import { CheckCircle2, ChevronRight, Edit3, Camera, Layers, Trash2 } from "lucide-react";
import { useThemeStore } from "../../stores/themeStore";
import { LibraryItem } from "../../services/library/libraryService";
import { useResolvedPoster } from "../../hooks/useResolvedPoster";
import { ProceduralPoster } from "./ProceduralPoster";
import { SeriesGroupItem } from "./mediaCenterUtils";

export interface SeriesCardProps {
  group: SeriesGroupItem;
  onClick: () => void;
  onCoverChange?: (group: SeriesGroupItem) => void;
  onEdit?: (group: SeriesGroupItem) => void;
  onDelete?: (item: LibraryItem) => void;
  onContextMenu?: (item: LibraryItem, x: number, y: number) => void;
  viewFormat?: "poster" | "widescreen";
}

export function SeriesCard({
  group,
  onClick,
  onCoverChange,
  onEdit,
  onDelete,
  onContextMenu,
  viewFormat = "poster",
}: SeriesCardProps) {
  const { accentColor } = useThemeStore();
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [thumbSrc, setThumbSrc] = useResolvedPoster(
    group.poster,
    group.sampleItem.file_path,
    isVisible,
  );
  const isWidescreen = viewFormat === "widescreen";

  return (
    <div
      ref={cardRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      onContextMenu={(e) => {
        if (!onContextMenu) return;
        e.preventDefault();
        e.stopPropagation();
        onContextMenu(group.sampleItem, e.clientX, e.clientY);
      }}
      onClick={onClick}
      className="group relative flex flex-col rounded-xl bg-neutral-900/50 hover:bg-neutral-900/85 border border-white/[0.08] hover:border-white/[0.2] transition-colors duration-150 overflow-hidden cursor-pointer shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
    >
      {/* Show Poster Container */}
      <div
        className={`relative w-full overflow-hidden bg-neutral-900 ${
          isWidescreen ? "aspect-video" : "aspect-[2/3]"
        }`}
      >
        {thumbSrc ? (
          <>
            <img
              src={thumbSrc}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl opacity-45 scale-125 pointer-events-none"
            />
            <img
              src={thumbSrc}
              alt={group.seriesName}
              className="relative w-full h-full object-contain drop-shadow-md"
              loading="lazy"
              onError={() => setThumbSrc(null)}
            />
          </>
        ) : (
          <ProceduralPoster
            title={group.seriesName}
            category="series"
            year={group.sampleItem.year}
            aspectRatio={isWidescreen ? "video" : "poster"}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

        {/* Top Badges & Cover Change Buttons */}
        <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between z-10 pointer-events-none">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-black/80 text-neutral-300 border border-white/10">
            {group.seasonsCount} {group.seasonsCount === 1 ? "Season" : "Seasons"}
          </span>
          <div className="flex items-center gap-1">
            {group.watchedCount === group.episodesCount && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-950/90 text-emerald-400 border border-emerald-500/40">
                <CheckCircle2 className="w-3 h-3" />
              </span>
            )}
            {onCoverChange && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCoverChange(group);
                }}
                className="pointer-events-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1.5 rounded-lg bg-black/85 hover:bg-white/20 text-neutral-300 hover:text-white border border-white/15 transition cursor-pointer shadow-lg"
                title="Change TV Series Cover Artwork"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(group);
                }}
                className="pointer-events-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1.5 rounded-lg bg-black/85 hover:bg-white/20 text-neutral-300 hover:text-white border border-white/15 transition cursor-pointer shadow-lg"
                title="Edit TV Series Details"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(group.sampleItem);
                }}
                className="pointer-events-auto opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1.5 rounded-lg bg-black/85 hover:bg-rose-500/20 text-neutral-300 hover:text-rose-400 border border-white/15 transition cursor-pointer shadow-lg"
                title="Delete Series File..."
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Hover Lower Overlay: View Episodes Capsule */}
        <div className="absolute inset-0 flex items-end justify-center pb-5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-20 pointer-events-none">
          <div className="px-3.5 py-1.5 rounded-full bg-neutral-950/90 border border-white/20 hover:border-white/40 text-neutral-200 hover:text-white font-medium text-xs flex items-center gap-1.5 shadow-lg transition duration-150 pointer-events-auto">
            <Layers className="w-3.5 h-3.5 text-neutral-400" />
            <span>View Episodes</span>
            <span className="text-neutral-500">•</span>
            <span style={{ color: accentColor }} className="font-mono font-bold">
              {group.episodesCount}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20 overflow-hidden z-10">
          <div
            style={{ width: `${group.progressPercent}%`, backgroundColor: accentColor }}
            className="h-full transition-all duration-500"
          />
        </div>
      </div>

      {/* Show Meta */}
      <div className="p-3.5 flex flex-col justify-between gap-1 flex-1">
        <h4 className="text-xs font-bold text-white group-hover:text-neutral-100 line-clamp-1">
          {group.seriesName}
        </h4>
        <div className="flex items-center justify-between text-[10px] text-neutral-500 font-mono pt-1 border-t border-white/5">
          <span>{group.episodesCount} episodes</span>
          <span style={{ color: accentColor }}>
            {group.watchedCount}/{group.episodesCount} watched
          </span>
        </div>
      </div>
    </div>
  );
}
