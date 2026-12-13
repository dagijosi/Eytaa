import {
  init,
  destroy,
  command,
  setProperty,
  getProperty,
  observeProperties,
  listenEvents,
  MpvObservableProperty,
  MpvEvent,
} from "tauri-plugin-libmpv-api";
import type { UnlistenFn } from "@tauri-apps/api/event";
import {
  MediaPlayerService,
  PlayerState,
  PlayerError,
  TrackInfo,
  MediaMetadata,
  ChapterInfo,
  VideoFitMode,
  VideoAspectOverride,
} from "./types";
import { formatMediaTitle } from "../../utils/mediaTitle";

const OBSERVED_PROPERTIES = [
  ["pause", "flag"],
  ["time-pos", "double", "none"],
  ["duration", "double", "none"],
  ["volume", "double"],
  ["mute", "flag"],
  ["speed", "double"],
  ["media-title", "string", "none"],
  ["filename", "string", "none"],
  ["path", "string", "none"],
  ["track-list", "node", "none"],
  ["eof-reached", "flag"],
  ["vid", "string", "none"],
  ["aid", "string", "none"],
  ["sid", "string", "none"],
  ["hwdec-current", "string", "none"],
  ["chapter-list", "node", "none"],
  ["chapter", "double", "none"],
] as const satisfies MpvObservableProperty[];

const PREFERRED_SUBTITLE_LANGS: Array<{ code: string; label: string }> = [
  { code: "en", label: "english" },
  { code: "ar", label: "arabic" },
];

export class MpvPlayerService implements MediaPlayerService {
  private state: PlayerState = {
    status: "idle",
    currentTime: 0,
    duration: 0,
    volume: 100,
    muted: false,
    playbackRate: 1.0,
    audioTracks: [],
    subtitleTracks: [],
    currentAudioTrackId: undefined,
    currentSubtitleTrackId: undefined,
    chapters: [],
    currentChapterIndex: -1,
    mediaMetadata: null,
    error: null,
    isInitialized: false,
  };

  private listeners: Set<(state: PlayerState) => void> = new Set();
  private endFileListeners: Set<(reason: string) => void> = new Set();
  private hwdecFallbackListeners: Set<(filePath: string) => void> = new Set();
  private hasFiredEofForCurrent = false;
  private unlistenProperties: UnlistenFn | null = null;
  private unlistenEvents: UnlistenFn | null = null;
  private initializingPromise: Promise<void> | null = null;
  private lastLoadedPath: string | null = null;
  private hwdecFallbackAttempted = false;
  private autoSelectGeneration = 0;
  private autoSelectTimers: ReturnType<typeof setTimeout>[] = [];
  private lastTimePosDispatch = 0;
  private pendingAudioUrl: string | null = null;
  private currentVideoFit: VideoFitMode = "fit";
  private currentAspectOverride: VideoAspectOverride = "auto";

  public async initialize(): Promise<void> {
    if (this.state.isInitialized) {
      return;
    }

    if (this.initializingPromise) {
      return this.initializingPromise;
    }

    this.initializingPromise = (async () => {
      try {
        const storedVo = (() => {
          try {
            return localStorage.getItem("eytaa_video_vo") || "gpu";
          } catch {
            return "gpu";
          }
        })();

        await init({
          initialOptions: {
            vo: storedVo,
            hwdec: "auto-safe",
            "video-sync": "audio",
            "vd-lavc-dr": "yes",
            "keep-open": "no",
            "force-window": "yes",
            keepaspect: "yes",
            panscan: "0.0",
            "video-aspect-override": "-1",
            "video-zoom": "0",
            "video-unscaled": "no",
            "audio-client-name": "EYTAA",
            "sub-pos": "88",
            "sub-margin-y": "65",
            "sub-use-margins": "yes",
            "sub-ass-override": "force",
            "slang": "en,ar",
            "demuxer-mkv-subtitle-preroll": "yes",
            "osd-bar": "no",
            "osd-on-seek": "no",
            "osd-level": "0",
          },
          observedProperties: OBSERVED_PROPERTIES,
        });

        this.unlistenProperties = await observeProperties(
          OBSERVED_PROPERTIES,
          ({ name, data }) => {
            this.handlePropertyChange(name, data);
          },
        );

        this.unlistenEvents = await listenEvents((event: MpvEvent) => {
          this.handleMpvEvent(event);
        });

        this.updateState({
          isInitialized: true,
          status: "idle",
          error: null,
        });
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error ? err.message : String(err ?? "Unknown error");
        const playerError: PlayerError = {
          code: "INITIALIZATION_FAILED",
          message: `Failed to initialize MPV engine: ${errorMsg}`,
          details: err,
        };
        this.updateState({ error: playerError, status: "error" });
        throw playerError;
      } finally {
        this.initializingPromise = null;
      }
    })();

    return this.initializingPromise;
  }

