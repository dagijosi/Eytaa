import { useState, useEffect, useRef } from "react";
import {
  Scaling,
  ListEnd,
  Moon,
  ListVideo,
  PictureInPicture2,
  Sliders,
  Maximize,
  Minimize,
  Check,
} from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useThemeStore } from "../../stores/themeStore";
import type { SleepTimerState } from "../../stores/playerStore";
import type { VideoFitMode, VideoAspectOverride } from "../../services/player/types";
import { toggleWindowFullscreen } from "../../utils/windowControls";
import { activeBtnStyle } from "./shared";

const FIT_MODES: Array<{ value: VideoFitMode; label: string; desc: string }> = [
  { value: "fit", label: "Fit (Default)", desc: "Preserve original frame" },
  { value: "fill", label: "Fill (Crop Edges)", desc: "Scale to fill window" },
  { value: "stretch", label: "Stretch", desc: "Stretch to window edges" },
  { value: "cinema", label: "Cinema Zoom", desc: "Crop baked-in letterbox bars" },
];

const ASPECT_RATIOS: Array<{ value: VideoAspectOverride; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "16:9", label: "16:9" },
  { value: "21:9", label: "21:9" },
  { value: "16:10", label: "16:10" },
  { value: "4:3", label: "4:3" },
];

interface VideoFitButtonProps {
  videoFitMode: VideoFitMode;
  onSetVideoFitMode: (mode: VideoFitMode) => void;
  videoAspectOverride: VideoAspectOverride;
  onSetVideoAspectOverride: (aspect: VideoAspectOverride) => void;
}

