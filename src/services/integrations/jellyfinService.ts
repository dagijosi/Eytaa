import { storageService } from "../storage/storageService";

export interface JellyfinConfig {
  serverUrl: string;
  apiKey: string;
  userId?: string;
}

export interface JellyfinItem {
  Id: string;
  Name: string;
  Type: "Movie" | "Series" | "Episode" | string;
  ProductionYear?: number;
  SeriesName?: string;
  ParentIndexNumber?: number;
  IndexNumber?: number;
  RunTimeTicks?: number;
}

const PREF_KEY = "jellyfinConfig";

export const jellyfinService = {
  async getConfig(): Promise<JellyfinConfig | null> {
    const cfg = await storageService.getPreference<JellyfinConfig>(PREF_KEY);
    if (!cfg || !cfg.serverUrl || !cfg.apiKey) return null;
    return cfg;
  },

  async saveConfig(cfg: JellyfinConfig): Promise<void> {
    const normalized: JellyfinConfig = {
      serverUrl: cfg.serverUrl.trim().replace(/\/+$/, ""),
      apiKey: cfg.apiKey.trim(),
      userId: cfg.userId?.trim(),
    };
    await storageService.setPreference(PREF_KEY, normalized);
  },

  async fetchLibraryItems(cfg: JellyfinConfig, limit = 40): Promise<JellyfinItem[]> {
    const base = cfg.serverUrl.replace(/\/+$/, "");
    const headers = {
      "X-Emby-Token": cfg.apiKey,
      Accept: "application/json",
    };

    const userPath = cfg.userId ? `/Users/${encodeURIComponent(cfg.userId)}` : "";
    const url = `${base}${userPath}/Items?IncludeItemTypes=Movie,Episode&Recursive=true&SortBy=DateCreated&SortOrder=Descending&Limit=${limit}`;
    const res = await fetch(url, { headers });
    if (!res.ok) {
      throw new Error(`Jellyfin HTTP ${res.status}`);
    }
    const data = (await res.json()) as { Items?: JellyfinItem[] };
    return data.Items || [];
  },

  getStreamUrl(cfg: JellyfinConfig, itemId: string): string {
    const base = cfg.serverUrl.replace(/\/+$/, "");
    return `${base}/Videos/${encodeURIComponent(itemId)}/stream?static=true&api_key=${encodeURIComponent(cfg.apiKey)}`;
  },
};