  private handlePropertyChange(name: string, data: unknown): void {
    switch (name) {
      case "pause": {
        const isPaused = Boolean(data);
        if (this.state.status === "playing" || this.state.status === "paused") {
          this.lastTimePosDispatch = 0;
          this.updateState({ status: isPaused ? "paused" : "playing" });
        }
        break;
      }
      case "time-pos": {
        if (typeof data === "number") {
          const time = Math.max(0, data);
          this.state.currentTime = time;
          const now = performance.now();
          // Throttle UI store updates to 4 times per second (250ms) during continuous playback
          // to prevent React from re-rendering the whole UI on every video frame.
          if (now - this.lastTimePosDispatch >= 250 || time === 0) {
            this.lastTimePosDispatch = now;
            this.updateState({ currentTime: time });
          }
          if (this.state.duration > 2 && data >= this.state.duration - 0.3) {
            this.notifyEndFile("eof");
          }
        }
        break;
      }
      case "eof-reached": {
        if (data) {
          this.notifyEndFile("eof");
        }
        break;
      }
      case "duration": {
        if (typeof data === "number" && Number.isFinite(data)) {
          const dur = Math.max(0, data);
          const nextMeta = this.state.mediaMetadata
            ? { ...this.state.mediaMetadata, duration: dur }
            : this.state.mediaMetadata;
          this.updateState({ duration: dur, mediaMetadata: nextMeta });
        } else if (data === null || data === "none") {
          this.updateState({ duration: 0 });
        }
        break;
      }
      case "volume": {
        if (typeof data === "number") {
          this.updateState({ volume: Math.round(data) });
        }
        break;
      }
      case "mute": {
        this.updateState({ muted: Boolean(data) });
        break;
      }
      case "speed": {
        if (typeof data === "number") {
          this.updateState({ playbackRate: data });
        }
        break;
      }
      case "media-title":
      case "filename":
      case "path": {
        if (data && typeof data === "string") {
          const filePath =
            name === "path" ? data : this.state.mediaMetadata?.filePath || "";
          const fileName = filePath
            ? filePath.split(/[/\\]/).pop() || data
            : data;
          const cleanTitle = formatMediaTitle(fileName, filePath);

          const metadata: MediaMetadata = {
            ...(this.state.mediaMetadata || { duration: this.state.duration }),
            title: cleanTitle,
            filePath: filePath || this.state.mediaMetadata?.filePath,
            duration: this.state.duration,
          };
          this.updateState({ mediaMetadata: metadata });
        }
        break;
      }
      case "track-list": {
        if (Array.isArray(data)) {
          this.parseTrackList(data as Array<Record<string, unknown>>);
        }
        break;
      }
      case "aid": {
        const aid = Number(data);
        this.updateState({ currentAudioTrackId: isNaN(aid) ? undefined : aid });
        break;
      }
      case "sid": {
        const sid = Number(data);
        this.updateState({ currentSubtitleTrackId: isNaN(sid) ? undefined : sid });
        break;
      }
      case "chapter-list": {
        if (Array.isArray(data)) {
          const chapters: ChapterInfo[] = (data as Array<Record<string, unknown>>)
            .map((item, index) => ({
              index,
              title: (item.title as string) || `Chapter ${index + 1}`,
              time:
                typeof item.time === "number"
                  ? (item.time as number)
                  : Number(item.time) || 0,
            }));
          this.updateState({ chapters });
        }
        break;
      }
      case "chapter": {
        const chapter = Number(data);
        this.updateState({
          currentChapterIndex: isNaN(chapter) ? -1 : chapter,
        });
        break;
      }
    }
  }

  private notifyEndFile(reason: string): void {
    if (reason === "eof") {
      if (this.hasFiredEofForCurrent) return;
      this.hasFiredEofForCurrent = true;
    }
    this.endFileListeners.forEach((listener) => {
      try {
        listener(reason);
      } catch (e) {
        console.error("End file listener error:", e);
      }
    });
  }

