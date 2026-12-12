import { useState } from "react";
import {
  Eye,
  Play,
  Pause,
  Film,
  Tv,
  Sparkles,
  Search,
  Volume2,
  Bookmark,
  Scaling,
  Repeat,
  PictureInPicture2,
  Clock,
  Layers,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useThemeStore } from "../../stores/themeStore";

export type SandboxPreviewFocus = "player" | "library" | "subtitles" | "controls";

interface AppearanceSandboxProps {
  previewFocus: SandboxPreviewFocus;
  onChangeFocus: (focus: SandboxPreviewFocus) => void;
}

const SAMPLE_CARDS = [
  { id: "1", title: "Blade Runner 2049", meta: "4K HDR", size: "18.4 GB", isNew: true, watched: false, progress: 62 },
  { id: "2", title: "Severance • S02", meta: "1080p", size: "1.9 GB", isNew: false, watched: true, progress: 100 },
  { id: "3", title: "Dune: Part Two", meta: "4K DV", size: "22.1 GB", isNew: true, watched: false, progress: 28 },
  { id: "4", title: "Andor • S01E06", meta: "1080p", size: "1.4 GB", isNew: false, watched: false, progress: 0 },
];

export function AppearanceSandbox({ previewFocus, onChangeFocus }: AppearanceSandboxProps) {
  const {
    accentColor,
    accentGlow,
    accentText,
    glassStyle,
    glassOpacity,
    glassBlur,
    glassBorder,
    controlBarStyle,
    uiRounded,
    scrubberGlow,
    scrubberGlowIntensity,
    scrubberHeight,
    showChapterMarkers,
    subFont,
    subSize,
    subColor,
    subBold,
    subItalic,
    subBgStyle,
    subBorderColor,
    subMarginY,
    ecoBlur,
    libraryDensity,
    cardShowFileSize,
    cardShowNewBadge,
    cardShowWatchedBadge,
    osdPosition,
    hiddenControlButtons,
  } = useThemeStore();

  const [demoPlaying, setDemoPlaying] = useState(true);
  const [demoProgress, setDemoProgress] = useState(48);
  const [demoOsd, setDemoOsd] = useState<string | null>(null);
  const [demoLibTab, setDemoLibTab] = useState<"hub" | "movies" | "shows">("hub");

  const triggerOsd = (text: string) => {
    setDemoOsd(text);
    window.setTimeout(() => {
      setDemoOsd((prev) => (prev === text ? null : prev));
    }, 1400);
  };

  const radiusCss =
    uiRounded === "sharp" ? "4px" : uiRounded === "pill" ? "20px" : "12px";

  const effectiveBlur = ecoBlur || glassStyle === "oled" || glassStyle === "solid" ? 0 : (glassBlur ?? 16);
  const surfaceBg =
    glassStyle === "oled"
      ? "#000000"
      : glassStyle === "solid"
      ? "rgb(18, 18, 22)"
      : `rgba(14, 15, 20, ${ecoBlur ? Math.max(glassOpacity, 0.94) : (glassOpacity ?? 0.85)})`;

  const surfaceBorderColor =
    glassBorder === "glow" || glassStyle === "cyber"
      ? accentColor
      : glassBorder === "none"
      ? "transparent"
      : "rgba(255, 255, 255, 0.12)";

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-b from-white/[0.07] to-white/[0.02] border border-white/10 shadow-xl space-y-2.5">
      {/* Sandbox Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-400">
        <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-white">
          <Eye className="w-3.5 h-3.5" style={{ color: accentColor }} />
          Interactive Live Sandbox
        </span>

        <div className="flex items-center bg-black/45 border border-white/10 rounded-xl p-0.5 text-[10px] font-medium gap-0.5">
          {(
            [
              { id: "player", label: "Player" },
              { id: "library", label: "Library" },
              { id: "subtitles", label: "Subtitles" },
              { id: "controls", label: "Controls" },
            ] as const
          ).map((mode) => {
            const active = previewFocus === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeFocus(mode.id)}
                className={`relative px-2.5 py-1 rounded-lg ui-press cursor-pointer ${
                  active ? "text-white font-bold" : "text-neutral-400 hover:text-white"
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sandbox-mode-pill"
                    style={{ backgroundColor: "rgba(255,255,255,0.16)" }}
                    className="absolute inset-0 rounded-lg"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                  />
                )}
                <span className="relative z-10">{mode.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* LIBRARY LIVE PREVIEW */}
      {previewFocus === "library" ? (
        <div
          style={{
            backgroundColor: surfaceBg,
            backdropFilter: `blur(${effectiveBlur}px)`,
            borderColor: surfaceBorderColor,
            boxShadow:
              glassBorder === "glow" || glassStyle === "cyber"
                ? `0 6px 28px ${accentGlow}`
                : "0 10px 30px rgba(0,0,0,0.45)",
            borderRadius: radiusCss,
          }}
          className="relative overflow-hidden border h-52 flex select-none transition-all duration-200"
        >
          {/* Mini Library Sidebar */}
          <div className="w-28 border-r border-white/10 bg-black/25 p-2 flex flex-col gap-1 shrink-0">
            <div className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 px-1.5 pb-1">
              Library
            </div>
            {(
              [
                { id: "hub", label: "Hub", icon: Sparkles },
                { id: "movies", label: "Movies", icon: Film },
                { id: "shows", label: "Shows", icon: Tv },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const isAct = demoLibTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDemoLibTab(t.id)}
                  style={isAct ? { color: accentText } : undefined}
                  className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10px] font-semibold ui-press cursor-pointer ${
                    isAct ? "font-bold" : "text-neutral-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {isAct && (
                    <motion.div
                      layoutId="sandbox-lib-tab"
                      style={{ backgroundColor: accentColor }}
                      className="absolute inset-0 rounded-lg"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    />
                  )}
                  <Icon className="w-3 h-3 relative z-10 shrink-0" />
                  <span className="relative z-10 truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Mini Library Main Grid */}
          <div className="flex-1 p-2.5 flex flex-col gap-2 min-w-0 overflow-hidden">
            {/* Search Field reflecting ui-field & contrast */}
            <div className="flex items-center justify-between gap-2">
              <div className="ui-field flex items-center gap-1.5 flex-1 !py-1 !px-2 text-[10px] text-neutral-400">
                <Search className="w-3 h-3 shrink-0" />
                <span className="truncate">Search movies, series...</span>
              </div>
              <span className="text-[9px] font-mono text-neutral-400 uppercase px-1.5 py-0.5 rounded bg-white/5 border border-white/10 shrink-0">
                {libraryDensity}
              </span>
            </div>

            {/* Cards Grid reflecting libraryDensity, uiRounded, and badges */}
            <div
              className={`grid flex-1 min-h-0 ${
                libraryDensity === "compact"
                  ? "grid-cols-4 gap-1.5"
                  : libraryDensity === "spacious"
                  ? "grid-cols-2 gap-2.5"
                  : "grid-cols-3 gap-2"
              }`}
            >
              {SAMPLE_CARDS.slice(
                0,
                libraryDensity === "compact" ? 4 : libraryDensity === "spacious" ? 2 : 3,
              ).map((card) => (
                <div
                  key={card.id}
                  style={{
                    borderRadius:
                      uiRounded === "sharp" ? "3px" : uiRounded === "pill" ? "14px" : "9px",
                  }}
                  className="ui-card ui-press p-1.5 flex flex-col justify-between relative overflow-hidden cursor-pointer group hover:border-white/25"
                >
                  {/* Poster placeholder */}
                  <div
                    style={{
                      borderRadius:
                        uiRounded === "sharp" ? "2px" : uiRounded === "pill" ? "10px" : "6px",
                    }}
                    className="flex-1 bg-gradient-to-br from-white/10 via-white/[0.03] to-black/60 relative overflow-hidden flex items-end p-1.5"
                  >
                    <div className="flex items-center gap-1 flex-wrap">
                      {cardShowNewBadge && card.isNew && (
                        <span
                          style={{ backgroundColor: accentColor, color: accentText }}
                          className="text-[8px] font-bold px-1.5 py-0.2 rounded-full uppercase"
                        >
                          New
                        </span>
                      )}
                      {cardShowWatchedBadge && card.watched && (
                        <span className="text-[8px] font-bold px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                          Watched
                        </span>
                      )}
                    </div>
                    {card.progress > 0 && card.progress < 100 && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/15">
                        <div
                          style={{ width: `${card.progress}%`, backgroundColor: accentColor }}
                          className="h-full"
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-1 min-w-0">
                    <div className="text-[10px] font-semibold text-white truncate">{card.title}</div>
                    <div className="flex items-center justify-between text-[8px] font-mono text-neutral-400">
                      <span>{card.meta}</span>
                      {cardShowFileSize && <span>{card.size}</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* PLAYER / SUBTITLES / CONTROLS LIVE PREVIEW */
        <div
          style={{
            boxShadow: `0 8px 32px ${accentGlow}`,
            borderRadius: radiusCss,
          }}
          className={`relative overflow-hidden border border-white/10 bg-gradient-to-b from-neutral-900 via-neutral-950 to-black p-3 flex flex-col justify-between select-none transition-all duration-300 ${
            previewFocus === "subtitles" ? "h-40" : previewFocus === "controls" ? "h-36" : "h-48"
          }`}
        >
          {/* Live OSD Feedback Pill reflecting osdPosition */}
          <AnimatePresence>
            {demoOsd && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.95 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  backgroundColor: surfaceBg,
                  borderColor: surfaceBorderColor,
                }}
                className={`absolute top-2.5 z-20 px-2.5 py-1 rounded-full border text-[10px] font-mono font-bold text-white shadow-lg flex items-center gap-1.5 ${
                  osdPosition === "top-left"
                    ? "left-3"
                    : osdPosition === "minimal"
                    ? "left-1/2 -translate-x-1/2 !py-0.5 !px-2 text-[9px]"
                    : "left-1/2 -translate-x-1/2"
                }`}
              >
                <span style={{ backgroundColor: accentColor }} className="w-1.5 h-1.5 rounded-full" />
                {demoOsd}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Top Bar Mockup */}
          {previewFocus !== "controls" && (
            <div className="flex items-center justify-between text-[11px] z-10">
              <div className="flex items-center gap-1.5 text-white font-medium">
                <span
                  style={{ backgroundColor: accentColor }}
                  className="w-2 h-2 rounded-full inline-block"
                />
                <span className="truncate max-w-[220px]">Cyberpunk: Edgerunners — Episode 04</span>
              </div>
              <span className="text-[10px] font-mono text-neutral-400">1080p • 60fps</span>
            </div>
          )}

          {/* Subtitles Center Display */}
          {previewFocus !== "controls" && (
            <div
              className="text-center px-4 z-10 transition-all duration-200"
              style={{
                marginBottom: `${Math.round((subMarginY - 20) * 0.12)}px`,
              }}
            >
              <span
                style={{
                  color: subColor,
                  fontFamily: subFont,
                  fontSize: `${Math.round(subSize * 0.26)}px`,
                  fontWeight: subBold ? 700 : 400,
                  fontStyle: subItalic ? "italic" : "normal",
                  backgroundColor:
                    subBgStyle === "box" ? "rgba(0,0,0,0.85)" : "transparent",
                  padding: subBgStyle === "box" ? "3px 10px" : "0px",
                  borderRadius: subBgStyle === "box" ? "6px" : "0px",
                  textShadow:
                    subBgStyle === "outline"
                      ? `-1px -1px 0 ${subBorderColor}, 1px -1px 0 ${subBorderColor}, -1px 1px 0 ${subBorderColor}, 1px 1px 0 ${subBorderColor}, 0 2px 4px rgba(0,0,0,0.9)`
                      : subBgStyle === "none"
                      ? "0 2px 6px rgba(0,0,0,0.9)"
                      : "none",
                }}
                className="tracking-wide inline-block max-w-[92%]"
              >
                &ldquo;I&apos;m going to take you to the moon.&rdquo;
              </span>
            </div>
          )}

          {/* Interactive Controls Bar Mockup */}
          {previewFocus !== "subtitles" && (
            <div
              style={{
                backgroundColor: surfaceBg,
                backdropFilter: `blur(${effectiveBlur}px)`,
                borderRadius:
                  controlBarStyle === "dock"
                    ? "0px"
                    : uiRounded === "sharp"
                    ? "2px"
                    : uiRounded === "pill"
                    ? "9999px"
                    : "10px",
                borderColor: surfaceBorderColor,
                boxShadow:
                  glassBorder === "glow" || glassStyle === "cyber" ? `0 0 14px ${accentGlow}` : "none",
              }}
              className={`p-2 border flex flex-col gap-1.5 transition-all duration-300 z-10 ${
                controlBarStyle === "dock"
                  ? "-mx-3 -mb-3 rounded-none border-x-0 border-b-0"
                  : controlBarStyle === "minimal"
                  ? "py-1.5 mx-2"
                  : ""
              }`}
            >
              {/* Interactive Mini Scrubber Track */}
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const pct = Math.max(4, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                  setDemoProgress(pct);
                  triggerOsd(`Seek ${pct}%`);
                }}
                className={`w-full bg-white/20 rounded-full overflow-hidden relative cursor-pointer ${
                  scrubberHeight === "slim"
                    ? "h-0.5"
                    : scrubberHeight === "bold"
                    ? "h-2"
                    : scrubberHeight === "chunky"
                    ? "h-3"
                    : "h-1"
                }`}
                title="Click to test scrubber"
              >
                {showChapterMarkers && (
                  <>
                    <div className="absolute left-[30%] top-0 bottom-0 w-0.5 bg-black/60 z-10" />
                    <div className="absolute left-[65%] top-0 bottom-0 w-0.5 bg-black/60 z-10" />
                  </>
                )}
                <div
                  style={{
                    width: `${demoProgress}%`,
                    backgroundColor: accentColor,
                    boxShadow: scrubberGlow
                      ? `0 0 ${Math.round(14 * (scrubberGlowIntensity ?? 0.6))}px ${accentGlow}`
                      : "none",
                  }}
                  className="h-full rounded-full transition-all duration-150"
                />
              </div>

              {/* Mini Buttons Ribbon (dynamically reflects hiddenControlButtons) */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = !demoPlaying;
                      setDemoPlaying(next);
                      triggerOsd(next ? "Playing" : "Paused");
                    }}
                    style={{
                      backgroundColor: accentColor,
                      color: accentText,
                      boxShadow: `0 2px 10px ${accentGlow}`,
                    }}
                    className="w-5 h-5 rounded-full flex items-center justify-center font-bold ui-press cursor-pointer"
                    title="Click to test tactile play/pause & OSD"
                  >
                    {demoPlaying ? (
                      <Pause className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                    )}
                  </button>
                  <Volume2 className="w-3 h-3 text-neutral-400" />
                  <span className="text-[10px] font-mono text-neutral-300 tabular-nums">
                    11:42 / 24:18
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-neutral-400">
                  {!hiddenControlButtons.includes("chapters") && <Bookmark className="w-3 h-3" />}
                  {!hiddenControlButtons.includes("fit") && <Scaling className="w-3 h-3" />}
                  {!hiddenControlButtons.includes("repeat") && <Repeat className="w-3 h-3" />}
                  {!hiddenControlButtons.includes("profiles") && <Layers className="w-3 h-3" />}
                  {!hiddenControlButtons.includes("sleep") && <Clock className="w-3 h-3" />}
                  {!hiddenControlButtons.includes("pip") && <PictureInPicture2 className="w-3 h-3" />}
                  <span
                    style={{ backgroundColor: accentColor, color: accentText }}
                    className="text-[9px] font-bold px-1.5 py-0.5 rounded ml-0.5"
                  >
                    SUBS
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
