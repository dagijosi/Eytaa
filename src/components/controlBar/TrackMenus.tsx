import { useState, useRef, useEffect } from "react";
import { Headphones, Subtitles, Check, Moon, Globe, Search, Sliders } from "lucide-react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useThemeStore } from "../../stores/themeStore";
import { usePlayerStore } from "../../stores/playerStore";
import { useShallow } from "zustand/react/shallow";
import { storageService } from "../../services/storage/storageService";
import type { TrackInfo } from "../../services/player/types";
import { activeBtnStyle } from "./shared";

interface AudioTrackMenuProps {
  audioTracks: TrackInfo[];
  currentAudioTrackId?: number;
  onSelectAudioTrack: (trackId: number) => void;
  audioDelay?: number;
  onChangeAudioDelay?: (deltaMs: number) => Promise<void>;
  onSetAudioDelay?: (ms: number) => Promise<void>;
  isNightListening?: boolean;
  onToggleNightListening?: () => Promise<void>;
}

export function AudioTrackMenu({
  audioTracks,
  currentAudioTrackId,
  onSelectAudioTrack,
  audioDelay = 0,
  onChangeAudioDelay,
  onSetAudioDelay,
  isNightListening = false,
  onToggleNightListening,
}: AudioTrackMenuProps) {
  const { accentColor, accentGlow } = useThemeStore();
  const [showAudioMenu, setShowAudioMenu] = useState(false);
  const audioMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (audioMenuRef.current && !audioMenuRef.current.contains(target)) {
        setShowAudioMenu(false);
      }
    };
    if (showAudioMenu) {
      window.addEventListener("mousedown", handleOutsideClick);
    }
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [showAudioMenu]);

  return (
    <>
      {/* Audio Track & Night Mode Picker */}
      {(audioTracks.length > 0 || onToggleNightListening) && (
        <div className="relative" ref={audioMenuRef}>
          <button
            onClick={() => setShowAudioMenu((prev) => !prev)}
            style={activeBtnStyle(Boolean(currentAudioTrackId) || isNightListening, accentColor, accentGlow)}
            className={`hidden xl:flex p-2 rounded-lg border transition duration-150 cursor-pointer ${
              !currentAudioTrackId && !isNightListening
                ? "bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10"
                : ""
            }`}
            title="Audio Track, Night Mode & Sync (A / N / G / H)"
          >
            <Headphones className="w-4 h-4" />
          </button>

          {showAudioMenu && (
            <div className="absolute bottom-full mb-2 right-0 origin-bottom-right ui-popover p-1.5 flex flex-col gap-1 min-w-[210px] z-50 text-xs animate-in fade-in zoom-in-95">
              {/* Night Mode Quick Toggle */}
              {onToggleNightListening && (
                <div className="border-b border-white/10 pb-1.5 mb-1 px-1">
                  <button
                    onClick={() => onToggleNightListening()}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition duration-150 cursor-pointer ${
                      isNightListening
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-medium"
                        : "text-neutral-300 hover:bg-white/10 border border-transparent"
                    }`}
                    title="Compress dynamic range for late-night viewing (Key: N)"
                  >
                    <div className="flex items-center gap-2">
                      <Moon className={`w-3.5 h-3.5 ${isNightListening ? "text-indigo-400" : "text-neutral-400"}`} />
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs leading-none">Night Mode</span>
                        <span className="text-[9px] text-neutral-400 mt-0.5">Dialogue Booster (N)</span>
                      </div>
                    </div>
                    <div
                      className={`w-2.5 h-2.5 rounded-full border transition-all ${
                        isNightListening
                          ? "bg-indigo-400 border-indigo-300 shadow-[0_0_8px_rgba(99,102,241,0.7)]"
                          : "border-white/30 bg-transparent"
                      }`}
                    />
                  </button>
                </div>
              )}

              {audioTracks.length > 0 && (
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-white/5 mb-0.5">
                  Audio Tracks
                </div>
              )}
              {audioTracks.map((track) => {
                const selected = currentAudioTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    onClick={() => {
                      onSelectAudioTrack(track.id);
                      setShowAudioMenu(false);
                    }}
                    style={selected ? { backgroundColor: accentColor, color: "var(--accent-text)" } : undefined}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition duration-150 cursor-pointer ${
                      selected ? "font-bold shadow-xs" : "text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <span className="truncate">
                      {track.title || track.lang || `Track ${track.id}`}
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent-text)" }} />}
                  </button>
                );
              })}

              {/* Audio Timing & Sync Stepper */}
              {onChangeAudioDelay && (
                <div className="border-t border-white/10 pt-1.5 mt-0.5 px-2 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-neutral-400 font-semibold tracking-wider uppercase">Audio Sync</span>
                    <span className="text-neutral-200 font-bold tabular-nums">
                      {audioDelay === 0 ? "0 ms" : `${audioDelay > 0 ? "+" : ""}${audioDelay} ms`}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                    <button
                      onClick={() => onChangeAudioDelay(-100)}
                      className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                      title="Audio Delay -100ms (Key: G)"
                    >
                      -100ms
                    </button>
                    <button
                      onClick={() => onChangeAudioDelay(-50)}
                      className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                      title="Audio Delay -50ms"
                    >
                      -50ms
                    </button>
                    <button
                      onClick={() => onChangeAudioDelay(50)}
                      className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                      title="Audio Delay +50ms"
                    >
                      +50ms
                    </button>
                    <button
                      onClick={() => onChangeAudioDelay(100)}
                      className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                      title="Audio Delay +100ms (Key: H)"
                    >
                      +100ms
                    </button>
                  </div>
                  {audioDelay !== 0 && onSetAudioDelay && (
                    <button
                      onClick={() => onSetAudioDelay(0)}
                      className="text-[10px] text-amber-400/90 hover:text-amber-300 py-0.5 text-center transition duration-150 cursor-pointer font-mono"
                    >
                      Reset sync to 0 ms (Key: J)
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}

interface SubtitleMenuProps {
  subtitleTracks: TrackInfo[];
  currentSubtitleTrackId?: number;
  onSelectSubtitleTrack: (trackId: number) => void;
  onToggleSubtitleTrack: () => Promise<void>;
  onLoadSubtitle: (path: string) => Promise<void>;
  subDelay?: number;
  onChangeSubDelay?: (deltaSeconds: number) => Promise<void>;
  onSetSubDelay?: (secs: number) => Promise<void>;
  secondarySubtitleTrackId?: number | null;
  onSelectSecondarySubtitleTrack?: (trackId: number | null) => Promise<void>;
}

export function SubtitleMenu({
  subtitleTracks,
  currentSubtitleTrackId,
  onSelectSubtitleTrack,
  onToggleSubtitleTrack,
  onLoadSubtitle,
  subDelay = 0,
  onChangeSubDelay,
  onSetSubDelay,
  secondarySubtitleTrackId,
  onSelectSecondarySubtitleTrack,
}: SubtitleMenuProps) {
  const {
    accentColor,
    accentGlow,
    accentText,
    subSize,
    subColor,
    subBold,
    subItalic,
    subBgStyle,
    subMarginY,
    subAnchor,
    setSubSize,
    setSubColor,
    setSubBold,
    setSubItalic,
    setSubBgStyle,
    setSubMarginY,
    setSubAnchor,
  } = useThemeStore(
    useShallow((s) => ({
      accentColor: s.accentColor,
      accentGlow: s.accentGlow,
      accentText: s.accentText,
      subSize: s.subSize,
      subColor: s.subColor,
      subBold: s.subBold,
      subItalic: s.subItalic,
      subBgStyle: s.subBgStyle,
      subMarginY: s.subMarginY,
      subAnchor: s.subAnchor,
      setSubSize: s.setSubSize,
      setSubColor: s.setSubColor,
      setSubBold: s.setSubBold,
      setSubItalic: s.setSubItalic,
      setSubBgStyle: s.setSubBgStyle,
      setSubMarginY: s.setSubMarginY,
      setSubAnchor: s.setSubAnchor,
    })),
  );
  const toggleSettingsModal = usePlayerStore((s) => s.toggleSettingsModal);
  const [showSubMenu, setShowSubMenu] = useState(false);
  const [subMenuTab, setSubMenuTab] = useState<"tracks" | "customize">("tracks");
  const subMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (subMenuRef.current && !subMenuRef.current.contains(target)) {
        setShowSubMenu(false);
      }
    };
    if (showSubMenu) {
      window.addEventListener("mousedown", handleOutsideClick);
    }
    return () => window.removeEventListener("mousedown", handleOutsideClick);
  }, [showSubMenu]);

  return (
    <>
      {/* Subtitles Quick Toggle & Track Picker */}
      <div className="relative" ref={subMenuRef}>
        <button
          onClick={async (e) => {
            e.stopPropagation();
            await onToggleSubtitleTrack();
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setShowSubMenu((prev) => !prev);
          }}
          style={activeBtnStyle(Boolean(currentSubtitleTrackId && currentSubtitleTrackId > 0), accentColor, accentGlow)}
          className={`p-1.5 sm:p-2 rounded-lg border transition duration-150 cursor-pointer ${
            !currentSubtitleTrackId
              ? "bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10"
              : ""
          }`}
          title={
            currentSubtitleTrackId && currentSubtitleTrackId > 0
              ? "Subtitles: ON (Click to turn OFF, right-click to choose language or sync timing)"
              : "Subtitles: OFF (Click to turn ON, right-click to choose language or sync timing)"
          }
        >
          <Subtitles className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        </button>

        {showSubMenu && (
          <div className="absolute bottom-full mb-2 right-0 origin-bottom-right ui-popover p-1.5 flex flex-col gap-1 min-w-[235px] z-50 text-xs animate-in fade-in zoom-in-95">
            {/* Compact Tab Switcher */}
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-black/40 border border-white/10 mb-0.5">
              <button
                type="button"
                onClick={() => setSubMenuTab("tracks")}
                style={subMenuTab === "tracks" ? { backgroundColor: accentColor, color: accentText } : undefined}
                className={`py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  subMenuTab === "tracks" ? "shadow-xs" : "text-neutral-400 hover:text-white"
                }`}
              >
                Tracks &amp; Sync
              </button>
              <button
                type="button"
                onClick={() => setSubMenuTab("customize")}
                style={subMenuTab === "customize" ? { backgroundColor: accentColor, color: accentText } : undefined}
                className={`py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  subMenuTab === "customize" ? "shadow-xs" : "text-neutral-400 hover:text-white"
                }`}
              >
                Customize
              </button>
            </div>

            {subMenuTab === "customize" ? (
              <div className="p-1.5 flex flex-col gap-2.5">
                {/* Anchor: Bottom / Top */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Anchor
                  </span>
                  <div className="flex gap-1 bg-black/40 p-0.5 rounded-md border border-white/10">
                    {(["bottom", "top"] as const).map((anchor) => (
                      <button
                        key={anchor}
                        type="button"
                        onClick={() => void setSubAnchor(anchor)}
                        style={subAnchor === anchor ? { backgroundColor: accentColor, color: accentText } : undefined}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize transition cursor-pointer ${
                          subAnchor === anchor ? "shadow-xs" : "text-neutral-400 hover:text-white"
                        }`}
                      >
                        {anchor}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Vertical Position */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold uppercase tracking-wider text-neutral-400">
                      Position ({subAnchor === "top" ? "Top" : "Bottom"})
                    </span>
                    <span className="font-mono text-neutral-200 font-bold">{subMarginY} px</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void setSubMarginY((subMarginY ?? 45) - 10)}
                      className="px-1.5 py-0.5 rounded bg-white/[0.07] hover:bg-white/15 text-[10px] font-mono text-neutral-300 cursor-pointer"
                      title="Move subtitles lower"
                    >
                      Lower
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={220}
                      step={2}
                      value={subMarginY ?? 45}
                      onChange={(e) => void setSubMarginY(Number(e.target.value))}
                      style={{ accentColor }}
                      className="flex-1 h-1 bg-white/20 rounded-lg cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => void setSubMarginY((subMarginY ?? 45) + 10)}
                      className="px-1.5 py-0.5 rounded bg-white/[0.07] hover:bg-white/15 text-[10px] font-mono text-neutral-300 cursor-pointer"
                      title="Move subtitles higher"
                    >
                      Higher
                    </button>
                  </div>
                </div>

                {/* Font Size */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="font-semibold uppercase tracking-wider text-neutral-400">Size</span>
                    <span className="font-mono text-neutral-200 font-bold">{subSize} pt</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void setSubSize(Math.max(20, subSize - 4))}
                      className="px-1.5 py-0.5 rounded bg-white/[0.07] hover:bg-white/15 text-[10px] font-mono text-neutral-300 cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="range"
                      min={20}
                      max={100}
                      value={subSize}
                      onChange={(e) => void setSubSize(Number(e.target.value))}
                      style={{ accentColor }}
                      className="flex-1 h-1 bg-white/20 rounded-lg cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => void setSubSize(Math.min(100, subSize + 4))}
                      className="px-1.5 py-0.5 rounded bg-white/[0.07] hover:bg-white/15 text-[10px] font-mono text-neutral-300 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Color Swatches */}
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                    Color
                  </span>
                  <div className="flex items-center gap-1.5">
                    {["#ffffff", "#fde047", "#38bdf8", "#4ade80", "#fda4af"].map((hex) => {
                      const active = subColor.toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => void setSubColor(hex)}
                          style={{ backgroundColor: hex }}
                          className={`w-4 h-4 rounded-full border transition cursor-pointer ${
                            active ? "border-white scale-110" : "border-white/25 opacity-80 hover:opacity-100"
                          }`}
                        />
                      );
                    })}
                    <input
                      type="color"
                      value={subColor}
                      onChange={(e) => void setSubColor(e.target.value)}
                      className="w-5 h-5 rounded border-none bg-transparent cursor-pointer"
                      title="Custom color"
                    />
                  </div>
                </div>

                {/* Contrast Style & Weight */}
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex gap-1">
                    {(
                      [
                        { id: "outline", label: "Outline" },
                        { id: "box", label: "Box" },
                        { id: "none", label: "Shadow" },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => void setSubBgStyle(s.id)}
                        style={subBgStyle === s.id ? { backgroundColor: accentColor, color: accentText } : undefined}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${
                          subBgStyle === s.id
                            ? "shadow-xs"
                            : "bg-white/[0.07] text-neutral-300 hover:bg-white/15"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => void setSubBold(!subBold)}
                      style={subBold ? { backgroundColor: accentColor, color: accentText } : undefined}
                      className={`w-6 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${
                        subBold ? "shadow-xs" : "bg-white/[0.07] text-neutral-300 hover:bg-white/15"
                      }`}
                      title="Bold"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => void setSubItalic(!subItalic)}
                      style={subItalic ? { backgroundColor: accentColor, color: accentText } : undefined}
                      className={`w-6 py-0.5 rounded text-[10px] italic font-serif transition cursor-pointer ${
                        subItalic ? "shadow-xs" : "bg-white/[0.07] text-neutral-300 hover:bg-white/15"
                      }`}
                      title="Italic"
                    >
                      I
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowSubMenu(false);
                    toggleSettingsModal(true, "subtitles");
                  }}
                  className="mt-0.5 flex items-center justify-center gap-1.5 w-full py-1.5 rounded-lg bg-white/[0.07] hover:bg-white/15 text-[11px] font-medium text-neutral-200 transition cursor-pointer"
                >
                  <Sliders className="w-3 h-3" />
                  <span>Full Subtitle Settings…</span>
                </button>
              </div>
            ) : (
              <>
            <button
              onClick={() => {
                onSelectSubtitleTrack(0);
                setShowSubMenu(false);
              }}
              style={!currentSubtitleTrackId ? { backgroundColor: accentColor, color: "var(--accent-text)" } : undefined}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition duration-150 cursor-pointer ${
                !currentSubtitleTrackId ? "font-bold shadow-xs" : "text-neutral-300 hover:bg-white/10"
              }`}
            >
              <span>Off</span>
              {!currentSubtitleTrackId && <Check className="w-3.5 h-3.5" style={{ color: "var(--accent-text)" }} />}
            </button>
            {subtitleTracks.map((track) => {
              const isSelected = currentSubtitleTrackId === track.id;
              return (
                <button
                  key={track.id}
                  onClick={() => {
                    onSelectSubtitleTrack(track.id);
                    setShowSubMenu(false);
                  }}
                  style={isSelected ? { backgroundColor: accentColor, color: "var(--accent-text)" } : undefined}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition duration-150 cursor-pointer truncate ${
                    isSelected ? "font-bold shadow-xs" : "text-neutral-300 hover:bg-white/10"
                  }`}
                >
                  <span className="truncate">{track.title || track.lang || `Track ${track.id}`}</span>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent-text)" }} />}
                </button>
              );
            })}

            {/* Dual Subtitles (Secondary Track rendered at top of viewport) */}
            {onSelectSecondarySubtitleTrack && subtitleTracks.length > 1 && (
              <div className="border-t border-white/10 pt-1 mt-1 flex flex-col gap-0.5">
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                  <span>Dual Subtitles (Top)</span>
                  {secondarySubtitleTrackId ? (
                    <span className="text-emerald-400 font-mono text-[9px]">Active</span>
                  ) : null}
                </div>
                <button
                  onClick={() => {
                    onSelectSecondarySubtitleTrack(null);
                    setShowSubMenu(false);
                  }}
                  style={!secondarySubtitleTrackId ? { backgroundColor: "rgba(255,255,255,0.1)" } : undefined}
                  className={`flex items-center justify-between px-2.5 py-1 rounded-lg text-left transition cursor-pointer text-[11px] ${
                    !secondarySubtitleTrackId ? "font-semibold text-white" : "text-neutral-400 hover:bg-white/10"
                  }`}
                >
                  <span>None (Single Subtitle)</span>
                  {!secondarySubtitleTrackId && <Check className="w-3 h-3 text-neutral-300" />}
                </button>
                {subtitleTracks.map((track) => {
                  if (track.id === currentSubtitleTrackId) return null;
                  const isSec = secondarySubtitleTrackId === track.id;
                  return (
                    <button
                      key={`sec-${track.id}`}
                      onClick={() => {
                        onSelectSecondarySubtitleTrack(track.id);
                        setShowSubMenu(false);
                      }}
                      style={isSec ? { backgroundColor: "rgba(16, 185, 129, 0.2)", color: "#6ee7b7" } : undefined}
                      className={`flex items-center justify-between px-2.5 py-1 rounded-lg text-left transition cursor-pointer text-[11px] truncate ${
                        isSec ? "font-bold" : "text-neutral-300 hover:bg-white/10"
                      }`}
                    >
                      <span className="truncate">{track.title || track.lang || `Track ${track.id}`}</span>
                      {isSec && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="h-px bg-white/10 my-0.5" />
            <button
              onClick={async () => {
                setShowSubMenu(false);
                try {
                  const file = await openDialog({
                    multiple: false,
                    filters: [{ name: "Subtitles", extensions: ["srt", "vtt", "ass", "ssa"] }],
                  });
                  if (file && typeof file === "string") {
                    await onLoadSubtitle(file);
                  }
                } catch (err) {
                  console.warn("Subtitle load error:", err);
                }
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-neutral-400 hover:text-white hover:bg-white/5 rounded-lg transition duration-150 cursor-pointer"
            >
              <span>+ Load External Subtitle...</span>
            </button>

            <OnlineSubtitleSearch onLoadSubtitle={onLoadSubtitle} onClose={() => setShowSubMenu(false)} />

            {/* Subtitle Timing & Sync Stepper */}
            {onChangeSubDelay && (
              <div className="border-t border-white/10 pt-1.5 mt-0.5 px-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="text-neutral-400 font-semibold tracking-wider uppercase">Sync Timing</span>
                  <span className="text-neutral-200 font-bold tabular-nums">
                    {subDelay === 0 ? "0 ms" : `${subDelay > 0 ? "+" : ""}${Math.round(subDelay * 1000)} ms`}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                  <button
                    onClick={() => onChangeSubDelay(-0.1)}
                    className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                    title="Delay Subtitles by -100ms (Key: Z)"
                  >
                    -100ms
                  </button>
                  <button
                    onClick={() => onChangeSubDelay(-0.05)}
                    className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                    title="Delay Subtitles by -50ms"
                  >
                    -50ms
                  </button>
                  <button
                    onClick={() => onChangeSubDelay(0.05)}
                    className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                    title="Advance Subtitles by +50ms"
                  >
                    +50ms
                  </button>
                  <button
                    onClick={() => onChangeSubDelay(0.1)}
                    className="px-1.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-neutral-300 hover:text-white text-center transition duration-150 cursor-pointer"
                    title="Advance Subtitles by +100ms (Key: X)"
                  >
                    +100ms
                  </button>
                </div>
                {subDelay !== 0 && onSetSubDelay && (
                  <button
                    onClick={() => onSetSubDelay(0)}
                    className="text-[10px] text-amber-400/90 hover:text-amber-300 py-0.5 text-center transition duration-150 cursor-pointer font-mono"
                  >
                    Reset sync to 0 ms (Key: C)
                  </button>
                )}
              </div>
            )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}

interface OpenSubV1Item {
  id: string;
  attributes: {
    language: string;
    release: string;
    files: Array<{ file_id: number; file_name: string }>;
  };
}

function OnlineSubtitleSearch({
  onLoadSubtitle,
  onClose,
}: {
  onLoadSubtitle: (path: string) => void;
  onClose: () => void;
}) {
  const mediaTitle = usePlayerStore((s) => s.mediaMetadata?.title || "");
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState(mediaTitle);
  const [apiKey, setApiKey] = useState("");
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<OpenSubV1Item[]>([]);

  useEffect(() => {
    storageService.getPreference<string>("opensubtitlesApiKey").then((k) => {
      if (k) setApiKey(k);
    });
  }, []);

  useEffect(() => {
    if (expanded && !query && mediaTitle) {
      setQuery(mediaTitle);
    }
  }, [expanded, mediaTitle, query]);

  const handleSaveKey = async (val: string) => {
    setApiKey(val);
    await storageService.setPreference("opensubtitlesApiKey", val.trim());
  };

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    if (!apiKey.trim()) {
      setShowKeyInput(true);
      setError("Enter a free OpenSubtitles.com API key or use Browser Search below.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `https://api.opensubtitles.com/api/v1/subtitles?query=${encodeURIComponent(q)}`,
        {
          headers: {
            "Api-Key": apiKey.trim(),
            "User-Agent": "EYTAA v0.3.0",
          },
        },
      );
      if (res.status === 401 || res.status === 403) {
        setShowKeyInput(true);
        throw new Error("Invalid OpenSubtitles API key.");
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data?: OpenSubV1Item[] };
      const list = (json.data || []).filter((d) => d.attributes?.files?.length > 0).slice(0, 6);
      setResults(list);
      if (list.length === 0) {
        setError("No matching subtitles found.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subtitle search failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadAndLoad = async (fileId: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("https://api.opensubtitles.com/api/v1/download", {
        method: "POST",
        headers: {
          "Api-Key": apiKey.trim(),
          "Content-Type": "application/json",
          "User-Agent": "EYTAA v0.3.0",
        },
        body: JSON.stringify({ file_id: fileId }),
      });
      if (!res.ok) throw new Error(`Download failed (${res.status})`);
      const json = (await res.json()) as { link?: string };
      if (json.link) {
        onLoadSubtitle(json.link);
        onClose();
      } else {
        setError("No direct subtitle link returned.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch subtitle.");
    } finally {
      setLoading(false);
    }
  };

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] text-neutral-400 hover:text-white hover:bg-white/5 rounded-lg transition duration-150 cursor-pointer"
      >
        <Globe className="w-3 h-3" />
        <span>Search Subtitles Online...</span>
      </button>
    );
  }

  return (
    <div className="mt-1 p-2 rounded-lg bg-white/[0.04] border border-white/10 flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[10px] text-neutral-400 px-0.5">
        <span>OpenSubtitles.com</span>
        <button
          type="button"
          onClick={() => setShowKeyInput((p) => !p)}
          className="text-neutral-400 hover:text-white underline cursor-pointer"
        >
          {apiKey ? "API Key Set" : "Set API Key"}
        </button>
      </div>

      {showKeyInput && (
        <input
          type="password"
          value={apiKey}
          onChange={(e) => void handleSaveKey(e.target.value)}
          placeholder="Paste free OpenSubtitles.com API key..."
          className="w-full bg-black/50 border border-white/15 rounded px-2 py-1 text-[10px] text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
        />
      )}

      <div className="flex items-center gap-1">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void handleSearch();
          }}
          placeholder="Movie or episode title..."
          className="flex-1 min-w-0 bg-black/50 border border-white/10 rounded px-2 py-1 text-[11px] text-white placeholder-neutral-500 focus:outline-none focus:border-white/30"
        />
        <button
          onClick={() => void handleSearch()}
          disabled={loading}
          className="p-1.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer disabled:opacity-50"
          title="Search OpenSubtitles API"
        >
          <Search className="w-3 h-3" />
        </button>
      </div>

      {loading && <div className="text-[10px] text-neutral-400 px-1">Searching...</div>}
      {error && <div className="text-[10px] text-amber-400/90 px-1">{error}</div>}

      {results.length > 0 && (
        <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto">
          {results.map((r) => {
            const f = r.attributes.files[0];
            return (
              <button
                key={r.id}
                onClick={() => void handleDownloadAndLoad(f.file_id)}
                className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded hover:bg-white/10 text-left text-[10px] text-neutral-200 cursor-pointer"
                title={r.attributes.release || f.file_name}
              >
                <span className="truncate">{r.attributes.release || f.file_name}</span>
                <span className="text-[9px] font-mono text-neutral-400 uppercase shrink-0">
                  {r.attributes.language}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          const q = encodeURIComponent(query.trim() || mediaTitle || "");
          void openUrl(`https://www.opensubtitles.org/en/search2/sublanguageid-all/moviename-${q}`);
        }}
        className="w-full py-1 rounded bg-white/5 hover:bg-white/10 text-[10px] text-neutral-300 hover:text-white text-center transition cursor-pointer"
      >
        Search in Browser (OpenSubtitles.org) ↗
      </button>
    </div>
  );
}