  private handleMpvEvent(event: MpvEvent): void {
    const eventName = event.event;
    switch (eventName) {
      case "start-file":
        this.hasFiredEofForCurrent = false;
        this.lastTimePosDispatch = 0;
        this.updateState({ status: "loading", error: null, currentTime: 0, duration: 0 });
        break;
      case "file-loaded":
        this.hasFiredEofForCurrent = false;
        this.lastTimePosDispatch = 0;
        this.updateState({ status: "playing", error: null });
        if (this.pendingAudioUrl) {
          const audioUrl = this.pendingAudioUrl;
          this.pendingAudioUrl = null;
          void command("audio-add", [audioUrl, "select"]).catch((e) => {
            console.warn("Failed to attach external audio stream:", e);
          });
        }
        void getProperty("duration", "double")
          .then((dur) => {
            if (typeof dur === "number" && Number.isFinite(dur) && dur >= 0) {
              const nextMeta = this.state.mediaMetadata
                ? { ...this.state.mediaMetadata, duration: dur }
                : this.state.mediaMetadata;
              this.updateState({ duration: dur, mediaMetadata: nextMeta });
            }
          })
          .catch(() => {});
        if (this.lastLoadedPath && !/^[a-z][a-z0-9+.-]*:\/\//i.test(this.lastLoadedPath)) {
          const loadedFile = this.lastLoadedPath;
          void Promise.all([
            getProperty("video-params/w", "int64").catch(() => null),
            getProperty("video-params/h", "int64").catch(() => null),
            getProperty("duration", "double").catch(() => null),
          ]).then(([w, h, d]) => {
            if (typeof h === "number" && h > 0) {
              import("@tauri-apps/api/core").then(({ invoke }) => {
                void invoke("db_update_probed_metadata", {
                  filePath: loadedFile,
                  duration: typeof d === "number" && d > 0 ? d : null,
                  width: typeof w === "number" && w > 0 ? w : null,
                  height: h,
                  videoCodec: null,
                  audioCodec: null,
                  isHdr: false,
                }).catch(() => {});
              });
            }
          });
        }
        this.scheduleAutoSubtitleSelection();
        break;
      case "end-file": {
        const reason = (event as unknown as { reason?: string }).reason || "eof";
        if (reason === "error" && this.lastLoadedPath && !this.hwdecFallbackAttempted) {
          console.warn(`Playback error for ${this.lastLoadedPath}. Attempting software decoding fallback (hwdec=no)...`);
          this.hwdecFallbackAttempted = true;
          this.notifyHwdecFallback(this.lastLoadedPath);
          this.fallbackToSoftwareDecoding(this.lastLoadedPath);
          return;
        }
        this.updateState({ status: "stopped" });
        this.notifyEndFile(reason);
        break;
      }
      case "playback-restart":
        if (this.state.status === "loading") {
          this.updateState({ status: "playing" });
        }
        break;
    }
  }

  private async fallbackToSoftwareDecoding(filePath: string): Promise<void> {
    try {
      await setProperty("hwdec", "no");
      await command("loadfile", [filePath, "replace"]);
      await setProperty("pause", false);
      this.updateState({ status: "playing", error: null });
    } catch (err) {
      console.error("Software decoding fallback also failed:", err);
      const playerError: PlayerError = {
        code: "CODEC_UNSUPPORTED",
        message: `Playback failed: file damaged or codec unsupported by hardware/software decoders.`,
        details: err,
      };
      this.updateState({ status: "error", error: playerError });
      this.notifyEndFile("error");
    }
  }

  public onHwdecFallback(listener: (filePath: string) => void): () => void {
    this.hwdecFallbackListeners.add(listener);
    return () => {
      this.hwdecFallbackListeners.delete(listener);
    };
  }

  private notifyHwdecFallback(filePath: string): void {
    this.hwdecFallbackListeners.forEach((listener) => {
      try {
        listener(filePath);
      } catch (e) {
        console.error("hwdec fallback listener error:", e);
      }
    });
  }

