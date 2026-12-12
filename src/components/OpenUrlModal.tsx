import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Link2, X, Loader2, Download, CheckCircle2 } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../stores/playerStore";
import { useThemeStore } from "../stores/themeStore";

interface YtDlpResult {
  title: string;
  stream_url: string;
  audio_url?: string | null;
  user_agent?: string | null;
  entries: Array<{ title: string; url: string }>;
}

const PROTOCOL_HINT = /^(https?|rtsp|rtmp|mms|ftp|udp|tcp|srt|hls):/i;

export function OpenUrlModal() {
  const { isUrlModalOpen, toggleUrlModal, openUrl } = usePlayerStore(
    useShallow((s) => ({
      isUrlModalOpen: s.isUrlModalOpen,
      toggleUrlModal: s.toggleUrlModal,
      openUrl: s.openUrl,
    })),
  );
  const { accentColor, accentText } = useThemeStore(
    useShallow((s) => ({
      accentColor: s.accentColor,
      accentText: s.accentText,
    })),
  );

  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [useYtDlp, setUseYtDlp] = useState(false);
  const [maxHeight, setMaxHeight] = useState<720 | 1080 | 2160>(1080);
  const [resolving, setResolving] = useState(false);
  const [ytDlpInstalled, setYtDlpInstalled] = useState<boolean | null>(null);
  const [installingYtDlp, setInstallingYtDlp] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isUrlModalOpen && useYtDlp && ytDlpInstalled === null) {
      invoke<boolean>("check_ytdlp_status")
        .then(setYtDlpInstalled)
        .catch(() => setYtDlpInstalled(false));
    }
  }, [isUrlModalOpen, useYtDlp, ytDlpInstalled]);

  const handleInstallYtDlp = async () => {
    setInstallingYtDlp(true);
    setError(null);
    try {
      await invoke<string>("install_ytdlp");
      setYtDlpInstalled(true);
    } catch (err) {
      setError(`Failed to install yt-dlp: ${String(err)}`);
    } finally {
      setInstallingYtDlp(false);
    }
  };

  useEffect(() => {
    if (isUrlModalOpen) {
      setValue("");
      setError(null);
      const t = window.setTimeout(() => inputRef.current?.focus(), 50);
      return () => window.clearTimeout(t);
    }
  }, [isUrlModalOpen]);

  if (!isUrlModalOpen) return null;

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Enter a stream URL");
      return;
    }
    if (/\s/.test(trimmed)) {
      setError("URLs cannot contain spaces");
      return;
    }
    const normalized = PROTOCOL_HINT.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      new URL(normalized);
    } catch {
      setError("That does not look like a valid URL");
      return;
    }

    if (useYtDlp) {
      setResolving(true);
      setError(null);
      try {
        const res = await invoke<YtDlpResult>("resolve_ytdlp_stream", {
          url: normalized,
          maxHeight,
        });
        if (res.entries && res.entries.length > 0) {
          usePlayerStore.setState({
            playlist: res.entries.map((e, i) => ({
              id: `${Date.now()}-${i}`,
              filePath: e.url,
              title: e.title,
            })),
            currentPlaylistIndex: 0,
          });
          const firstResolved = await invoke<YtDlpResult>("resolve_ytdlp_stream", {
            url: res.entries[0].url,
            maxHeight,
          });
          await openUrl(firstResolved.stream_url, {
            title: firstResolved.title || res.entries[0].title,
            audioUrl: firstResolved.audio_url ?? undefined,
            userAgent: firstResolved.user_agent ?? undefined,
          });
        } else {
          await openUrl(res.stream_url, {
            title: res.title,
            audioUrl: res.audio_url ?? undefined,
            userAgent: res.user_agent ?? undefined,
          });
        }
        toggleUrlModal(false);
      } catch (err) {
        setError(String(err));
      } finally {
        setResolving(false);
      }
      return;
    }

    await openUrl(normalized);
    toggleUrlModal(false);
  };

  const close = () => toggleUrlModal(false);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-neutral-950/96 backdrop-blur-2xl shadow-2xl p-5 animate-in fade-in zoom-in-95 duration-150"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Link2 style={{ color: accentColor }} className="w-4 h-4" />
            <span className="text-sm font-semibold text-neutral-100">Open Network Stream</span>
          </div>
          <button
            onClick={close}
            className="p-1 rounded-lg hover:bg-white/[0.08] text-neutral-400 hover:text-white transition duration-150 cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[11px] text-neutral-400 mb-3.5 leading-relaxed">
          Paste a direct media URL or streaming link. Supported schemes include
          HTTPS, RTSP, RTMP, HLS, SRT, and UDP.
        </p>

        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
            if (e.key === "Escape") close();
          }}
          placeholder="https://example.com/stream.m3u8"
          style={{ borderColor: error ? "#f87171" : value ? accentColor : undefined }}
          className="w-full bg-white/[0.05] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:bg-white/[0.08] transition duration-150 font-mono"
        />

        {error && <div className="text-[11px] text-rose-400 mt-2 font-sans">{error}</div>}

        <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08]">
          <label className="flex items-center gap-2 text-xs text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={useYtDlp}
              onChange={(e) => setUseYtDlp(e.target.checked)}
              style={{ accentColor }}
              className="w-3.5 h-3.5 rounded cursor-pointer"
            />
            <span>Resolve via yt-dlp (YouTube / Playlists)</span>
          </label>
          {useYtDlp && (
            <select
              value={maxHeight}
              onChange={(e) => setMaxHeight(Number(e.target.value) as 720 | 1080 | 2160)}
              className="bg-neutral-900 border border-white/15 rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none"
            >
              <option value={720}>720p</option>
              <option value={1080}>1080p</option>
              <option value={2160}>4K</option>
            </select>
          )}
        </div>

        {useYtDlp && ytDlpInstalled === false && (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
            <span className="text-[11px] text-amber-200">
              yt-dlp is required for web/playlist URLs.
            </span>
            <button
              type="button"
              onClick={() => void handleInstallYtDlp()}
              disabled={installingYtDlp}
              style={{ backgroundColor: accentColor, color: accentText }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold hover:brightness-110 disabled:opacity-60 transition cursor-pointer shrink-0"
            >
              {installingYtDlp ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Download className="w-3 h-3" />
              )}
              <span>{installingYtDlp ? "Downloading..." : "Install yt-dlp"}</span>
            </button>
          </div>
        )}

        {useYtDlp && ytDlpInstalled === true && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-400 px-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>yt-dlp ready</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 mt-4 pt-1">
          <button
            onClick={close}
            className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-neutral-300 hover:bg-white/[0.08] hover:text-white transition duration-150 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={resolving}
            style={{
              backgroundColor: accentColor,
              color: accentText,
            }}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold hover:brightness-110 active:scale-[0.98] disabled:opacity-60 transition duration-150 cursor-pointer shadow-xs"
          >
            {resolving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{resolving ? "Resolving..." : "Open Stream"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
