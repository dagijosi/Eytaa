import { storageService } from "../storage/storageService";

export interface TraktConfig {
  clientId: string;
  accessToken: string;
  enabled: boolean;
}

const PREF_KEY = "traktConfig";

export const traktService = {
  async getConfig(): Promise<TraktConfig | null> {
    return storageService.getPreference<TraktConfig>(PREF_KEY);
  },

  async saveConfig(cfg: TraktConfig): Promise<void> {
    await storageService.setPreference(PREF_KEY, {
      clientId: cfg.clientId.trim(),
      accessToken: cfg.accessToken.trim(),
      enabled: cfg.enabled,
    });
  },

  async scrobble(
    action: "start" | "pause" | "stop",
    title: string,
    progressPercent: number,
  ): Promise<boolean> {
    const cfg = await this.getConfig();
    if (!cfg || !cfg.enabled || !cfg.clientId || !cfg.accessToken) return false;

    const clamped = Math.max(0, Math.min(100, Math.round(progressPercent)));
    try {
      const res = await fetch(`https://api.trakt.tv/scrobble/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "trakt-api-version": "2",
          "trakt-api-key": cfg.clientId,
          Authorization: `Bearer ${cfg.accessToken}`,
        },
        body: JSON.stringify({
          movie: { title },
          progress: clamped,
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  },
};