  private parseTrackList(rawList: Array<Record<string, unknown>>): void {
    const audio: TrackInfo[] = [];
    const subs: TrackInfo[] = [];

    let activeSubId: number | undefined = undefined;
    for (const item of rawList) {
      const type = item.type as string;
      const id = Number(item.id);
      const title = (item.title as string) || (item.lang as string) || `Track ${id}`;
      const selected = Boolean(item.selected);
      const lang = item.lang as string | undefined;
      const codec = item.codec as string | undefined;
      const external = Boolean(item.external);

      if (type === "audio") {
        audio.push({ id, type: "audio", title, lang, codec, selected, external });
      } else if (type === "sub") {
        subs.push({ id, type: "sub", title, lang, codec, selected, external });
        if (selected && id > 0) {
          activeSubId = id;
        }
      }
    }

    const nextState: Partial<PlayerState> = { audioTracks: audio, subtitleTracks: subs };
    nextState.currentSubtitleTrackId = activeSubId;
    this.updateState(nextState);
  }

  private pickBestSubtitleTrack(tracks: TrackInfo[]): TrackInfo | undefined {
    if (tracks.length === 0) return undefined;

    let best: TrackInfo | undefined;
    let bestScore = -Infinity;

    for (const track of tracks) {
      const lang = (track.lang || "").toLowerCase();
      const title = (track.title || "").toLowerCase();
      let score = !lang && !title ? 5 : 10;

      for (let i = 0; i < PREFERRED_SUBTITLE_LANGS.length; i++) {
        const { code, label } = PREFERRED_SUBTITLE_LANGS[i];
        const langMatches =
          lang === code || (lang.length === 3 && lang.startsWith(code));
        if (langMatches) {
          score = 100 - i * 10;
          break;
        }
        if (title.includes(label)) {
          score = 95 - i * 10;
          break;
        }
      }
      if (/\b(forced|sdh|cc|hi|ad)\b/.test(title) || /forced|sdh/.test(lang)) {
        score -= 20;
      }
      if (score > bestScore) {
        bestScore = score;
        best = track;
      }
    }
    return best;
  }

  private scheduleAutoSubtitleSelection(): void {
    const gen = ++this.autoSelectGeneration;
    for (const timer of this.autoSelectTimers) clearTimeout(timer);
    this.autoSelectTimers = [];

    const attempt = () => {
      if (gen !== this.autoSelectGeneration) return;
      if (this.state.currentSubtitleTrackId) return;
      const tracks = this.state.subtitleTracks;
      if (tracks.length === 0) return;
      const best = this.pickBestSubtitleTrack(tracks);
      if (best) {
        this.selectSubtitleTrack(best.id).catch((e) =>
          console.warn("Auto subtitle selection failed:", e),
        );
      }
    };

    // track-list arrives asynchronously after file-loaded; retry once if empty
    this.autoSelectTimers.push(setTimeout(attempt, 300));
    this.autoSelectTimers.push(setTimeout(attempt, 1000));
  }

  public async openFile(filePath: string): Promise<void> {
    await this.ensureInitialized();
    try {
      this.hasFiredEofForCurrent = false;
      this.lastLoadedPath = filePath;
      this.pendingAudioUrl = null;
      this.hwdecFallbackAttempted = false;
      this.autoSelectGeneration++;
      for (const timer of this.autoSelectTimers) clearTimeout(timer);
      this.autoSelectTimers = [];
      this.lastTimePosDispatch = 0;
      this.updateState({
        status: "loading",
        error: null,
        currentTime: 0,
        duration: 0,
        audioTracks: [],
        subtitleTracks: [],
        currentAudioTrackId: undefined,
        currentSubtitleTrackId: undefined,
        chapters: [],
        currentChapterIndex: -1,
        mediaMetadata: {
          filePath,
          duration: 0,
          title: formatMediaTitle(filePath.split(/[/\\]/).pop() || filePath, filePath),
        },
      });
      await command("loadfile", [filePath, "replace"]);
      await this.applyVideoGeometry();
      await setProperty("pause", false);
      this.updateState({ status: "playing" });
    } catch (err) {
      const playerError: PlayerError = {
        code: "PLAYBACK_ERROR",
        message: `Failed to open media file '${filePath}': ${err}`,
        details: err,
      };
      this.updateState({ status: "error", error: playerError });
      throw playerError;
    }
  }

