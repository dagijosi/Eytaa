import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { StateCreator } from "zustand";
import { playerService } from "../../services/player/mpvPlayerService";
import { composeAudioFilter } from "../../services/player/audioFilter";
import { storageService } from "../../services/storage/storageService";
import {
  PlaybackProfile,
  DEFAULT_PROFILES,
} from "../../services/player/profileTypes";
import { globalShortcutsService } from "../../services/shortcuts/globalShortcutsService";
import { initializeMediaSession } from "../../services/system/mediaSessionService";
import { formatMediaTitle } from "../../utils/mediaTitle";
import { libraryService } from "../../services/library/libraryService";
import { traktService } from "../../services/integrations/traktService";
import type {
  PlayerStore,
  PlaybackSlice,
  PlaylistItem,
  RepeatMode,
} from "./types";
import {
  naturalPathCompare,
  promptedDirectories,
  clearSleepTimerInterval,
} from "./helpers";
import { formatSeconds } from "../../components/controlBar/shared";

let activeLoadSequence = 0;
let isOpeningFile = false;
let handledEofForLoadSeq = -1;
let lastAutoSavedTime = 0;
let lastAutoSavedFile = "";

export const createPlaybackSlice: StateCreator<
  PlayerStore,
  [],
  [],
  PlaybackSlice
