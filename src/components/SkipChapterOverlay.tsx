import { useEffect, useMemo, useState } from "react";
import { SkipForward, X } from "lucide-react";
import { usePlayerStore } from "../stores/playerStore";
import { useThemeStore } from "../stores/themeStore";
import { findSkippableChapter } from "../utils/chapterSkip";

export function SkipChapterOverlay() {
  const { accentColor, accentText } = useThemeStore();
  const chapters = usePlayerStore((s) => s.chapters);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const duration = usePlayerStore((s) => s.duration);
  const status = usePlayerStore((s) => s.status);
  const seek = usePlayerStore((s) => s.seek);
  const showOSD = usePlayerStore((s) => s.showOSD);
  const autoSkipIntro = usePlayerStore((s) => s.autoSkipIntro);
  const nextEpisodePrompt = usePlayerStore((s) => s.nextEpisodePrompt);
  const filePath = usePlayerStore((s) => s.mediaMetadata?.filePath);

  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const [autoSkippedKey, setAutoSkippedKey] = useState<string | null>(null);

  const skippable = useMemo(
    () => findSkippableChapter(chapters, currentTime, duration),
    [chapters, currentTime, duration],
  );

  const activeKey = skippable && filePath ? `${filePath}::${skippable.index}` : null;

  useEffect(() => {
    setDismissedKey(null);
    setAutoSkippedKey(null);
  }, [filePath]);

  useEffect(() => {
    if (
      !autoSkipIntro ||
      !skippable ||
      skippable.type !== "intro" ||
      !activeKey ||
      autoSkippedKey === activeKey ||
      dismissedKey === activeKey ||
      status !== "playing"
    ) {
      return;
    }
    setAutoSkippedKey(activeKey);
    void seek(skippable.targetTime);
    showOSD(`Auto-skipped ${skippable.title}`);
  }, [autoSkipIntro, skippable, activeKey, autoSkippedKey, dismissedKey, status, seek, showOSD]);

  if (!skippable || !activeKey || dismissedKey === activeKey || nextEpisodePrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-20 right-6 z-40 pointer-events-auto animate-in fade-in slide-in-from-bottom-3 duration-200">
      <div className="flex items-center gap-1.5 bg-neutral-900/95 border border-white/15 rounded-xl p-1.5 shadow-2xl backdrop-blur-xl">
        <button
          onClick={() => {
            void seek(skippable.targetTime);
            showOSD(`Skipped ${skippable.title}`);
          }}
          style={{ backgroundColor: accentColor, color: accentText }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold tracking-wide hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>{skippable.label}</span>
        </button>
        <button
          onClick={() => setDismissedKey(activeKey)}
          title="Dismiss"
          className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
