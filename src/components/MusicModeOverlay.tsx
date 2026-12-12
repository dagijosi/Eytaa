import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { usePlayerStore } from "../stores/playerStore";
import { useThemeStore } from "../stores/themeStore";
import { EQ_PRESETS } from "../services/player/audioFilter";
import { formatMediaTitle } from "../utils/mediaTitle";
import { useResolvedPoster } from "../hooks/useResolvedPoster";
import { ProceduralPoster } from "./mediaCenter/ProceduralPoster";

const AUDIO_EXTENSIONS = /\.(mp3|flac|wav|m4a|aac|ogg|opus|alac|wma)$/i;

// Deterministic symmetrical waveform bar heights (48 bars)
const WAVEFORM_BARS = [
  0.14, 0.24, 0.38, 0.28, 0.56, 0.42, 0.72, 0.48, 0.86, 0.64, 0.44, 0.92,
  0.68, 0.52, 0.78, 0.96, 0.6, 0.42, 0.74, 0.56, 0.88, 0.66, 0.48, 0.82,
  0.58, 0.94, 0.7, 0.46, 0.76, 0.62, 0.84, 0.5, 0.68, 0.9, 0.54, 0.4,
  0.72, 0.58, 0.8, 0.46, 0.64, 0.38, 0.52, 0.3, 0.42, 0.24, 0.18, 0.12,
];