> = (set, get, api) => {
  playerService.subscribe((state) => {
    set({
      status: state.status,
      currentTime: state.currentTime,
      duration: state.duration,
      volume: state.volume,
      muted: state.muted,
      playbackRate: state.playbackRate,
      audioTracks: state.audioTracks,
      subtitleTracks: state.subtitleTracks,
      currentAudioTrackId: state.currentAudioTrackId,
      currentSubtitleTrackId: state.currentSubtitleTrackId,
      mediaMetadata: state.mediaMetadata,
      error: state.error,
      isInitialized: state.isInitialized,
    });

    // Automatically persist progress and duration periodically while playing
    const filePath = state.mediaMetadata?.filePath;
    if (filePath && state.currentTime > 5 && state.status === "playing") {
      const delta = Math.abs(state.currentTime - lastAutoSavedTime);
      if (filePath !== lastAutoSavedFile || delta >= 5) {
        lastAutoSavedTime = state.currentTime;
        lastAutoSavedFile = filePath;
        storageService.setResumePosition(filePath, state.currentTime, state.duration);
      }
    }

    // Next Episode binge overlay detection (20s before video ends)
    const store = get();
    if (
      !isOpeningFile &&
      store.autoplayNextEpisodeEnabled &&
      state.status === "playing" &&
      state.duration > 60 &&
      state.currentTime > 0 &&
      state.duration - state.currentTime <= 22 &&
      state.duration - state.currentTime >= 3 &&
      !store.nextEpisodePrompt
    ) {
      let nextPath: string | null = null;
      let nextTitle: string | null = null;

      if (
        store.currentPlaylistIndex >= 0 &&
        store.currentPlaylistIndex < store.playlist.length - 1
      ) {
        const item = store.playlist[store.currentPlaylistIndex + 1];
        if (item && item.filePath) {
          nextPath = item.filePath;
          nextTitle = item.title;
        }
      }

      if (!nextPath && filePath && store.detectedSiblings && store.detectedSiblings.length > 1) {
        const idx = store.detectedSiblings.indexOf(filePath);
        if (idx >= 0 && idx < store.detectedSiblings.length - 1) {
          const siblingPath = store.detectedSiblings[idx + 1];
          nextPath = siblingPath;
          nextTitle = formatMediaTitle(
            siblingPath.split(/[/\\]/).pop() || siblingPath,
            siblingPath,
          );
        }
      }

      if (nextPath) {
        set({
          nextEpisodePrompt: {
            nextFilePath: nextPath,
            title: nextTitle || nextPath.split(/[/\\]/).pop() || "Next Episode",
          },
        });
      }
    }
  });

  return {
    ...playerService.getPlayerState(),
    chapters: [],
    currentChapterIndex: -1,
    showStats: false,
    isUrlModalOpen: false,
    lastActiveSubtitleTrackId: null,
    subDelay: 0,
    audioDelay: 0,
    abLoop: { a: null, b: null },
    secondarySubtitleTrackId: null,
    nextEpisodePrompt: null,
    autoplayNextEpisodeEnabled: true,

    initialize: async () => {
      await playerService.initialize();

      // Ensure current position is saved when closing the window
      if (typeof window !== "undefined") {
        window.addEventListener("beforeunload", () => {
          const current = get();
          if (current.mediaMetadata?.filePath && current.currentTime > 5) {
            storageService.setResumePosition(
              current.mediaMetadata.filePath,
              current.currentTime,
              current.duration,
            );
          }
        });
      }

      // Load all saved preferences in parallel — each getPreference is a separate
      // IPC round-trip, so batching keeps startup snappy.
      const [
        savedVolume,
        recent,
        savedAutoPlay,
        savedCustomProfiles,
        savedActiveProfileId,
        savedNightMode,
        savedPauseOnSleep,
        savedShortcutsEnabled,
        savedAlwaysOnTop,
        savedShowSkip,
        savedScrollVolume,
        savedAutoCheck,
        savedRepeatMode,
        savedQueueOnPlayMode,
        savedEdgeHover,
        savedEdgeHoverTrigger,
        savedSession,
        savedVolumeBoost,
        savedEqPreset,
        savedEqGains,
        savedPreventSleep,
        savedAutoBatterySaver,
        savedMinimizeToTray,
        savedAutoSkipIntro,
      ] = await Promise.all([
        storageService.getPreference<number>("volume"),
        storageService.getRecentFiles(15),
        storageService.getPreference<boolean>("autoPlayNext"),
        storageService.getPreference<PlaybackProfile[]>("customProfiles"),
        storageService.getPreference<string>("activeProfileId"),
        storageService.getPreference<boolean>("nightListening"),
        storageService.getPreference<boolean>("pauseOnSystemSleep"),
        storageService.getPreference<boolean>("globalShortcutsEnabled"),
        storageService.getPreference<boolean>("alwaysOnTop"),
        storageService.getPreference<boolean>("showSkipIndicators"),
        storageService.getPreference<boolean>("scrollVolumeEnabled"),
        storageService.getPreference<boolean>("autoCheckUpdates"),
        storageService.getPreference<RepeatMode>("repeatMode"),
        storageService.getPreference<"replace" | "append" | "ask">("queueOnPlayMode"),
        storageService.getPreference<boolean>("edgeHoverPlaylistEnabled"),
        storageService.getPreference<"fullscreen" | "always" | "button_only" | "click_only">("edgeHoverPlaylistTrigger"),
        storageService.getPreference<{
          items: Array<{ filePath: string; title: string }>;
          index: number;
        }>("sessionPlaylist"),
        storageService.getPreference<boolean>("volumeBoostEnabled"),
        storageService.getPreference<string>("eqPreset"),
        storageService.getPreference<number[]>("eqGains"),
        storageService.getPreference<boolean>("preventSleepDuringPlayback"),
        storageService.getPreference<boolean>("autoBatterySaver"),
        storageService.getPreference<boolean>("minimizeToTray"),
        storageService.getPreference<boolean>("autoSkipIntro"),
      ]);

      const eqGainsToApply = Array.isArray(savedEqGains) && savedEqGains.length === 10
        ? savedEqGains
        : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

      if (typeof savedVolumeBoost === "boolean") {
        set({ volumeBoostEnabled: savedVolumeBoost });
        if (savedVolumeBoost) {
          await playerService.setVolumeMax(150).catch(() => {});
        }
      }
      if (savedEqPreset || savedEqGains) {
        set({
          eqPreset: savedEqPreset || "flat",
          eqGains: eqGainsToApply,
        });
      }
      if (typeof savedPreventSleep === "boolean") {
        set({ preventSleepDuringPlayback: savedPreventSleep });
      }
      if (typeof savedAutoBatterySaver === "boolean") {
        set({ autoBatterySaver: savedAutoBatterySaver });
      }
      if (typeof savedAutoSkipIntro === "boolean") {
        set({ autoSkipIntro: savedAutoSkipIntro });
      }
      if (typeof savedMinimizeToTray === "boolean") {
        set({ minimizeToTray: savedMinimizeToTray });
        if (savedMinimizeToTray) {
          import("../../services/system/powerService").then(({ powerService }) => {
            void powerService.setTrayEnabled(true);
          });
        }
      }

      if (savedQueueOnPlayMode) {
        set({ queueOnPlayMode: savedQueueOnPlayMode });
      }
      if (savedEdgeHover !== null && savedEdgeHover !== undefined) {
        set({ edgeHoverPlaylistEnabled: savedEdgeHover });
      }
      if (savedEdgeHoverTrigger) {
        set({ edgeHoverPlaylistTrigger: savedEdgeHoverTrigger });
      }

      // Restore repeat / loop mode
      if (savedRepeatMode === "off" || savedRepeatMode === "all" || savedRepeatMode === "one") {
        set({ repeatMode: savedRepeatMode });
        playerService.setRepeatMode(savedRepeatMode).catch(() => {});
      }

      // Restore the previous session's playback queue (without auto-playing)
      if (savedSession && Array.isArray(savedSession.items) && savedSession.items.length > 0) {
        const restored: PlaylistItem[] = savedSession.items
          .filter((item) => item && typeof item.filePath === "string")
          .map((item) => ({
            id: `${Date.now()}-${Math.random()}`,
            filePath: item.filePath,
            title: item.title || formatMediaTitle(item.filePath.split(/[/\\]/).pop() || item.filePath, item.filePath),
          }));
        if (restored.length > 0) {
          const idx =
            typeof savedSession.index === "number" &&
            savedSession.index >= 0 &&
            savedSession.index < restored.length
              ? savedSession.index
              : -1;
          set({ playlist: restored, currentPlaylistIndex: idx });
        }
      }

      // Publish Now Playing info to the Windows shell (SMTC / lock screen)
      initializeMediaSession({
        getState: get,
        subscribe: api.subscribe,
      });

      // Apply saved volume
      if (typeof savedVolume === "number") {
        await playerService.setVolume(savedVolume);
      }

      // Recent history
      set({ recentFiles: recent });

      // Auto-play next setting
      if (typeof savedAutoPlay === "boolean") {
        set({ autoPlayNext: savedAutoPlay });
      }

      // Listen for natural end of playback or playback errors
      playerService.onEndFile(async (reason) => {
        if (isOpeningFile) return;
        const loadSeqAtEnd = activeLoadSequence;

        if (reason === "eof") {
          if (handledEofForLoadSeq === loadSeqAtEnd) return;
          handledEofForLoadSeq = loadSeqAtEnd;
          set({ nextEpisodePrompt: null });

          const currentMedia = get();
          const filePath = currentMedia.mediaMetadata?.filePath;
          if (filePath) {
            try {
              await libraryService.setWatchedStatus(filePath, true);
              const recent = await storageService.getRecentFiles(15);
              if (activeLoadSequence !== loadSeqAtEnd || isOpeningFile) return;
              set({ recentFiles: recent });
            } catch (err) {
              console.warn("Failed to update watched status on EOF:", err);
            }
          }

          if (activeLoadSequence !== loadSeqAtEnd || isOpeningFile) return;

          const { autoPlayNext, playlist, currentPlaylistIndex, repeatMode } =
            get();
          if (repeatMode === "one" && currentPlaylistIndex >= 0) {
            await get().playPlaylistItem(currentPlaylistIndex);
            return;
          }
          if (autoPlayNext && playlist.length > 1) {
            const nextIdx = currentPlaylistIndex >= 0 ? currentPlaylistIndex + 1 : 1;
            if (nextIdx < playlist.length) {
              await get().playPlaylistItem(nextIdx);
            } else if (repeatMode === "all") {
              await get().playPlaylistItem(0);
            } else {
              get().showOSD("End of playlist reached");
            }
          }
        } else if (reason === "error") {
          if (activeLoadSequence !== loadSeqAtEnd || isOpeningFile) return;
          get().showOSD("Playback error: file damaged or unsupported stream");
          const { autoPlayNext, playlist, currentPlaylistIndex } = get();
          if (autoPlayNext && playlist.length > 1) {
            const nextIdx = currentPlaylistIndex >= 0 ? currentPlaylistIndex + 1 : 1;
            if (nextIdx < playlist.length) {
              get().showOSD("Skipping unplayable file...");
              await get().playPlaylistItem(nextIdx);
            }
          }
        }
      });

      playerService.onHwdecFallback(() => {
        get().showOSD(
          "Hardware acceleration failed — safely switched to CPU software decoding",
        );
      });

      // Profiles & active profile
      let allProfiles = [...DEFAULT_PROFILES];
      if (savedCustomProfiles && Array.isArray(savedCustomProfiles)) {
        allProfiles = [...DEFAULT_PROFILES, ...savedCustomProfiles];
      }
      set({
        profiles: allProfiles,
        activeProfileId: savedActiveProfileId || "default",
      });

      // Night listening & EQ setting
      const isNight = typeof savedNightMode === "boolean" ? savedNightMode : false;
      set({ isNightListening: isNight });
      if (isNight || eqGainsToApply.some((g) => g !== 0)) {
        const activeProf = allProfiles.find(
          (p) => p.id === (savedActiveProfileId || "default"),
        );
        const baseFilter =
          activeProf?.settings.audioFilter ||
          (activeProf?.settings.audioNormalize ? "lavfi=[loudnorm]" : "");
        playerService
          .setMpvProperty("af", composeAudioFilter(baseFilter, isNight, eqGainsToApply))
          .catch(() => {});
      }

      // Pause-on-sleep setting
      if (typeof savedPauseOnSleep === "boolean") {
        set({ pauseOnSystemSleep: savedPauseOnSleep });
      }

      // Initialize global shortcuts
      const shortcutsActive = savedShortcutsEnabled !== false;
      set({ isGlobalShortcutsEnabled: shortcutsActive });

      globalShortcutsService.setHandler(async (action) => {
        switch (action) {
          case "play-pause":
            await get().togglePlayback();
            break;
          case "next":
            await get().playNext();
            break;
          case "previous":
            await get().playPrevious();
            break;
          case "volume-up":
            await get().changeVolume(5);
            break;
          case "volume-down":
            await get().changeVolume(-5);
            break;
          case "mute":
            await get().toggleMute();
            break;
        }
      });

      if (shortcutsActive) {
        await globalShortcutsService.applyShortcuts();
      }

      // Always-on-top setting
      const alwaysOnTop = savedAlwaysOnTop || false;
      if (alwaysOnTop) {
        try {
          await getCurrentWindow().setAlwaysOnTop(true);
        } catch (e) {
          console.warn("Failed to apply initial always-on-top:", e);
        }
      }
      set({ isAlwaysOnTop: alwaysOnTop });

      // Skip indicator display preference (defaults to true)
      if (typeof savedShowSkip === "boolean") {
        set({ showSkipIndicators: savedShowSkip });
      }

      // Scroll-wheel volume preference (defaults to true)
      if (typeof savedScrollVolume === "boolean") {
        set({ scrollVolumeEnabled: savedScrollVolume });
      }

      // Auto update check preference (defaults to true)
      const autoCheck = savedAutoCheck !== false;
      set({ autoCheckUpdates: autoCheck });

      // Run silent, rate-limited update check 10 seconds after launch without delaying startup
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          get().checkUpdatesSilently();
        }, 10000);
      }
    },

    openFile: async (
      path: string,
      options?: {
        preserveQueue?: boolean;
        clearQueue?: boolean;
        queueEpisodes?: string[];
      },
    ) => {
      const seq = ++activeLoadSequence;
      isOpeningFile = true;
      try {

      // Reset A-B Loop, Next Episode prompt, Secondary Subtitle, and Zoom/Pan on new file
      set({
        abLoop: { a: null, b: null },
        nextEpisodePrompt: null,
        secondarySubtitleTrackId: null,
        videoZoom: 0,
        videoPanX: 0,
        videoPanY: 0,
      });
      playerService.setAbLoop(null, null).catch(() => {});
      playerService.resetVideoZoomPan().catch(() => {});

      // Save progress of currently playing media before opening a new file
      const currentMedia = get();
      if (currentMedia.mediaMetadata?.filePath && currentMedia.currentTime > 5) {
        await storageService.setResumePosition(
          currentMedia.mediaMetadata.filePath,
          currentMedia.currentTime,
          currentMedia.duration,
        );
      }
      if (seq !== activeLoadSequence) return;

      // Clear previous file's timer/duration immediately so UI never shows stale duration while loading
      set({ currentTime: 0, duration: 0, bookmarks: [] });
      void get().loadBookmarks(path);

      try {
        await playerService.openFile(path);
      } catch (err) {
        if (seq === activeLoadSequence) {
          console.warn("Failed to open media file:", err);
          get().showOSD("Failed to open file (damaged or unsupported)");
        }
        return;
      }
      if (seq !== activeLoadSequence) return;

      const resumePos = await storageService.getResumePosition(path);
      if (seq !== activeLoadSequence) return;

      if (resumePos && resumePos > 5) {
        await playerService.seek(resumePos);
        if (seq !== activeLoadSequence) return;
        get().showOSD(
          `Resumed at ${Math.floor(resumePos / 60)}:${Math.floor(resumePos % 60).toString().padStart(2, "0")}`,
        );
      }
      const rawName = path.split(/[/\\]/).pop() || path;
      const title = formatMediaTitle(rawName, path);
      await storageService.recordPlaybackHistory(path, title, undefined, resumePos || undefined);
      if (seq !== activeLoadSequence) return;

      const recent = await storageService.getRecentFiles(15);
      if (seq !== activeLoadSequence) return;

      // Queue Management: Decide whether to start fresh queue or append/navigate
      const currentPlaylist = get().playlist;
      const queueMode = get().queueOnPlayMode || "replace";
      const shouldClearQueue =
        options?.clearQueue === true ||
        (!options?.preserveQueue && queueMode === "replace");

      if (shouldClearQueue) {
        // Save previous playlist for one-click undo if it had more than 1 item
        if (currentPlaylist.length > 1) {
          set({ lastClearedPlaylist: currentPlaylist });
        }
        const extraEpisodes: PlaylistItem[] = (options?.queueEpisodes || []).map((epPath, idx) => ({
          id: `${Date.now()}-${idx + 1}-${Math.random()}`,
          filePath: epPath,
          title: formatMediaTitle(epPath.split(/[/\\]/).pop() || epPath, epPath),
        }));
        const freshPlaylist: PlaylistItem[] = [
          {
            id: `${Date.now()}-0-${Math.random()}`,
            filePath: path,
            title,
          },
          ...extraEpisodes,
        ];
        set({
          playlist: freshPlaylist,
          currentPlaylistIndex: 0,
          recentFiles: recent,
        });
      } else {
        const existingIdx = currentPlaylist.findIndex(
          (item) => item.filePath === path,
        );
        if (existingIdx === -1) {
          const newItem: PlaylistItem = {
            id: `${Date.now()}-${Math.random()}`,
            filePath: path,
            title,
          };
          const extraEpisodes: PlaylistItem[] = (options?.queueEpisodes || []).map((epPath, idx) => ({
            id: `${Date.now()}-${idx + 1}-${Math.random()}`,
            filePath: epPath,
            title: formatMediaTitle(epPath.split(/[/\\]/).pop() || epPath, epPath),
          }));
          set({
            playlist: [...currentPlaylist, newItem, ...extraEpisodes],
            currentPlaylistIndex: currentPlaylist.length,
            recentFiles: recent,
          });
        } else {
          set({ currentPlaylistIndex: existingIdx, recentFiles: recent });
        }
      }

      get().showOSD(title);

      // Check for sibling episodes only if not navigating an active playlist and not already prompted
      try {
        const dir = path.replace(/[/\\][^/\\]+$/, "");
        const activePlaylist = get().playlist;
        const existingPaths = new Set(activePlaylist.map((item) => item.filePath));

        if (activePlaylist.length <= 1 && !promptedDirectories.has(dir)) {
          const siblings = await invoke<string[]>("find_sibling_episodes", {
            filePath: path,
          });
          if (seq !== activeLoadSequence) return;

          const ordered = (siblings || []).sort(naturalPathCompare);
          const unadded = ordered.filter((s) => !existingPaths.has(s));
          if (ordered.length > 1 && unadded.length > 0) {
            set({ detectedSiblings: ordered, showSiblingPrompt: true });
          } else {
            set({ detectedSiblings: null, showSiblingPrompt: false });
          }
        } else {
          set({ detectedSiblings: null, showSiblingPrompt: false });
        }
      } catch (err) {
        console.warn("Failed to check sibling episodes:", err);
      }
      } finally {
        if (seq === activeLoadSequence) {
          isOpeningFile = false;
        }
      }
    },

    openMultipleFiles: async (paths: string[], options?: { clearQueue?: boolean }) => {
      if (paths.length === 0) return;
      const newItems: PlaylistItem[] = paths.map((p, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random()}`,
        filePath: p,
        title: formatMediaTitle(p.split(/[/\\]/).pop() || p, p),
      }));
      const clear = options?.clearQueue !== false;
      if (clear) {
        const prev = get().playlist;
        if (prev.length > 1) {
          set({ lastClearedPlaylist: prev });
        }
        set({ playlist: newItems, currentPlaylistIndex: 0 });
      } else {
        set((state) => ({
          playlist: [...state.playlist, ...newItems],
          currentPlaylistIndex: state.playlist.length,
        }));
      }
      await get().openFile(paths[0], { preserveQueue: true });
    },

    play: async () => {
      await playerService.play();
      const current = get();
      if (current.mediaMetadata?.title && current.duration > 0) {
        const pct = (current.currentTime / current.duration) * 100;
        void traktService.scrobble("start", current.mediaMetadata.title, pct);
      }
    },

    pause: async () => {
      await playerService.pause();
      const current = get();
      if (current.mediaMetadata?.filePath && current.currentTime > 0) {
        lastAutoSavedTime = current.currentTime;
        await storageService.setResumePosition(
          current.mediaMetadata.filePath,
          current.currentTime,
          current.duration,
        );
      }
      if (current.mediaMetadata?.title && current.duration > 0) {
        const pct = (current.currentTime / current.duration) * 100;
        void traktService.scrobble("pause", current.mediaMetadata.title, pct);
      }
    },

    togglePlayback: async () => {
      const isPlaying = get().status === "playing";
      if (isPlaying) {
        await get().pause();
      } else {
        await get().play();
      }
    },

    stop: async () => {
      const current = get();
      if (current.mediaMetadata?.filePath && current.currentTime > 0) {
        await storageService.setResumePosition(
          current.mediaMetadata.filePath,
          current.currentTime,
          current.duration,
        );
      }
      if (current.mediaMetadata?.title && current.duration > 0) {
        const pct = (current.currentTime / current.duration) * 100;
        void traktService.scrobble("stop", current.mediaMetadata.title, pct);
      }
      await playerService.stop();
    },

    seek: async (seconds: number) => {
      await playerService.seek(seconds);
    },

    seekRelative: async (deltaSeconds: number) => {
      const { status, currentTime } = get();
      if (
        isOpeningFile ||
        status === "idle" ||
        status === "stopped" ||
        status === "loading"
      ) {
        return;
      }
      const target = Math.max(0, currentTime + deltaSeconds);
      await playerService.seek(target);
      get().triggerSkipAnimation(deltaSeconds);
    },

    setVolume: async (value: number) => {
      const maxVol = get().volumeBoostEnabled ? 150 : 100;
      const clamped = Math.max(0, Math.min(maxVol, Math.round(value)));
      await playerService.setVolume(clamped);
      await storageService.setPreference("volume", clamped);
      get().showOSD(`Volume: ${clamped}%`);
    },

    changeVolume: async (delta: number) => {
      const current = get().volume;
      await get().setVolume(current + delta);
    },

    setMuted: async (muted: boolean) => {
      await playerService.setMuted(muted);
      await storageService.setPreference("muted", muted);
      get().showOSD(muted ? "Mute" : "Unmute");
    },

    toggleMute: async () => {
      await get().setMuted(!get().muted);
    },

    setPlaybackRate: async (rate: number) => {
      await playerService.setPlaybackRate(rate);
      get().showOSD(`Speed: ${rate.toFixed(2)}x`);
    },

    changePlaybackRate: async (delta: number) => {
      const current = get().playbackRate;
      const target = Math.max(
        0.25,
        Math.min(3.0, Math.round((current + delta) * 4) / 4),
      );
      await get().setPlaybackRate(target);
    },

    loadSubtitle: async (path: string) => {
      const success = await playerService.loadSubtitle(path);
      const name = path.split(/[/\\]/).pop();
      if (success) {
        get().showOSD(`Loaded subtitle: ${name}`);
      } else {
        get().showOSD(`Failed to load subtitle: file missing or corrupt`);
      }
    },

    selectAudioTrack: async (trackId: number) => {
      await playerService.selectAudioTrack(trackId);
      const track = get().audioTracks.find((t) => t.id === trackId);
      get().showOSD(
        `Audio: ${track?.title || track?.lang || `Track ${trackId}`}`,
      );
    },

    selectSubtitleTrack: async (trackId: number) => {
      await playerService.selectSubtitleTrack(trackId);
      if (!trackId || trackId <= 0) {
        set({ currentSubtitleTrackId: undefined });
        get().showOSD("Subtitles: Off");
      } else {
        set({ lastActiveSubtitleTrackId: trackId, currentSubtitleTrackId: trackId });
        const track = get().subtitleTracks.find((t) => t.id === trackId);
        get().showOSD(
          `Subtitles: ${track?.title || track?.lang || `Track ${trackId}`}`,
        );
      }
    },

    toggleSubtitleTrack: async () => {
      const state = get();
      if (state.currentSubtitleTrackId && state.currentSubtitleTrackId > 0) {
        set({ lastActiveSubtitleTrackId: state.currentSubtitleTrackId });
        await get().selectSubtitleTrack(0);
      } else {
        const available = state.subtitleTracks;
        if (available.length === 0) {
          get().showOSD("No subtitle tracks found");
          return;
        }
        const targetId =
          state.lastActiveSubtitleTrackId &&
          available.some((t) => t.id === state.lastActiveSubtitleTrackId)
            ? state.lastActiveSubtitleTrackId
            : available[0]?.id || 1;
        await get().selectSubtitleTrack(targetId);
      }
    },

    seekToChapter: async (index: number) => {
      const chapters = get().chapters;
      if (index < 0 || index >= chapters.length) return;
      const chapter = chapters[index];
      if (chapter) {
        await playerService.seek(chapter.time);
        set({ currentChapterIndex: index });
        get().showOSD(`Chapter: ${chapter.title || `Chapter ${index + 1}`}`);
      }
    },

    setSubDelay: async (seconds: number) => {
      const rounded = Math.round(seconds * 20) / 20;
      await playerService.setMpvProperty("sub-delay", rounded);
      set({ subDelay: rounded });
      const ms = Math.round(rounded * 1000);
      get().showOSD(`Subtitle Delay: ${ms > 0 ? "+" : ""}${ms} ms`);
    },

    changeSubDelay: async (deltaSeconds: number) => {
      const current = get().subDelay;
      const target = Math.round((current + deltaSeconds) * 20) / 20;
      await get().setSubDelay(target);
    },

    setAudioDelay: async (ms: number) => {
      const roundedMs = Math.round(ms / 50) * 50;
      await playerService.setMpvProperty("audio-delay", roundedMs / 1000);
      set({ audioDelay: roundedMs });
      get().showOSD(`Audio Delay: ${roundedMs > 0 ? "+" : ""}${roundedMs} ms`);
    },

    changeAudioDelay: async (deltaMs: number) => {
      const current = get().audioDelay;
      await get().setAudioDelay(current + deltaMs);
    },

    resetSyncDelays: async () => {
      await playerService.setMpvProperty("sub-delay", 0);
      await playerService.setMpvProperty("audio-delay", 0);
      set({ subDelay: 0, audioDelay: 0 });
      get().showOSD("Audio & Subtitle Sync Reset (0 ms)");
    },

    lastScreenshot: null,

    dismissScreenshotToast: () => {
      set({ lastScreenshot: null });
    },

    copyScreenshotToClipboard: async (path: string) => {
      try {
        await invoke("copy_image_to_clipboard", { filePath: path });
        set((s) => ({
          lastScreenshot: s.lastScreenshot
            ? { ...s.lastScreenshot, copied: true }
            : null,
        }));
        get().showOSD("Copied image to clipboard");
        return true;
      } catch (err) {
        console.warn("Failed to copy image to clipboard:", err);
        get().showOSD("Failed to copy image to clipboard");
        return false;
      }
    },

    takeScreenshot: async (options?: {
      mode?: "video" | "subtitles" | "window";
      copyToClipboard?: boolean;
      directory?: string;
    }) => {
      try {
        const mode = options?.mode || "video";
        const path = await playerService.takeScreenshot({
          mode,
          directory: options?.directory,
        });

        if (path) {
          let thumbnail: string | null = null;
          try {
            thumbnail = await libraryService.getThumbnail(path);
          } catch {}

          let copied = false;
          if (options?.copyToClipboard) {
            try {
              await invoke("copy_image_to_clipboard", { filePath: path });
              copied = true;
            } catch (copyErr) {
              console.warn("Auto copy to clipboard failed:", copyErr);
            }
          }

          set({
            lastScreenshot: {
              path,
              thumbnail,
              timestamp: Date.now(),
              mode,
              copied,
            },
          });

          const fileName = path.split(/[/\\]/).pop();
          if (copied) {
            get().showOSD(`Screenshot Copied: ${fileName}`);
          } else {
            const label = mode === "video" ? "Clean Frame" : "With Subtitles";
            get().showOSD(`Screenshot Saved (${label}): ${fileName}`);
          }
          return path;
        } else {
          get().showOSD("Screenshots unavailable for active stream");
          return null;
        }
      } catch (err) {
        console.warn("Screenshot failed:", err);
        get().showOSD("Screenshot capture failed");
        return null;
      }
    },

    setAbLoopA: async (time?: number) => {
      const pos = time !== undefined ? time : get().currentTime;
      const currentB = get().abLoop.b;
      const nextB = currentB !== null && currentB > pos ? currentB : null;
      set({ abLoop: { a: pos, b: nextB } });
      await playerService.setAbLoop(pos, nextB);
      get().showOSD(`A-B Loop: Point A set at ${formatSeconds(pos)}`);
    },

    setAbLoopB: async (time?: number) => {
      const pos = time !== undefined ? time : get().currentTime;
      let currentA = get().abLoop.a;
      if (currentA === null || currentA >= pos) {
        currentA = 0;
      }
      set({ abLoop: { a: currentA, b: pos } });
      await playerService.setAbLoop(currentA, pos);
      get().showOSD(
        `A-B Loop: Active (${formatSeconds(currentA)} ➔ ${formatSeconds(pos)})`,
      );
    },

    clearAbLoop: async () => {
      set({ abLoop: { a: null, b: null } });
      await playerService.setAbLoop(null, null);
      get().showOSD("A-B Loop: Cleared");
    },

    selectSecondarySubtitleTrack: async (trackId: number | null) => {
      await playerService.selectSecondarySubtitleTrack(trackId);
      set({ secondarySubtitleTrackId: trackId });
      if (trackId === null || trackId === 0) {
        get().showOSD("Secondary Subtitles: Off");
      } else {
        const track = get().subtitleTracks.find((t) => t.id === trackId);
        get().showOSD(
          `Secondary Subtitles: ${track?.title || track?.lang || `Track ${trackId}`}`,
        );
      }
    },

    dismissNextEpisodePrompt: () => {
      set({ nextEpisodePrompt: null });
    },

    playNextEpisodePrompt: async () => {
      if (isOpeningFile) return;
      const prompt = get().nextEpisodePrompt;
      if (!prompt) return;
      set({ nextEpisodePrompt: null });
      await get().openFile(prompt.nextFilePath, { preserveQueue: true });
    },

    setAutoplayNextEpisodeEnabled: async (enabled: boolean) => {
      set({ autoplayNextEpisodeEnabled: enabled });
      await storageService.setPreference("autoplayNextEpisodeEnabled", enabled);
      get().showOSD(`Next Episode Autoplay: ${enabled ? "Enabled" : "Disabled"}`);
    },

    toggleStats: (enabled?: boolean) => {
      const next = enabled !== undefined ? enabled : !get().showStats;
      set({ showStats: next });
      get().showOSD(next ? "Playback Stats: On" : "Playback Stats: Off");
    },

    toggleUrlModal: (open?: boolean) => {
      set((s) => ({
        isUrlModalOpen: open !== undefined ? open : !s.isUrlModalOpen,
      }));
    },

    bookmarks: [],

    loadBookmarks: async (filePath: string) => {
      const items = await libraryService.getBookmarks(filePath);
      if (get().mediaMetadata?.filePath === filePath || get().bookmarks.length === 0) {
        set({ bookmarks: items });
      }
    },

    addBookmark: async (label?: string) => {
      const state = get();
      const filePath = state.mediaMetadata?.filePath;
      if (!filePath) return;
      const pos = state.currentTime;
      const autoLabel = label?.trim() || `Bookmark (${formatSeconds(pos)})`;
      const created = await libraryService.addBookmark(filePath, pos, autoLabel);
      if (created) {
        set((s) => ({
          bookmarks: [...s.bookmarks, created].sort(
            (a, b) => a.timestamp_seconds - b.timestamp_seconds,
          ),
        }));
        get().showOSD(`Bookmarked at ${formatSeconds(pos)}`);
      }
    },

    deleteBookmark: async (id: number) => {
      await libraryService.deleteBookmark(id);
      set((s) => ({
        bookmarks: s.bookmarks.filter((b) => b.id !== id),
      }));
      get().showOSD("Bookmark removed");
    },

    videoZoom: 0,
    videoPanX: 0,
    videoPanY: 0,

    frameStep: async () => {
      await playerService.frameStep();
      get().showOSD("Frame +1");
    },

    frameBackStep: async () => {
      await playerService.frameBackStep();
      get().showOSD("Frame -1");
    },

    zoomVideo: async (delta: number) => {
      const next = Math.max(-0.5, Math.min(2.0, Math.round((get().videoZoom + delta) * 100) / 100));
      set({ videoZoom: next });
      await playerService.setVideoZoom(next);
      const pct = Math.round(Math.pow(2, next) * 100);
      get().showOSD(`Zoom: ${pct}%`);
    },

    panVideo: async (dx: number, dy: number) => {
      const nextX = Math.max(-0.5, Math.min(0.5, get().videoPanX + dx));
      const nextY = Math.max(-0.5, Math.min(0.5, get().videoPanY + dy));
      set({ videoPanX: nextX, videoPanY: nextY });
      await playerService.setVideoPan(nextX, nextY);
    },

    resetVideoZoom: async () => {
      set({ videoZoom: 0, videoPanX: 0, videoPanY: 0 });
      await playerService.resetVideoZoomPan();
      get().showOSD("Zoom: 100% (Reset)");
    },

    openUrl: async (url: string, options?: { title?: string; audioUrl?: string; userAgent?: string }) => {
      const trimmed = url.trim();
      if (!trimmed) return;
      const target = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;
      const displayTitle = options?.title || target;
      try {
        await playerService.openStream(target, options);
        const currentPlaylist = get().playlist;
        const existingIdx = currentPlaylist.findIndex(
          (item) => item.filePath === target,
        );
        if (existingIdx === -1) {
          const newItem: PlaylistItem = {
            id: `${Date.now()}-${Math.random()}`,
            filePath: target,
            title: displayTitle,
          };
          set({
            playlist: [...currentPlaylist, newItem],
            currentPlaylistIndex: currentPlaylist.length,
          });
        } else {
          set({ currentPlaylistIndex: existingIdx });
        }
        get().showOSD(`Streaming: ${displayTitle}`);
      } catch (err) {
        console.warn("Failed to open stream:", err);
        get().showOSD("Failed to open network stream");
      }
    },

    dispose: async () => {
      clearSleepTimerInterval();
      await globalShortcutsService.dispose();
      await playerService.dispose();
    },
  };
};
