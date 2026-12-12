import { useEffect, useMemo, useRef, useState } from "react";
import { X, Search, FileText, FolderOpen, ArrowDownToLine } from "lucide-react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { exists, readTextFile } from "@tauri-apps/plugin-fs";
import { usePlayerStore } from "../stores/playerStore";
import { useThemeStore } from "../stores/themeStore";
import { parseSubtitleContent, type SubtitleCue } from "../utils/subtitleParser";
import { formatSeconds } from "./controlBar/shared";

const SUB_EXTS = [".srt", ".vtt", ".ass", ".ssa", ".en.srt", ".eng.srt"];

export function SubtitleTranscriptDrawer() {
  const { accentColor, accentText } = useThemeStore();
  const isOpen = usePlayerStore((s) => s.isTranscriptOpen);
  const toggleTranscriptDrawer = usePlayerStore((s) => s.toggleTranscriptDrawer);
  const filePath = usePlayerStore((s) => s.mediaMetadata?.filePath);
  const currentTime = usePlayerStore((s) => s.currentTime);
  const seek = usePlayerStore((s) => s.seek);
  const showOSD = usePlayerStore((s) => s.showOSD);

  const [cues, setCues] = useState<SubtitleCue[]>([]);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const activeCueRef = useRef<HTMLButtonElement | null>(null);

  // Auto-detect matching sidecar subtitle file when media changes
  useEffect(() => {
    if (!isOpen || !filePath) return;
    const dotIdx = filePath.lastIndexOf(".");
    if (dotIdx <= 0) return;
    const stem = filePath.slice(0, dotIdx);

    let cancelled = false;
    (async () => {
      for (const ext of SUB_EXTS) {
        const candidate = `${stem}${ext}`;
        try {
          if (await exists(candidate)) {
            const text = await readTextFile(candidate);
            if (!cancelled) {
              setCues(parseSubtitleContent(text));
              setLoadedSource(candidate.split(/[/\\]/).pop() || candidate);
            }
            return;
          }
        } catch {
          // ignore unreadable candidate
        }
      }
      if (!cancelled && loadedSource === null) {
        setCues([]);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, filePath, loadedSource]);

  // Reset loaded transcript when media file changes
  useEffect(() => {
    setCues([]);
    setLoadedSource(null);
    setQuery("");
  }, [filePath]);

  const filteredCues = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cues;
    return cues.filter((c) => c.text.toLowerCase().includes(q));
  }, [cues, query]);

  const activeCueId = useMemo(() => {
    const found = cues.find((c) => currentTime >= c.startTime && currentTime <= c.endTime);
    return found?.id ?? null;
  }, [cues, currentTime]);

  useEffect(() => {
    if (autoScroll && activeCueRef.current) {
      activeCueRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeCueId, autoScroll]);

  const handleLoadSubtitleFile = async () => {
    try {
      const selected = await openDialog({
        multiple: false,
        directory: false,
        filters: [{ name: "Subtitles", extensions: ["srt", "vtt", "ass", "ssa"] }],
      });
      if (selected && typeof selected === "string") {
        const text = await readTextFile(selected);
        const parsed = parseSubtitleContent(text);
        setCues(parsed);
        setLoadedSource(selected.split(/[/\\]/).pop() || selected);
        showOSD(`Transcript loaded (${parsed.length} lines)`);
      }
    } catch (err) {
      console.warn("Failed to load subtitle transcript:", err);
      showOSD("Could not read subtitle file");
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="Subtitle Transcript"
      className="fixed top-10 right-3 bottom-20 w-80 sm:w-96 z-40 rounded-2xl bg-neutral-950/92 border border-white/15 backdrop-blur-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto animate-in fade-in slide-in-from-right-4 duration-200"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white truncate">Subtitle Transcript</h3>
            <p className="text-[10px] text-neutral-400 truncate">
              {loadedSource || "No sidecar .srt/.vtt/.ass loaded"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoScroll((v) => !v)}
            title="Auto-scroll to current dialogue"
            className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
              autoScroll
                ? "bg-white/15 text-white"
                : "text-neutral-400 hover:text-white hover:bg-white/10"
            }`}
          >
            <ArrowDownToLine className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleLoadSubtitleFile()}
            title="Load external .srt / .vtt / .ass file"
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toggleTranscriptDrawer(false)}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="px-3 py-2 border-b border-white/10">
        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-white/5 border border-white/10">
          <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search spoken dialogue..."
            className="w-full bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="text-[10px] text-neutral-400 hover:text-white cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Cue List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {cues.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3">
            <FileText className="w-8 h-8 text-neutral-600" />
            <p className="text-xs text-neutral-400 leading-relaxed">
              No sidecar subtitle file found next to this video. Load an `.srt`, `.vtt`, or `.ass` file to search and jump to any line.
            </p>
            <button
              type="button"
              onClick={() => void handleLoadSubtitleFile()}
              style={{ backgroundColor: accentColor, color: accentText }}
              className="px-3 py-1.5 rounded-lg text-xs font-bold hover:brightness-110 transition cursor-pointer"
            >
              Load Subtitle File
            </button>
          </div>
        ) : filteredCues.length === 0 ? (
          <p className="text-xs text-neutral-500 text-center py-8">
            No dialogue matching &ldquo;{query}&rdquo;
          </p>
        ) : (
          filteredCues.map((cue) => {
            const isActive = cue.id === activeCueId;
            return (
              <button
                key={cue.id}
                ref={isActive ? activeCueRef : undefined}
                type="button"
                onClick={() => void seek(cue.startTime)}
                className={`w-full text-left px-2.5 py-2 rounded-xl transition flex items-start gap-2.5 cursor-pointer ${
                  isActive
                    ? "bg-white/15 border border-white/20"
                    : "hover:bg-white/5 border border-transparent"
                }`}
              >
                <span
                  style={isActive ? { color: accentColor } : undefined}
                  className="text-[10px] font-mono text-neutral-500 shrink-0 mt-0.5"
                >
                  {formatSeconds(cue.startTime)}
                </span>
                <span className="text-xs text-neutral-200 leading-snug whitespace-pre-line">
                  {cue.text}
                </span>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
