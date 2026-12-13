import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Pause,
  RefreshCw,
} from "lucide-react";
import { openUrl } from "@tauri-apps/plugin-opener";
import {
  updaterService,
  UpdateDownloadProgress,
  UpdateStatus,
  isNewerVersion,
} from "../../services/updater/updaterService";

function formatBytesMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatSpeed(bps: number): string {
  if (bps <= 0) return "";
  if (bps >= 1024 * 1024) {
    return `${(bps / (1024 * 1024)).toFixed(1)} MB/s`;
  }
  return `${Math.round(bps / 1024)} KB/s`;
}
import { usePlayerStore } from "../../stores/playerStore";
import { EytaaLogo } from "../EytaaLogo";

interface UpdateSettingsProps {
  accentColor: string;
  accentGlow: string;
  accentText: string;
  appVersion: string;
  autoCheckUpdates: boolean;
  toggleAutoCheckUpdates: (enabled?: boolean) => Promise<void>;
}

export function UpdateSettings({
  accentColor,
  accentGlow,
  accentText,
  appVersion,
  autoCheckUpdates,
  toggleAutoCheckUpdates,
}: UpdateSettingsProps) {
  const availableUpdate = usePlayerStore((s) => s.availableUpdate);

  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>(() => {
    const last = updaterService.getLastStatus();
    if (
      last &&
      last.state === "available" &&
      last.latestVersion &&
      isNewerVersion(last.latestVersion, appVersion)
    ) {
      return last;
    }
    if (last && last.state === "up-to-date") {
      return last;
    }
    const storeAvail = usePlayerStore.getState().availableUpdate;
    if (storeAvail?.version && isNewerVersion(storeAvail.version, appVersion)) {
      return {
        state: "available",
        currentVersion: appVersion,
        latestVersion: storeAvail.version,
        releaseNotes: storeAvail.releaseNotes,
      };
    }
    return {
      state: "idle",
      currentVersion: appVersion,
    };
  });

  const [isInstallingUpdate, setIsInstallingUpdate] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadPaused, setDownloadPaused] = useState(false);
  const [installProgress, setInstallProgress] = useState<UpdateDownloadProgress>({
    phase: "fetching_manifest",
    downloaded: 0,
    total: null,
    speedBps: 0,
    attempt: 1,
    maxAttempts: 15,
  });

  const handleCheckUpdate = async () => {
    setDownloadError(null);
    setDownloadPaused(false);
    await updaterService.checkForUpdates((status) => {
      setUpdateStatus(status);
      if (status.state === "available" && status.latestVersion) {
        usePlayerStore.setState({
          availableUpdate: {
            version: status.latestVersion,
            releaseNotes: status.releaseNotes,
          },
        });
      } else if (status.state === "up-to-date") {
        usePlayerStore.setState({ availableUpdate: null, showUpdateToast: false });
      }
    });
  };

  const handleInstallUpdate = async () => {
    setIsInstallingUpdate(true);
    setDownloadError(null);
    setDownloadPaused(false);
    setInstallProgress({
      phase: "fetching_manifest",
      downloaded: 0,
      total: null,
      speedBps: 0,
      attempt: 1,
      maxAttempts: 15,
      message: "Connecting to release server...",
    });
    try {
      await updaterService.installUpdate((progress) => {
        setInstallProgress(progress);
      });
    } catch (err: any) {
      const msg = err?.message || String(err);
      setIsInstallingUpdate(false);
      if (msg.toLowerCase().includes("cancelled")) {
        setDownloadPaused(true);
      } else {
        setDownloadError(msg);
      }
    }
  };

  const handlePauseDownload = async () => {
    try {
      await updaterService.cancelDownload();
    } catch {
      // Ignore if already stopped
    }
  };

  const handleDownloadInBrowser = async () => {
    try {
      const info = await updaterService.getDownloadInfo();
      await openUrl(info.url);
    } catch {
      const fallback = "https://github.com/dagijosi/Eytaa/releases/latest";
      try {
        await openUrl(fallback);
      } catch {
        window.open(fallback, "_blank");
      }
    }
  };

  // Synchronize with updaterService cached status or store's availableUpdate on mount/change
  useEffect(() => {
    const last = updaterService.getLastStatus();
    if (
      last &&
      last.state === "available" &&
      last.latestVersion &&
      isNewerVersion(last.latestVersion, appVersion)
    ) {
      setUpdateStatus(last);
    } else if (last && last.state === "up-to-date") {
      setUpdateStatus(last);
    } else if (availableUpdate?.version && isNewerVersion(availableUpdate.version, appVersion)) {
      setUpdateStatus({
        state: "available",
        currentVersion: appVersion,
        latestVersion: availableUpdate.version,
        releaseNotes: availableUpdate.releaseNotes,
      });
    } else if (appVersion && availableUpdate?.version && !isNewerVersion(availableUpdate.version, appVersion)) {
      setUpdateStatus({
        state: "up-to-date",
        currentVersion: appVersion,
      });
      usePlayerStore.setState({ availableUpdate: null, showUpdateToast: false });
    } else if (!appVersion) {
      updaterService.getAppVersion().then((v) => {
        setUpdateStatus((prev) => ({ ...prev, currentVersion: v }));
      });
    }
  }, [availableUpdate, appVersion]);

  return (
    <div className="space-y-5">
      {/* Brand & Version Card */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 flex items-center justify-center shrink-0">
            <EytaaLogo className="w-full h-full" variant="color" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-black tracking-wider text-white uppercase font-sans">
                EYTAA
              </span>
              <span
                style={{
                  backgroundColor: accentColor,
                  color: accentText,
                  borderColor: accentColor,
                  boxShadow: `0 2px 8px ${accentGlow}`,
                }}
                className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border"
              >
                v{appVersion}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Every story, in view • Powered by Tauri 2 and libmpv
            </p>
          </div>
        </div>

        <button
          onClick={async () => {
            try {
              await openUrl("https://github.com/dagijosi/Eytaa");
            } catch {
              window.open("https://github.com/dagijosi/Eytaa", "_blank");
            }
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 text-xs font-semibold transition active:scale-95"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>GitHub Repository</span>
        </button>
      </div>

      {/* Updater Status Card */}
      <div
        style={{
          borderColor:
            updateStatus.state === "available"
              ? `${accentColor}70`
              : "rgba(255, 255, 255, 0.08)",
          background:
            updateStatus.state === "available"
              ? `linear-gradient(to right, ${accentGlow}, transparent)`
              : "rgba(255, 255, 255, 0.03)",
        }}
        className="p-5 rounded-2xl border space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Software Updates
              </span>
              <span className="text-[10px] font-mono text-neutral-400 bg-white/5 px-2 py-0.5 rounded-md border border-white/5">
                Current: <strong className="text-neutral-200">v{appVersion}</strong>
              </span>
            </div>

            <div className="text-sm font-bold text-white mt-1.5 flex items-center gap-2">
              {updateStatus.state === "checking" && "Checking GitHub Releases..."}
              {updateStatus.state === "up-to-date" && (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>You're all up to date</span>
                </>
              )}
              {updateStatus.state === "available" && (
                <>
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Update Available: v{updateStatus.latestVersion}</span>
                </>
              )}
              {updateStatus.state === "error" && (
                <>
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                  <span>Unable to check for updates</span>
                </>
              )}
              {updateStatus.state === "idle" && "Check for the latest version"}
            </div>
            <p className="text-xs text-neutral-400 mt-1">
              {updateStatus.state === "up-to-date" &&
                `EYTAA v${updateStatus.currentVersion || appVersion} is currently the latest version released on GitHub.`}
              {updateStatus.state === "available" &&
                `A newer version (v${updateStatus.latestVersion}) of EYTAA is available on GitHub Releases.`}
              {updateStatus.state === "error" &&
                (updateStatus.errorMessage ||
                  "Could not reach GitHub Releases. Ensure your network is connected or check the repository.")}
              {updateStatus.state === "idle" &&
                "Connects directly to github.com/dagijosi/Eytaa to verify signed release builds."}
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            {updateStatus.state === "available" ? (
              isInstallingUpdate ? (
                <button
                  onClick={handlePauseDownload}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/15 text-neutral-200 border border-white/10 transition active:scale-95"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={handleDownloadInBrowser}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white border border-white/10 transition active:scale-95"
                    title="Open direct installer link in your web browser"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Browser</span>
                  </button>
                  <button
                    onClick={handleInstallUpdate}
                    style={{
                      backgroundColor: accentColor,
                      color: accentText,
                      boxShadow: `0 4px 16px ${accentGlow}`,
                    }}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition hover:brightness-110 active:scale-95"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {downloadPaused || downloadError
                        ? "Resume & Install"
                        : "Install & Relaunch"}
                    </span>
                  </button>
                </>
              )
            ) : (
              <button
                onClick={handleCheckUpdate}
                disabled={updateStatus.state === "checking"}
                style={{
                  backgroundColor: accentColor,
                  color: accentText,
                  boxShadow: `0 2px 10px ${accentGlow}`,
                }}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition hover:brightness-110 active:scale-95 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    updateStatus.state === "checking" ? "animate-spin" : ""
                  }`}
                />
                <span>
                  {updateStatus.state === "checking"
                    ? "Checking..."
                    : "Check for Updates"}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Live Download Progress bar if installing */}
        {isInstallingUpdate && (
          <div className="space-y-1.5 pt-2 border-t border-white/5">
            <div className="flex justify-between items-center gap-2 text-xs font-mono text-neutral-300">
              <span className="truncate">
                {installProgress.phase === "fetching_manifest" &&
                  (installProgress.message || "Connecting to release server...")}
                {installProgress.phase === "downloading" &&
                  (installProgress.total
                    ? `Downloading ${formatBytesMB(installProgress.downloaded)} / ${formatBytesMB(installProgress.total)}`
                    : `Downloading ${formatBytesMB(installProgress.downloaded)}...`)}
                {installProgress.phase === "retrying" && (
                  <span className="text-amber-300">
                    {installProgress.message || "Connection interrupted — resuming..."}
                  </span>
                )}
                {installProgress.phase === "verifying" &&
                  "Verifying release signature..."}
                {installProgress.phase === "installing" &&
                  "Launching installer..."}
              </span>
              <span className="shrink-0 text-neutral-400">
                {installProgress.phase === "downloading" && installProgress.speedBps > 0
                  ? `${formatSpeed(installProgress.speedBps)} • `
                  : ""}
                {installProgress.total && installProgress.phase !== "fetching_manifest"
                  ? `${Math.min(100, Math.round((installProgress.downloaded / installProgress.total) * 100))}%`
                  : "..."}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                style={{
                  width:
                    installProgress.phase === "verifying" || installProgress.phase === "installing"
                      ? "100%"
                      : installProgress.total
                        ? `${Math.min(100, (installProgress.downloaded / installProgress.total) * 100)}%`
                        : "35%",
                  backgroundColor:
                    installProgress.phase === "retrying" ? "#f59e0b" : accentColor,
                }}
                className="h-full rounded-full transition-all duration-150"
              />
            </div>
          </div>
        )}

        {/* Paused or Download Error Banner (preserves resume state) */}
        {!isInstallingUpdate && (downloadPaused || downloadError) && (
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-start gap-2.5 text-xs">
            <AlertCircle
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                downloadPaused ? "text-amber-400" : "text-rose-400"
              }`}
            />
            <div className="space-y-1 text-neutral-300">
              <div className="font-semibold text-white">
                {downloadPaused
                  ? "Download paused"
                  : "Download interrupted"}
              </div>
              <p className="text-neutral-400 leading-relaxed">
                {downloadPaused
                  ? "Your downloaded progress is saved. Click Resume & Install whenever you're ready, or use Browser to download via your web browser."
                  : downloadError}
              </p>
            </div>
          </div>
        )}

        {/* Release Notes if update available */}
        {updateStatus.state === "available" && updateStatus.releaseNotes && (
          <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 space-y-1.5 text-xs text-neutral-300">
            <div className="font-bold text-white text-[11px] uppercase tracking-wider">
              Release Notes (v{updateStatus.latestVersion})
            </div>
            <div className="font-mono text-[11px] whitespace-pre-wrap text-neutral-400 max-h-36 overflow-y-auto">
              {updateStatus.releaseNotes}
            </div>
          </div>
        )}
      </div>

      {/* Automatic Update Background Preference */}
      <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5">
        <div>
          <div className="font-medium text-neutral-200 text-xs">
            Automatic Update Checks
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            Check quietly once every 24 hours. If an update is detected, displays a subtle, auto-dismissing toast that never interrupts active playback.
          </p>
        </div>
        <input
          type="checkbox"
          checked={autoCheckUpdates}
          onChange={(e) => toggleAutoCheckUpdates(e.target.checked)}
          style={{ accentColor }}
          className="w-4 h-4 rounded bg-neutral-800 border-white/20 focus:ring-0 focus:ring-offset-0 cursor-pointer ml-4"
        />
      </div>

      {/* GitHub Releases Info & Instructions */}
      <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
        <div className="text-xs font-bold uppercase tracking-wider text-neutral-300">
          Automated GitHub Releases Workflow
        </div>
        <p className="text-xs text-neutral-400 leading-relaxed">
          EYTAA uses GitHub Actions to automatically compile Windows installers and publish releases.
          When you push a git tag like <code className="text-amber-400 px-1 py-0.5 rounded bg-black/40 font-mono">v{appVersion}</code> to <span className="text-white font-medium">dagijosi/Eytaa</span>, the CI pipeline builds the signed executable and <code className="text-neutral-300 font-mono">latest.json</code> manifest so all running apps can update in place with one click.
        </p>
        <div className="pt-2 flex items-center gap-3 text-xs">
          <button
            onClick={async () => {
              try {
                await openUrl("https://github.com/dagijosi/Eytaa/releases");
              } catch {
                window.open("https://github.com/dagijosi/Eytaa/releases", "_blank");
              }
            }}
            style={{ color: accentColor }}
            className="flex items-center gap-1 hover:brightness-110 transition font-semibold"
          >
            <Download className="w-3.5 h-3.5" />
            <span>View Releases on GitHub</span>
          </button>
          <span className="text-neutral-600">•</span>
          <button
            onClick={async () => {
              try {
                await openUrl("https://github.com/dagijosi/Eytaa/actions");
              } catch {
                window.open("https://github.com/dagijosi/Eytaa/actions", "_blank");
              }
            }}
            className="flex items-center gap-1 text-neutral-400 hover:text-white transition"
          >
            <span>View GitHub Actions Workflows</span>
          </button>
        </div>
      </div>
    </div>
  );
}
