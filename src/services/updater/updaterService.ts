import { check, Update } from "@tauri-apps/plugin-updater";
import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export interface UpdateDownloadProgress {
  phase:
    | "fetching_manifest"
    | "downloading"
    | "retrying"
    | "verifying"
    | "installing"
    | "cancelled"
    | "error";
  downloaded: number;
  total: number | null;
  speedBps: number;
  attempt: number;
  maxAttempts: number;
  message?: string;
}

export interface UpdateDownloadInfo {
  version: string;
  url: string;
  notes?: string;
}

export interface UpdateStatus {
  state: "idle" | "checking" | "available" | "downloading" | "up-to-date" | "error";
  currentVersion: string;
  latestVersion?: string;
  releaseNotes?: string;
  downloadProgress?: number;
  errorMessage?: string;
}

export function isNewerVersion(remoteVer?: string, currentVer?: string): boolean {
  if (!remoteVer || !currentVer) return false;
  const cleanRemote = remoteVer.replace(/^v/, "").trim();
  const cleanCurrent = currentVer.replace(/^v/, "").trim();
  if (cleanRemote === cleanCurrent) return false;

  const rParts = cleanRemote.split(".").map((n) => parseInt(n, 10) || 0);
  const cParts = cleanCurrent.split(".").map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < Math.max(rParts.length, cParts.length); i++) {
    const r = rParts[i] || 0;
    const c = cParts[i] || 0;
    if (r > c) return true;
    if (r < c) return false;
  }
  return false;
}

class UpdaterService {
  private activeUpdate: Update | null = null;
  private cachedVersion: string | null = null;
  private lastStatus: UpdateStatus | null = null;

  getLastStatus(): UpdateStatus | null {
    return this.lastStatus;
  }

  setLastStatus(status: UpdateStatus): void {
    this.lastStatus = status;
  }

  hasActiveUpdate(): boolean {
    return this.activeUpdate !== null;
  }

  async getAppVersion(): Promise<string> {
    if (this.cachedVersion) return this.cachedVersion;
    try {
      this.cachedVersion = await getVersion();
      return this.cachedVersion;
    } catch (err) {
      console.warn("Failed to get app version from Tauri:", err);
      return "0.2.1";
    }
  }

  async checkForUpdates(
    onProgress?: (status: UpdateStatus) => void
  ): Promise<UpdateStatus> {
    const currentVersion = await this.getAppVersion();
    try {
      const checkingStatus: UpdateStatus = {
        state: "checking",
        currentVersion,
      };
      this.lastStatus = checkingStatus;
      onProgress?.(checkingStatus);

      const update = await check();

      // Only treat as available if remote version is strictly newer than running version
      if (update?.available && update.version && isNewerVersion(update.version, currentVersion)) {
        this.activeUpdate = update;
        const status: UpdateStatus = {
          state: "available",
          currentVersion: update.currentVersion || currentVersion,
          latestVersion: update.version,
          releaseNotes: update.body,
        };
        this.lastStatus = status;
        onProgress?.(status);
        return status;
      } else {
        this.activeUpdate = null;
        const status: UpdateStatus = {
          state: "up-to-date",
          currentVersion: update?.currentVersion || currentVersion,
        };
        this.lastStatus = status;
        onProgress?.(status);
        return status;
      }
    } catch (err: any) {
      console.warn("Update check failed:", err);
      const status: UpdateStatus = {
        state: "error",
        currentVersion,
        errorMessage: err?.message || String(err),
      };
      this.lastStatus = status;
      onProgress?.(status);
      return status;
    }
  }

  async installUpdate(
    onProgress?: (progress: UpdateDownloadProgress) => void
  ): Promise<void> {
    const unlisten = await listen<UpdateDownloadProgress>(
      "eytaa://update-download-progress",
      (event) => {
        onProgress?.(event.payload);
      }
    );

    try {
      await invoke("download_and_install_resumable");
    } finally {
      unlisten();
    }
  }

  async cancelDownload(): Promise<void> {
    await invoke("cancel_resumable_update");
  }

  async getDownloadInfo(): Promise<UpdateDownloadInfo> {
    return invoke<UpdateDownloadInfo>("get_update_download_info");
  }
}

export const updaterService = new UpdaterService();