  private async applyVideoGeometry(): Promise<void> {
    try {
      await setProperty(
        "video-aspect-override",
        this.currentAspectOverride === "auto" ? "-1" : this.currentAspectOverride,
      );

      if (this.currentVideoFit === "fit") {
        await setProperty("keepaspect", true);
        await setProperty("panscan", 0.0);
        await setProperty("video-zoom", 0);
      } else if (this.currentVideoFit === "fill") {
        await setProperty("keepaspect", true);
        await setProperty("panscan", 1.0);
        await setProperty("video-zoom", 0);
      } else if (this.currentVideoFit === "stretch") {
        await setProperty("keepaspect", false);
        await setProperty("panscan", 0.0);
        await setProperty("video-zoom", 0);
      } else if (this.currentVideoFit === "cinema") {
        await setProperty("keepaspect", true);
        await setProperty("panscan", 1.0);
        await setProperty("video-zoom", 0.4);
      }
    } catch (e) {
      console.warn("Apply video geometry error:", e);
    }
  }

  public async setVideoFit(mode: VideoFitMode): Promise<void> {
    await this.ensureInitialized();
    this.currentVideoFit = mode;
    await this.applyVideoGeometry();
  }

  public async setVideoAspectOverride(aspect: VideoAspectOverride): Promise<void> {
    await this.ensureInitialized();
    this.currentAspectOverride = aspect;
    await this.applyVideoGeometry();
  }

  public async openStream(
    url: string,
    options?: { title?: string; audioUrl?: string; userAgent?: string },
  ): Promise<void> {
    await this.ensureInitialized();
    try {
      this.hasFiredEofForCurrent = false;
      this.lastLoadedPath = url;
      this.hwdecFallbackAttempted = false;
      this.lastTimePosDispatch = 0;
      this.pendingAudioUrl = options?.audioUrl || null;
      const displayTitle = options?.title || url;
      this.updateState({
        status: "loading",
        error: null,
        currentTime: 0,
        duration: 0,
        mediaMetadata: { filePath: url, duration: 0, title: displayTitle },
      });
      if (options?.userAgent) {
        await setProperty("user-agent", options.userAgent).catch(() => {});
      }
      await command("loadfile", [url, "replace"]);
      await this.applyVideoGeometry();
      await setProperty("pause", false);
      this.updateState({ status: "playing" });
    } catch (err) {
      const playerError: PlayerError = {
        code: "NETWORK_ERROR",
        message: `Failed to open stream '${url}': ${err}`,
        details: err,
      };
      this.updateState({ status: "error", error: playerError });
      throw playerError;
    }
  }

  public async play(): Promise<void> {
    await this.ensureInitialized();
    await setProperty("pause", false);
    this.updateState({ status: "playing" });
  }

  public async pause(): Promise<void> {
    await this.ensureInitialized();
    await setProperty("pause", true);
    this.updateState({ status: "paused" });
  }

  public async togglePlayback(): Promise<void> {
    await this.ensureInitialized();
    if (this.state.status === "playing") {
      await this.pause();
    } else {
      await this.play();
    }
  }

  public async stop(): Promise<void> {
    await this.ensureInitialized();
    try {
      await command("stop", []);
      this.lastTimePosDispatch = 0;
      this.updateState({ status: "stopped", currentTime: 0, duration: 0 });
    } catch (err) {
      console.warn("Stop command failed, attempting pause fallback", err);
      await this.pause();
    }
  }

  public async seek(seconds: number): Promise<void> {
    await this.ensureInitialized();
    if (this.state.status === "idle" || this.state.status === "stopped") return;
    const dur = this.state.duration;
    const clamped = Math.max(0, dur > 0 ? Math.min(seconds, dur) : seconds);
    // Only re-arm EOF when seeking away from the end of the file;
    // rapid forward skips at EOF must not trigger duplicate end-file transitions.
    if (dur <= 0 || clamped < dur - 0.5) {
      this.hasFiredEofForCurrent = false;
    }
    this.lastTimePosDispatch = 0;
    await command("seek", [clamped, "absolute"]);
    this.updateState({ currentTime: clamped });
  }

  public getVideoRenderer(): "gpu" | "gpu-next" {
    try {
      return (localStorage.getItem("eytaa_video_vo") as "gpu" | "gpu-next") || "gpu";
    } catch {
      return "gpu";
    }
  }

  public async setVideoRenderer(vo: "gpu" | "gpu-next"): Promise<void> {
    try {
      localStorage.setItem("eytaa_video_vo", vo);
      await this.setMpvProperty("vo", vo);
    } catch (e) {
      console.warn("Failed to set video renderer:", e);
    }
  }

  private volumeMax = 100;

  public async setVolumeMax(max: 100 | 150): Promise<void> {
    await this.ensureInitialized();
    this.volumeMax = max;
    await setProperty("volume-max", max);
    if (this.state.volume > max) {
      await this.setVolume(max);
    }
  }