const EASE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export function MusicModeOverlay() {
  const prefersReducedMotion = useReducedMotion();
  const { accentColor, accentGlow, accentText } = useThemeStore();

  const mediaMetadata = usePlayerStore((s) => s.mediaMetadata);
  const status = usePlayerStore((s) => s.status);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const playbackRate = usePlayerStore((s) => s.playbackRate);
  const isPiP = usePlayerStore((s) => s.isPiP);
  const isLibraryOpen = usePlayerStore((s) => s.isLibraryOpen);
  const eqPreset = usePlayerStore((s) => s.eqPreset);
  const audioTracks = usePlayerStore((s) => s.audioTracks);

  const setEqualizer = usePlayerStore((s) => s.setEqualizer);
  const togglePlayback = usePlayerStore((s) => s.togglePlayback);
  const seek = usePlayerStore((s) => s.seek);

  const waveformRef = useRef<HTMLDivElement | null>(null);

  const filePath = mediaMetadata?.filePath || "";
  const isAudioFile = AUDIO_EXTENSIONS.test(filePath);
  const isActive = status === "playing" || status === "paused" || status === "loading";

  const [posterSrc, setPosterSrc] = useResolvedPoster(null, filePath, isAudioFile && isActive);
  const [isWideCover, setIsWideCover] = useState(false);

  useEffect(() => {
    setIsWideCover(false);
  }, [posterSrc]);

  const quickPresets = useMemo(
    () => EQ_PRESETS.filter((p) => ["flat", "voice", "bass", "cinema"].includes(p.id)),
    [],
  );

  if (!isAudioFile || !isActive || isPiP || isLibraryOpen) {
    return null;
  }

  const isPlaying = status === "playing";
  const displayTitle = mediaMetadata?.title || formatMediaTitle(undefined, filePath);
  const artistLine =
    [mediaMetadata?.artist?.trim(), mediaMetadata?.album?.trim()]
      .filter(Boolean)
      .join(" — ") || "Local Studio Library";
  const activeAudio = audioTracks.find((t) => t.selected) || audioTracks[0];
  const extBadge = filePath.split(".").pop()?.toUpperCase() || "AUDIO";
  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  const handleWaveformSeek = (clientX: number) => {
    const el = waveformRef.current;
    if (!el || duration <= 0) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    void seek(ratio * duration);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.24, ease: EASE_OUT_EXPO }}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-center items-center px-8 sm:px-14 pb-24 pt-14 overflow-hidden select-none"
    >
      {/* Full-Stage Atmospheric Gradient (Dark Teal -> Deep Plum) */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 75% 75% at 18% 25%, ${accentColor}30, transparent 62%), radial-gradient(ellipse 65% 65% at 85% 65%, rgba(88, 28, 72, 0.28), transparent 65%), linear-gradient(135deg, #07191a 0%, #0d1218 48%, #1a1019 100%)`,
        }}
      />

      <div className="relative pointer-events-auto w-full max-w-4xl flex flex-col gap-10">
        {/* Top Hero: Album Sleeve + Vinyl & Track Details */}
        <div
          className={`grid grid-cols-1 gap-8 sm:gap-12 items-center ${
            isWideCover ? "md:grid-cols-[310px_1fr]" : "md:grid-cols-[260px_1fr]"
          }`}
        >
          {/* Left: Matte Album Cover + Grooved Vinyl */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.28, ease: EASE_OUT_EXPO }}
            className={`relative mx-auto md:mx-0 flex items-center ${
              isWideCover ? "w-72 h-44 sm:w-80 sm:h-48" : "w-56 h-52 sm:w-64 sm:h-56"
            }`}
          >
            {/* Grooved Vinyl Record */}
            <motion.div
              animate={{
                x: isPlaying ? 36 : 16,
                rotate: isPlaying && !prefersReducedMotion ? 360 : 0,
              }}
              transition={{
                x: { duration: 0.35, ease: EASE_OUT_EXPO },
                rotate: isPlaying && !prefersReducedMotion
                  ? { repeat: Infinity, duration: 10, ease: "linear" }
                  : { duration: 0.3 },
              }}
              className={`absolute right-2 rounded-full bg-neutral-950 border border-white/10 shadow-2xl flex items-center justify-center ${
                isWideCover ? "w-36 h-36 sm:w-40 sm:h-40" : "w-44 h-44 sm:w-48 sm:h-48"
              }`}
              style={{
                backgroundImage:
                  "repeating-radial-gradient(circle at center, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 2px, transparent 5px)",
              }}
            >
              <div className="w-14 h-14 rounded-full bg-neutral-900 border border-white/15 flex items-center justify-center">
                <div
                  className="w-3.5 h-3.5 rounded-full"
                  style={{ backgroundColor: accentColor, boxShadow: `0 0 10px ${accentGlow}` }}
                />
              </div>
            </motion.div>

            {/* Matte Album Cover */}
            <motion.div
              whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              onClick={() => void togglePlayback()}
              title={isPlaying ? "Click to Pause" : "Click to Play"}
              className={`relative z-10 rounded-[20px] border border-white/15 shadow-[0_24px_50px_rgba(0,0,0,0.65)] cursor-pointer overflow-hidden bg-neutral-900 transition-[width,height] duration-300 ${
                isWideCover ? "w-64 h-40 sm:w-72 sm:h-44" : "w-48 h-48 sm:w-52 sm:h-52"
              }`}
            >
              {posterSrc ? (
                <>
                  {/* Blurred ambient fill so any non-exact aspect ratio has zero black bars */}
                  <img
                    src={posterSrc}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-55"
                  />
                  <img
                    src={posterSrc}
                    alt={displayTitle}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth && img.naturalHeight) {
                        setIsWideCover(img.naturalWidth / img.naturalHeight > 1.25);
                      }
                    }}
                    onError={() => setPosterSrc(null)}
                    className="relative z-10 w-full h-full object-contain"
                  />
                </>
              ) : (
                <ProceduralPoster
                  title={displayTitle}
                  category="music"
                  className="w-full h-full"
                />
              )}

              <div className="absolute top-3 left-3 z-20">
                <span className="px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-mono font-semibold text-neutral-100">
                  {activeAudio?.codec ? activeAudio.codec.toUpperCase() : extBadge}
                </span>
              </div>

              {playbackRate !== 1 && (
                <div className="absolute bottom-3 right-3 z-20 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-md border border-white/15 text-[10px] font-mono text-white/90">
                  {playbackRate}x
                </div>
              )}
            </motion.div>
          </motion.div>

          {/* Right: Status, Title, Artist, Sliding EQ Pills */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.28, delay: 0.04, ease: EASE_OUT_EXPO }}
            className="min-w-0 flex flex-col gap-3.5 text-center md:text-left"
          >
            <div
              className="text-[11px] font-bold uppercase tracking-[0.2em]"
              style={{ color: accentColor }}
            >
              {isPlaying ? "Now Playing" : "Paused"}
            </div>

            <div className="space-y-1">
              <h1
                className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight truncate"
                title={displayTitle}
              >
                {displayTitle}
              </h1>
              <p className="text-sm sm:text-base text-neutral-300/90 truncate">
                {artistLine}
              </p>
            </div>

            {/* EQ Preset Pills with Framer Motion layoutId */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
              {quickPresets.map((preset) => {
                const selected = eqPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => void setEqualizer(preset.id, preset.gains)}
                    className="relative isolate px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer active:scale-[0.97]"
                    style={{
                      color: selected ? accentText : "rgba(229, 229, 229, 0.85)",
                    }}
                  >
                    {selected && (
                      <motion.span
                        layoutId="music-eq-active-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full -z-10"
                        style={{
                          backgroundColor: accentColor,
                          boxShadow: `0 0 16px ${accentGlow}`,
                        }}
                      />
                    )}
                    {!selected && (
                      <span className="absolute inset-0 rounded-full bg-white/[0.08] border border-white/[0.08] -z-10" />
                    )}
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Interactive Waveform Scrubber (uses bottom ControlBar for transport & time) */}
        <div
          ref={waveformRef}
          role="slider"
          aria-label="Audio waveform seek bar"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={(e) => handleWaveformSeek(e.clientX)}
          onMouseMove={(e) => {
            if (e.buttons === 1) handleWaveformSeek(e.clientX);
          }}
          className="w-full h-16 flex items-center justify-between gap-1 sm:gap-1.5 cursor-pointer group"
        >
          {WAVEFORM_BARS.map((heightRatio, idx) => {
            const barProgress = (idx + 0.5) / WAVEFORM_BARS.length;
            const isPlayed = barProgress <= progress;
            return (
              <motion.div
                key={idx}
                animate={
                  isPlaying && !prefersReducedMotion
                    ? {
                        scaleY: [1, 0.82 + ((idx % 3) * 0.14), 1],
                      }
                    : { scaleY: 1 }
                }
                transition={
                  isPlaying && !prefersReducedMotion
                    ? {
                        repeat: Infinity,
                        duration: 0.9 + (idx % 5) * 0.16,
                        delay: (idx % 7) * 0.06,
                        ease: "easeInOut",
                      }
                    : { duration: 0.2 }
                }
                className="flex-1 rounded-full origin-center transition-colors duration-150 group-hover:brightness-110"
                style={{
                  height: `${Math.round(heightRatio * 56)}px`,
                  backgroundColor: isPlayed ? accentColor : "rgba(255, 255, 255, 0.2)",
                  boxShadow: isPlayed ? `0 0 8px ${accentGlow}` : "none",
                }}
              />
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
