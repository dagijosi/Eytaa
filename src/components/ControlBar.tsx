import { useShallow } from "zustand/react/shallow";
import { usePlayerStore } from "../stores/playerStore";
import { useThemeStore } from "../stores/themeStore";
import { ProgressScrubber } from "./controlBar/ProgressScrubber";
import { TransportControls } from "./controlBar/TransportControls";
import { VolumeControl } from "./controlBar/VolumeControl";
import { TimeDisplay } from "./controlBar/TimeDisplay";
import { AudioTrackMenu, SubtitleMenu } from "./controlBar/TrackMenus";
import { ChapterBookmarkMenu } from "./controlBar/ChapterBookmarkMenu";
import { SpeedMenu, RepeatMenu, ProfileMenu } from "./controlBar/PlaybackMenus";
import { MoreMenu } from "./controlBar/MoreMenu";
import {
  VideoFitButton,
  AutoPlayNextButton,
  SleepTimerButton,
  PlaylistButton,
  PipButton,
  SettingsButton,
  FullscreenButton,
} from "./controlBar/RightButtons";

export function ControlBar() {
  const {
    status,
    duration,
    volume,
    muted,
    playbackRate,
    subtitleTracks,
    audioTracks,
    currentAudioTrackId,
    selectAudioTrack,
    currentSubtitleTrackId,
    secondarySubtitleTrackId,
    selectSecondarySubtitleTrack,
    playlist,
    togglePlayback,
    seek,
    seekRelative,
    setVolume,
    toggleMute,
    setPlaybackRate,
    selectSubtitleTrack,
    toggleSubtitleTrack,
    loadSubtitle,
    playNext,
    playPrevious,
    togglePlaylistDrawer,
    toggleSettingsModal,
    videoFitMode,
    setVideoFitMode,
    cycleVideoFitMode,
    videoAspectOverride,
    setVideoAspectOverride,
    cycleVideoAspectOverride,
    isPiP,
    togglePiP,
    sleepTimer,
    toggleSleepTimer,
    isNightListening,
    toggleNightListening,
    profiles,
    activeProfileId,
    applyProfile,
    repeatMode,
    setRepeatMode,
    autoPlayNext,
    toggleAutoPlayNext,
    takeScreenshot,
    showStats,
    toggleStats,
    subDelay,
    changeSubDelay,
    setSubDelay,
    audioDelay,
    changeAudioDelay,
    setAudioDelay,
  } = usePlayerStore(
    useShallow((s) => ({
      status: s.status,
      duration: s.duration,
      volume: s.volume,
      muted: s.muted,
      playbackRate: s.playbackRate,
      subtitleTracks: s.subtitleTracks,
      audioTracks: s.audioTracks,
      currentAudioTrackId: s.currentAudioTrackId,
      selectAudioTrack: s.selectAudioTrack,
      currentSubtitleTrackId: s.currentSubtitleTrackId,
      secondarySubtitleTrackId: s.secondarySubtitleTrackId,
      selectSecondarySubtitleTrack: s.selectSecondarySubtitleTrack,
      playlist: s.playlist,
      togglePlayback: s.togglePlayback,
      seek: s.seek,
      seekRelative: s.seekRelative,
      setVolume: s.setVolume,
      toggleMute: s.toggleMute,
      setPlaybackRate: s.setPlaybackRate,
      selectSubtitleTrack: s.selectSubtitleTrack,
      toggleSubtitleTrack: s.toggleSubtitleTrack,
      loadSubtitle: s.loadSubtitle,
      playNext: s.playNext,
      playPrevious: s.playPrevious,
      togglePlaylistDrawer: s.togglePlaylistDrawer,
      toggleSettingsModal: s.toggleSettingsModal,
      videoFitMode: s.videoFitMode,
      setVideoFitMode: s.setVideoFitMode,
      cycleVideoFitMode: s.cycleVideoFitMode,
      videoAspectOverride: s.videoAspectOverride,
      setVideoAspectOverride: s.setVideoAspectOverride,
      cycleVideoAspectOverride: s.cycleVideoAspectOverride,
      isPiP: s.isPiP,
      togglePiP: s.togglePiP,
      sleepTimer: s.sleepTimer,
      toggleSleepTimer: s.toggleSleepTimer,
      isNightListening: s.isNightListening,
      toggleNightListening: s.toggleNightListening,
      profiles: s.profiles,
      activeProfileId: s.activeProfileId,
      applyProfile: s.applyProfile,
      repeatMode: s.repeatMode,
      setRepeatMode: s.setRepeatMode,
      autoPlayNext: s.autoPlayNext,
      toggleAutoPlayNext: s.toggleAutoPlayNext,
      takeScreenshot: s.takeScreenshot,
      showStats: s.showStats,
      toggleStats: s.toggleStats,
      subDelay: s.subDelay,
      changeSubDelay: s.changeSubDelay,
      setSubDelay: s.setSubDelay,
      audioDelay: s.audioDelay,
      changeAudioDelay: s.changeAudioDelay,
      setAudioDelay: s.setAudioDelay,
    })),
  );

  const { controlBarStyle, hiddenControlButtons } = useThemeStore();
  const isHidden = (id: string) => hiddenControlButtons.includes(id);
  const isPlaying = status === "playing";
  const isFloating = controlBarStyle === "floating";
  const isMinimal = controlBarStyle === "minimal";

  return (
    <div
      className={`relative select-none transition-all duration-300 z-30 ${
        isFloating
          ? "mx-2 sm:mx-6 md:mx-10 mb-2 sm:mb-4 px-3 sm:px-6 py-2 sm:py-3 ui-glass-panel shadow-2xl"
          : isMinimal
          ? "mx-3 sm:mx-8 mb-2 px-3 sm:px-5 py-1.5 ui-glass-panel shadow-xl"
          : "w-full px-2 sm:px-6 pb-3 sm:pb-4 pt-1.5 ui-glass-bar border-t border-white/10"
      }`}
    >
      <div className="w-full flex flex-col gap-1.5 sm:gap-2">
        {/* Progress Scrubber */}
        <ProgressScrubber duration={duration} seek={seek} />

        {/* Controls Ribbon (Responsive flex-nowrap) */}
        <div className="flex items-center justify-between gap-1 sm:gap-3 w-full min-w-0">
          {/* Left: Playback controls, Volume & Time */}
          <div className="flex items-center gap-1 sm:gap-2 shrink min-w-0">
            <TransportControls
              isPlaying={isPlaying}
              playlistLength={playlist.length}
              onTogglePlayback={togglePlayback}
              onSeekRelative={seekRelative}
              onPlayPrevious={playPrevious}
              onPlayNext={playNext}
            />

            <VolumeControl
              volume={volume}
              muted={muted}
              onToggleMute={toggleMute}
              onSetVolume={setVolume}
            />

            <TimeDisplay duration={duration} />
          </div>

          {/* Right: Secondary Options (Intelligently collapses into More ... menu on small screens) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <SpeedMenu playbackRate={playbackRate} onSetPlaybackRate={setPlaybackRate} />

            <AudioTrackMenu
              audioTracks={audioTracks}
              currentAudioTrackId={currentAudioTrackId}
              onSelectAudioTrack={selectAudioTrack}
              audioDelay={audioDelay}
              onChangeAudioDelay={changeAudioDelay}
              onSetAudioDelay={setAudioDelay}
              isNightListening={isNightListening}
              onToggleNightListening={toggleNightListening}
            />

            <SubtitleMenu
              subtitleTracks={subtitleTracks}
              currentSubtitleTrackId={currentSubtitleTrackId}
              onSelectSubtitleTrack={selectSubtitleTrack}
              onToggleSubtitleTrack={toggleSubtitleTrack}
              onLoadSubtitle={loadSubtitle}
              subDelay={subDelay}
              onChangeSubDelay={changeSubDelay}
              onSetSubDelay={setSubDelay}
              secondarySubtitleTrackId={secondarySubtitleTrackId}
              onSelectSecondarySubtitleTrack={selectSecondarySubtitleTrack}
            />

            {!isHidden("chapters") && <ChapterBookmarkMenu />}

            {!isHidden("fit") && (
              <VideoFitButton
                videoFitMode={videoFitMode}
                onSetVideoFitMode={setVideoFitMode}
                videoAspectOverride={videoAspectOverride}
                onSetVideoAspectOverride={setVideoAspectOverride}
              />
            )}

            {!isHidden("autoplay") && (
              <AutoPlayNextButton
                autoPlayNext={autoPlayNext}
                onToggleAutoPlayNext={toggleAutoPlayNext}
              />
            )}

            {!isHidden("repeat") && (
              <RepeatMenu repeatMode={repeatMode} onSetRepeatMode={setRepeatMode} />
            )}

            {!isHidden("profiles") && (
              <ProfileMenu
                profiles={profiles}
                activeProfileId={activeProfileId}
                onApplyProfile={applyProfile}
                onToggleSettingsModal={toggleSettingsModal}
              />
            )}

            {!isHidden("sleep") && (
              <SleepTimerButton
                sleepTimer={sleepTimer}
                isNightListening={isNightListening}
                onToggleSleepTimer={toggleSleepTimer}
              />
            )}

            <PlaylistButton
              playlistLength={playlist.length}
              onTogglePlaylistDrawer={togglePlaylistDrawer}
            />

            {!isHidden("pip") && <PipButton isPiP={isPiP} onTogglePiP={togglePiP} />}

            <MoreMenu
              playbackRate={playbackRate}
              onSetPlaybackRate={setPlaybackRate}
              audioTracks={audioTracks}
              currentAudioTrackId={currentAudioTrackId}
              onSelectAudioTrack={selectAudioTrack}
              audioDelay={audioDelay}
              onChangeAudioDelay={changeAudioDelay}
              onSetAudioDelay={setAudioDelay}
              isNightListening={isNightListening}
              onToggleNightListening={toggleNightListening}
              autoPlayNext={autoPlayNext}
              onToggleAutoPlayNext={toggleAutoPlayNext}
              repeatMode={repeatMode}
              onSetRepeatMode={setRepeatMode}
              videoFitMode={videoFitMode}
              onCycleVideoFitMode={cycleVideoFitMode}
              videoAspectOverride={videoAspectOverride}
              onCycleVideoAspectOverride={cycleVideoAspectOverride}
              profiles={profiles}
              activeProfileId={activeProfileId}
              onApplyProfile={applyProfile}
              onTakeScreenshot={takeScreenshot}
              showStats={showStats}
              onToggleStats={toggleStats}
              onToggleSleepTimer={toggleSleepTimer}
              onToggleSettingsModal={toggleSettingsModal}
            />

            <SettingsButton onToggleSettingsModal={toggleSettingsModal} />

            <FullscreenButton />
          </div>
        </div>
      </div>
    </div>
  );
}
