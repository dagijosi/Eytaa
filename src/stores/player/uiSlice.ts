import { invoke } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { StateCreator } from "zustand";
import { playerService } from "../../services/player/mpvPlayerService";
import type { VideoFitMode, VideoAspectOverride } from "../../services/player/types";
import { storageService } from "../../services/storage/storageService";
import type { PlayerStore, UiSlice, WindowGeometry } from "./types";

export const createUiSlice: StateCreator<
  PlayerStore,
  [],
  [],
  UiSlice
> = (set, get) => ({
  osdMessage: null,
  osdTimer: null,
  isControlsVisible: true,
  isPlaylistOpen: false,
  isSettingsOpen: false,
  isLibraryOpen: false,
  isCommandPaletteOpen: false,
  isTranscriptOpen: false,
  videoFitMode: "fit",
  videoAspectOverride: "auto",
  settingsInitialTab: null,

  // Window & TopNav Quick Controls
  isFullscreen: false,
  setIsFullscreen: (isFullscreen: boolean) => set({ isFullscreen }),
  isAlwaysOnTop: false,

  // Picture-in-Picture State
  isPiP: false,
  pipPreviousGeometry: null,

  showOSD: (text: string) => {
    const currentTimer = get().osdTimer;
    if (currentTimer) {
      window.clearTimeout(currentTimer);
    }
    const newTimer = window.setTimeout(() => {
      set({ osdMessage: null, osdTimer: null });
    }, 1800);
    set({ osdMessage: text, osdTimer: newTimer });
  },

  setControlsVisible: (visible: boolean) => {
    set({ isControlsVisible: visible });
  },

  isPlaylistPinned: false,
  setPlaylistPinned: (pinned: boolean) => {
    set({ isPlaylistPinned: pinned });
  },

  togglePlaylistDrawer: (open?: boolean) => {
    set((s) => ({
      isPlaylistOpen: typeof open === "boolean" ? open : !s.isPlaylistOpen,
    }));
  },

  toggleSettingsModal: (open?: boolean | unknown, initialTab?: string) => {
    const isBool = typeof open === "boolean";
    set((s) => ({
      isSettingsOpen: isBool ? open : !s.isSettingsOpen,
      settingsInitialTab: initialTab || (isBool && open ? s.settingsInitialTab : null),
    }));
  },

  toggleLibraryModal: (open?: boolean) => {
    set((s) => ({
      isLibraryOpen: open !== undefined ? open : !s.isLibraryOpen,
    }));
  },

  toggleCommandPalette: (open?: boolean) => {
    set((s) => ({
      isCommandPaletteOpen: open !== undefined ? open : !s.isCommandPaletteOpen,
    }));
  },

  toggleTranscriptDrawer: (open?: boolean) => {
    set((s) => ({
      isTranscriptOpen: open !== undefined ? open : !s.isTranscriptOpen,
    }));
  },

  // Quick Window Controls
  toggleAlwaysOnTop: async () => {
    const next = !get().isAlwaysOnTop;
    try {
      await getCurrentWindow().setAlwaysOnTop(next);
      await storageService.setPreference("alwaysOnTop", next);
      set({ isAlwaysOnTop: next });
      get().showOSD(next ? "Always on Top: Enabled" : "Always on Top: Disabled");
    } catch (e) {
      console.error("Failed to toggle always-on-top:", e);
    }
  },

  // Picture-in-Picture Toggle
  togglePiP: async () => {
    const { isPiP, pipPreviousGeometry } = get();
    if (!isPiP) {
      try {
        const geom = await invoke<WindowGeometry>("enter_pip");
        set({ isPiP: true, pipPreviousGeometry: geom });
        get().showOSD("Picture-in-Picture: On");
      } catch (e) {
        console.error("Failed to enter Picture-in-Picture:", e);
        get().showOSD("PiP mode unavailable");
      }
    } else {
      try {
        const savedAlwaysOnTop =
          (await storageService.getPreference<boolean>("alwaysOnTop")) || false;
        await invoke("exit_pip", {
          restore: pipPreviousGeometry,
          keepAlwaysOnTop: savedAlwaysOnTop,
        });
        set({ isPiP: false, pipPreviousGeometry: null });
        get().showOSD("Exited Picture-in-Picture");
      } catch (e) {
        console.error("Failed to exit Picture-in-Picture:", e);
        set({ isPiP: false });
      }
    }
  },

  setVideoFitMode: async (mode: VideoFitMode) => {
    set({ videoFitMode: mode });
    await playerService.setVideoFit(mode);
    const labels: Record<VideoFitMode, string> = {
      fit: "Fit (Default)",
      fill: "Fill (Crop Edges)",
      stretch: "Stretch (Full Window)",
      cinema: "Cinema Zoom (Crop Bars)",
    };
    get().showOSD(`Scaling: ${labels[mode] || mode}`);
  },

  cycleVideoFitMode: async () => {
    const current = get().videoFitMode;
    const modes: VideoFitMode[] = ["fit", "fill", "stretch", "cinema"];
    const next = modes[(modes.indexOf(current) + 1) % modes.length];
    await get().setVideoFitMode(next);
  },

  setVideoAspectOverride: async (aspect: VideoAspectOverride) => {
    set({ videoAspectOverride: aspect });
    await playerService.setVideoAspectOverride(aspect);
    get().showOSD(`Aspect Ratio: ${aspect === "auto" ? "Auto" : aspect}`);
  },

  cycleVideoAspectOverride: async () => {
    const current = get().videoAspectOverride;
    const ratios: VideoAspectOverride[] = ["auto", "16:9", "21:9", "16:10", "4:3"];
    const next = ratios[(ratios.indexOf(current) + 1) % ratios.length];
    await get().setVideoAspectOverride(next);
  },
});
