import { Volume2, Volume1, VolumeX } from "lucide-react";
import { useThemeStore } from "../../stores/themeStore";
import { usePlayerStore } from "../../stores/playerStore";

interface VolumeControlProps {
  volume: number;
  muted: boolean;
  onToggleMute: () => void;
  onSetVolume: (volume: number) => void;
}

export function VolumeControl({
  volume,
  muted,
  onToggleMute,
  onSetVolume,
}: VolumeControlProps) {
  const { accentColor } = useThemeStore();
  const volumeBoostEnabled = usePlayerStore((s) => s.volumeBoostEnabled);
  const toggleVolumeBoost = usePlayerStore((s) => s.toggleVolumeBoost);
  const maxVol = volumeBoostEnabled ? 150 : 100;

  return (
    <div className="flex items-center gap-1 sm:gap-1.5 ml-0.5 sm:ml-1 group shrink-0">
      <button
        onClick={onToggleMute}
        className="p-1.5 sm:p-2 rounded-full hover:bg-white/10 text-neutral-300 hover:text-white ui-press"
        title="Mute / Unmute (M)"
      >
        {muted || volume === 0 ? (
          <VolumeX className="w-4 h-4 text-rose-400" />
        ) : volume < 50 ? (
          <Volume1 className="w-4 h-4" />
        ) : (
          <Volume2 className="w-4 h-4" />
        )}
      </button>

      <div className="w-12 sm:w-16 md:w-20 hidden min-[520px]:flex items-center">
        <input
          type="range"
          min={0}
          max={maxVol}
          aria-label="Volume"
          value={muted ? 0 : volume}
          onChange={(e) => onSetVolume(Number(e.target.value))}
          style={{ accentColor: accentColor }}
          className="w-full h-1 bg-white/20 rounded-lg cursor-pointer origin-center hover:scale-y-125 transition-transform duration-150 ease-[var(--ease-entrance)]"
          title={`Volume: ${muted ? 0 : volume}% (Max ${maxVol}%)`}
        />
      </div>

      <span className="text-[10px] font-mono text-neutral-400 w-8 hidden md:inline tabular-nums">
        {muted ? "0%" : `${volume}%`}
      </span>

      <button
        onClick={() => void toggleVolumeBoost()}
        style={
          volumeBoostEnabled
            ? {
                backgroundColor: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
                color: accentColor,
                borderColor: `color-mix(in srgb, ${accentColor} 45%, transparent)`,
              }
            : undefined
        }
        className={`hidden lg:inline-flex px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ui-press cursor-pointer border ${
          volumeBoostEnabled
            ? ""
            : "bg-white/5 text-neutral-500 hover:text-neutral-300 border-white/10"
        }`}
        title={volumeBoostEnabled ? "Volume Boost ON (Max 150%)" : "Enable Volume Boost (150%)"}
      >
        150%
      </button>
    </div>
  );
}