  public async setVolume(value: number): Promise<void> {
    await this.ensureInitialized();
    const clamped = Math.max(0, Math.min(this.volumeMax, Math.round(value)));
    await setProperty("volume", clamped);
    this.updateState({ volume: clamped, muted: clamped === 0 ? true : this.state.muted });
  }

  public async setMuted(muted: boolean): Promise<void> {
    await this.ensureInitialized();
    await setProperty("mute", muted);
    this.updateState({ muted });
  }

  public async setPlaybackRate(rate: number): Promise<void> {
    await this.ensureInitialized();
    const clamped = Math.max(0.25, Math.min(4.0, rate));
    await setProperty("speed", clamped);
    this.updateState({ playbackRate: clamped });
  }

  public async loadSubtitle(filePath: string): Promise<boolean> {
    await this.ensureInitialized();
    try {
      await command("sub-add", [filePath, "select"]);
      return true;
    } catch (err) {
      console.warn("Failed to load subtitle file:", filePath, err);
      return false;
    }
  }

  public async selectAudioTrack(trackId: number): Promise<void> {
    await this.ensureInitialized();
    await setProperty("aid", trackId);
    this.updateState({ currentAudioTrackId: trackId });
  }

  public async selectSubtitleTrack(trackId: number): Promise<void> {
    await this.ensureInitialized();
    if (!trackId || trackId <= 0) {
      try {
        await setProperty("sid", "no");
      } catch (e) {
        console.warn("Failed to set sid to no:", e);
      }
      this.updateState({ currentSubtitleTrackId: undefined });
    } else {
      try {
        await setProperty("sub-visibility", true);
      } catch {}
      try {
        await setProperty("sid", trackId);
      } catch {
        try {
          await setProperty("sid", String(trackId));
        } catch (e) {
          console.warn("Failed to set subtitle track:", e);
        }
      }
      this.updateState({ currentSubtitleTrackId: trackId });
    }
  }

  public async setSubtitlePosition(pos: number): Promise<void> {
    await this.ensureInitialized();
    try {
      await setProperty("sub-pos", pos);
    } catch (err) {
      console.warn("Failed to set sub-pos:", err);
    }
  }

  public async setSubtitleMarginY(pixels: number): Promise<void> {
    await this.ensureInitialized();
    try {
      await setProperty("sub-margin-y", pixels);
    } catch (err) {
      console.warn("Failed to set sub-margin-y:", err);
    }
  }

  /**
   * Applies the playlist/file repeat mode to the engine.
   * - "off": stop at end of queue
   * - "all": loop the playlist forever
   * - "one": loop the current file forever
   */
  public async setRepeatMode(mode: "off" | "all" | "one"): Promise<void> {
    await this.ensureInitialized();
    try {
      await setProperty("loop-file", mode === "one" ? "inf" : "no");
      await setProperty("loop-playlist", mode === "all" ? "inf" : "no");
    } catch (err) {
      console.warn("Failed to apply repeat mode:", err);
    }
  }

  public async setAbLoop(a: number | null, b: number | null): Promise<void> {
    await this.ensureInitialized();
    try {
      if (a === null && b === null) {
        await setProperty("ab-loop-a", "no");
        await setProperty("ab-loop-b", "no");
      } else {
        if (a !== null) await setProperty("ab-loop-a", a);
        else await setProperty("ab-loop-a", "no");

        if (b !== null) await setProperty("ab-loop-b", b);
        else await setProperty("ab-loop-b", "no");
      }
    } catch (err) {
      console.warn("Failed to set A-B loop in MPV:", err);
    }
  }

  public async selectSecondarySubtitleTrack(trackId: number | null): Promise<void> {
    await this.ensureInitialized();
    try {
      if (trackId === null || trackId === 0) {
        await setProperty("secondary-sid", "no");
      } else {
        await setProperty("secondary-sid", trackId.toString());
        await setProperty("secondary-sub-visibility", "yes");
      }
    } catch (err) {
      console.warn("Failed to set secondary subtitle in MPV:", err);
    }
  }