export function VideoFitButton({
  videoFitMode,
  onSetVideoFitMode,
  videoAspectOverride,
  onSetVideoAspectOverride,
}: VideoFitButtonProps) {
  const { accentColor, accentGlow, accentText } = useThemeStore();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isCustom = videoFitMode !== "fit" || videoAspectOverride !== "auto";

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [open]);

  return (
    <div className="relative hidden lg:block" ref={menuRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        style={activeBtnStyle(isCustom, accentColor, accentGlow)}
        className={`flex p-2 rounded-lg border transition ${
          !isCustom
            ? "bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10"
            : ""
        }`}
        title={`Video Scaling: ${videoFitMode.toUpperCase()} | Aspect: ${videoAspectOverride.toUpperCase()}`}
      >
        <Scaling className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute bottom-full mb-2 right-0 origin-bottom-right ui-popover p-2 flex flex-col gap-2 w-60 z-50 text-xs animate-in fade-in zoom-in-95">
          <div>
            <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Video Scaling
            </div>
            <div className="flex flex-col gap-0.5 mt-0.5">
              {FIT_MODES.map((m) => {
                const active = videoFitMode === m.value;
                return (
                  <button
                    key={m.value}
                    onClick={() => {
                      onSetVideoFitMode(m.value);
                      setOpen(false);
                    }}
                    style={
                      active
                        ? { backgroundColor: accentColor, color: accentText }
                        : undefined
                    }
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition ${
                      active
                        ? "font-semibold shadow"
                        : "text-neutral-200 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex flex-col">
                      <span>{m.label}</span>
                      <span
                        className={`text-[10px] ${
                          active ? "opacity-80" : "text-neutral-400"
                        }`}
                      >
                        {m.desc}
                      </span>
                    </div>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-white/10 pt-2">
            <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Aspect Ratio
            </div>
            <div className="grid grid-cols-5 gap-1 px-1">
              {ASPECT_RATIOS.map((r) => {
                const active = videoAspectOverride === r.value;
                return (
                  <button
                    key={r.value}
                    onClick={() => onSetVideoAspectOverride(r.value)}
                    style={
                      active
                        ? { backgroundColor: accentColor, color: accentText }
                        : undefined
                    }
                    className={`py-1 rounded-md text-[10px] font-mono transition ${
                      active
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/15"
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface AutoPlayNextButtonProps {
  autoPlayNext: boolean;
  onToggleAutoPlayNext: () => void;
}

export function AutoPlayNextButton({ autoPlayNext, onToggleAutoPlayNext }: AutoPlayNextButtonProps) {
  const { accentColor, accentGlow } = useThemeStore();

  return (
    <>
      {/* Auto-Play Next Toggle (Visible on lg+ screens) */}
      <button
        onClick={() => onToggleAutoPlayNext()}
        style={activeBtnStyle(autoPlayNext, accentColor, accentGlow)}
        className={`hidden lg:flex items-center gap-1 px-2 py-1.5 rounded-lg border transition text-xs font-semibold ${
          autoPlayNext
            ? ""
            : "bg-white/5 text-neutral-400 border-white/10 hover:bg-white/10"
        }`}
        title={
          autoPlayNext
            ? "Auto-Play Next: On — advances to the next item when this one ends (click to stop at the end)"
            : "Auto-Play Next: Off — playback stops at the end of each item (click to advance to the next)"
        }
      >
        <ListEnd className="w-3.5 h-3.5" />
        <span className="text-[10px] hidden 2xl:inline uppercase">
          {autoPlayNext ? "Auto" : "Off"}
        </span>
      </button>
    </>
  );
}

interface SleepTimerButtonProps {
  sleepTimer: SleepTimerState;
  isNightListening: boolean;
  onToggleSleepTimer: (open?: boolean) => void;
}

export function SleepTimerButton({
  sleepTimer,
  isNightListening,
  onToggleSleepTimer,
}: SleepTimerButtonProps) {
  const { accentColor, accentGlow } = useThemeStore();

  return (
    <>
      {/* Night Listening / Sleep Timer Quick Modal (Visible on xl+ screens) */}
      <button
        onClick={() => onToggleSleepTimer(true)}
        style={activeBtnStyle(sleepTimer.isActive || isNightListening, accentColor, accentGlow)}
        className={`hidden xl:flex p-2 rounded-lg border transition ${
          !sleepTimer.isActive && !isNightListening
            ? "bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10"
            : "shadow-sm"
        }`}
        title={
          sleepTimer.isActive
            ? `Sleep Timer: ${Math.ceil(sleepTimer.remainingSeconds / 60)}m left`
            : "Night Listening & Sleep Timer"
        }
      >
        <Moon className="w-4 h-4 text-indigo-400" />
      </button>
    </>
  );
}

interface PlaylistButtonProps {
  playlistLength: number;
  onTogglePlaylistDrawer: () => void;
}

export function PlaylistButton({ playlistLength, onTogglePlaylistDrawer }: PlaylistButtonProps) {
  const { accentColor, accentText } = useThemeStore();

  return (
    <>
      {/* Playlist Drawer Button */}
      <button
        onClick={onTogglePlaylistDrawer}
        className="relative p-1.5 sm:p-2 rounded-lg bg-white/5 text-neutral-300 border border-white/10 hover:bg-white/10 transition"
        title="Toggle Playlist (P)"
      >
        <ListVideo className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        {playlistLength > 0 && (
          <span
            style={{ backgroundColor: accentColor, color: accentText }}
            className="absolute -top-1 -right-1 w-4 h-4 text-[9px] font-extrabold rounded-full flex items-center justify-center shadow"
          >
            {playlistLength}
          </span>
        )}
      </button>
    </>
  );
}

interface PipButtonProps {
  isPiP: boolean;
  onTogglePiP: () => void;
}

export function PipButton({ isPiP, onTogglePiP }: PipButtonProps) {
  const { accentColor, accentGlow } = useThemeStore();

  return (
    <>
      {/* Picture-in-Picture Button */}
      <button
        onClick={onTogglePiP}
        style={activeBtnStyle(isPiP, accentColor, accentGlow)}
        className={`p-1.5 sm:p-2 rounded-lg border transition ${
          !isPiP
            ? "bg-white/5 text-neutral-300 border-white/10 hover:bg-white/10"
            : ""
        }`}
        title="Picture-in-Picture Mini Player (Shift+P)"
      >
        <PictureInPicture2 className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
      </button>
    </>
  );
}

interface SettingsButtonProps {
  onToggleSettingsModal: () => void;
}

export function SettingsButton({ onToggleSettingsModal }: SettingsButtonProps) {
  return (
    <>
      {/* Settings & Shortcuts Modal Button (Visible on xl+ screens) */}
      <button
        onClick={onToggleSettingsModal}
        className="hidden xl:flex p-2 rounded-lg bg-white/5 text-neutral-300 border border-white/10 hover:bg-white/10 transition"
        title="Settings & Shortcuts"
      >
        <Sliders className="w-4 h-4" />
      </button>
    </>
  );
}

export function FullscreenButton() {
  const { accentColor } = useThemeStore();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const checkFullscreen = async () => {
      try {
        const appWindow = getCurrentWindow();
        setIsFullscreen(await appWindow.isFullscreen());
      } catch (e) {
        console.warn("Fullscreen check error:", e);
      }
    };
    checkFullscreen();
  }, []);

  const handleToggleFullscreen = async () => {
    const newFs = await toggleWindowFullscreen();
    setIsFullscreen(newFs);
  };

  return (
    <>
      {/* Fullscreen Button */}
      <button
        onClick={handleToggleFullscreen}
        className="p-1.5 sm:p-2 rounded-lg bg-white/5 text-neutral-300 border border-white/10 hover:bg-white/10 transition shrink-0"
        title="Fullscreen (F)"
      >
        {isFullscreen ? (
          <Minimize style={{ color: accentColor }} className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        ) : (
          <Maximize className="w-3.5 sm:w-4 h-3.5 sm:h-4" />
        )}
      </button>
    </>
  );
}