  /**
   * Captures a screenshot next to the current media file (or into the given
   * directory). Returns the written path, or null when no local file is loaded.
   */
  public async takeScreenshot(
    options?: { directory?: string; mode?: "video" | "subtitles" | "window" } | string,
  ): Promise<string | null> {
    await this.ensureInitialized();
    const source = this.lastLoadedPath || this.state.mediaMetadata?.filePath;
    if (!source) {
      return null;
    }

    const explicitDir = typeof options === "string" ? options : options?.directory;
    const mode = typeof options === "object" && options?.mode ? options.mode : "video";
    const isStream = /^[a-z][a-z0-9+.-]*:\/\//i.test(source);

    let dir = explicitDir;
    if (!dir) {
      try {
        dir = localStorage.getItem("eytaa_screenshot_dir") || undefined;
      } catch {}
    }

    if (!dir) {
      if (!isStream) {
        dir = source.replace(/[/\\][^/\\]+$/, "");
      } else {
        try {
          const { pictureDir } = await import("@tauri-apps/api/path");
          const pic = await pictureDir();
          dir = `${pic}\\EYTAA Screenshots`;
        } catch {
          dir = ".";
        }
      }
    }

    // Ensure target folder exists
    try {
      const { mkdir, exists } = await import("@tauri-apps/plugin-fs");
      if (!(await exists(dir))) {
        await mkdir(dir, { recursive: true });
      }
    } catch {
      // Ignored if permissions restrict direct mkdir
    }

    const baseRaw = !isStream
      ? source.split(/[/\\]/).pop() || "frame"
      : this.state.mediaMetadata?.title || "stream";
    const base = baseRaw.replace(/\.[^.]+$/, "").trim() || "screenshot";
    const stamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);
    const sep = dir.includes("/") ? "/" : "\\";
    const target = `${dir}${sep}${base} - ${stamp}.png`;

    await command("screenshot-to-file", [target, mode]);
    return target;
  }

  public async getMpvProperty<T = unknown>(name: string): Promise<T> {
    await this.ensureInitialized();
    return (await getProperty(name, "string")) as T;
  }

  public async setMpvProperty(name: string, value: string | number | boolean): Promise<void> {
    await this.ensureInitialized();
    await setProperty(name, value);
  }

  public async frameStep(): Promise<void> {
    await this.ensureInitialized();
    await command("frame-step", []);
  }

  public async frameBackStep(): Promise<void> {
    await this.ensureInitialized();
    await command("frame-back-step", []);
  }

  public async setVideoZoom(zoom: number): Promise<void> {
    await this.ensureInitialized();
    await setProperty("video-zoom", zoom);
  }

  public async setVideoPan(panX: number, panY: number): Promise<void> {
    await this.ensureInitialized();
    await setProperty("video-pan-x", panX);
    await setProperty("video-pan-y", panY);
  }

  public async resetVideoZoomPan(): Promise<void> {
    await this.ensureInitialized();
    await setProperty("video-zoom", 0);
    await setProperty("video-pan-x", 0);
    await setProperty("video-pan-y", 0);
  }

  public async setGlslShaders(shaderPaths: string[]): Promise<void> {
    await this.ensureInitialized();
    const value = shaderPaths.filter(Boolean).join(";");
    await setProperty("glsl-shaders", value);
  }

  public getPlayerState(): PlayerState {
    return { ...this.state };
  }

  public subscribe(listener: (state: PlayerState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getPlayerState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public onEndFile(listener: (reason: string) => void): () => void {
    this.endFileListeners.add(listener);
    return () => {
      this.endFileListeners.delete(listener);
    };
  }

  public async dispose(): Promise<void> {
    if (this.unlistenProperties) {
      this.unlistenProperties();
      this.unlistenProperties = null;
    }

    if (this.unlistenEvents) {
      this.unlistenEvents();
      this.unlistenEvents = null;
    }

    if (this.state.isInitialized) {
      try {
        await destroy();
      } catch (err) {
        console.warn("Failed to cleanly destroy mpv instance", err);
      }
    }

    this.updateState({
      isInitialized: false,
      status: "idle",
      currentTime: 0,
      duration: 0,
      mediaMetadata: null,
      error: null,
    });
  }

  private async ensureInitialized(): Promise<void> {
    if (!this.state.isInitialized) {
      await this.initialize();
    }
  }

  private updateState(partial: Partial<PlayerState>): void {
    this.state = { ...this.state, ...partial };
    const currentState = this.getPlayerState();
    this.listeners.forEach((listener) => {
      try {
        listener(currentState);
      } catch (e) {
        console.error("Listener error:", e);
      }
    });
  }
}

export const playerService = new MpvPlayerService();
