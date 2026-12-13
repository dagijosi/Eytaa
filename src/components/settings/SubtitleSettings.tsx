import { useState, useEffect } from "react";
import {
  Subtitles,
  ArrowUpToLine,
  ArrowDownToLine,
  Plus,
  RotateCcw,
  Check,
} from "lucide-react";
import { useThemeStore, DEFAULT_THEME } from "../../stores/themeStore";
import { usePlayerStore } from "../../stores/playerStore";
import { playerService } from "../../services/player/mpvPlayerService";
import { storageService } from "../../services/storage/storageService";
import { SelectDropdown, SelectDropdownOption } from "../common/SelectDropdown";
import { useShallow } from "zustand/react/shallow";

const SUB_FONT_OPTIONS: SelectDropdownOption<string>[] = [
  { value: "Segoe UI", label: "Segoe UI", shortLabel: "Segoe UI", desc: "Clean modern Windows typography" },
  { value: "Inter", label: "Inter", shortLabel: "Inter", desc: "Popular neutral grotesque" },
  { value: "Trebuchet MS", label: "Trebuchet MS", shortLabel: "Trebuchet MS", desc: "Cinema classic legibility" },
  { value: "Arial", label: "Arial", shortLabel: "Arial", desc: "Standard sans-serif" },
  { value: "Roboto", label: "Roboto", shortLabel: "Roboto", desc: "Material geometric" },
  { value: "Georgia", label: "Georgia", shortLabel: "Georgia", desc: "Warm editorial serif" },
  { value: "Consolas", label: "Consolas", shortLabel: "Consolas", desc: "Tabular monospace" },
];

const SUB_BG_OPTIONS: SelectDropdownOption<"outline" | "box" | "none">[] = [
  { value: "outline", label: "Outline & Drop Shadow", shortLabel: "Outline & Shadow", desc: "Crisp stroke with shadow" },
  { value: "box", label: "Cinema Bounding Box", shortLabel: "Cinema Box", desc: "Translucent dark pill behind text" },
  { value: "none", label: "Clean Drop Shadow", shortLabel: "Drop Shadow", desc: "Minimal shadow without border" },
];

const SUB_CODEPAGE_OPTIONS: SelectDropdownOption<string>[] = [
  { value: "auto", label: "Auto Detect (Recommended)", shortLabel: "Auto", desc: "UTF-8 with automatic legacy fallback" },
  { value: "utf-8", label: "UTF-8", shortLabel: "UTF-8", desc: "Universal Unicode encoding" },
  { value: "windows-1256", label: "Arabic (Windows-1256)", shortLabel: "Arabic (1256)", desc: "Legacy Arabic .srt files" },
  { value: "windows-1252", label: "Western European (Windows-1252)", shortLabel: "Western (1252)", desc: "Legacy English/French/Spanish .srt" },
  { value: "windows-1251", label: "Cyrillic (Windows-1251)", shortLabel: "Cyrillic (1251)", desc: "Legacy Russian/Slavic .srt" },
  { value: "shift_jis", label: "Japanese (Shift-JIS)", shortLabel: "Shift-JIS", desc: "Legacy Japanese .srt" },
  { value: "gbk", label: "Chinese (GBK)", shortLabel: "GBK", desc: "Legacy Simplified Chinese .srt" },
  { value: "euc-kr", label: "Korean (EUC-KR)", shortLabel: "EUC-KR", desc: "Legacy Korean .srt" },
];

const COLOR_SWATCHES = ["#ffffff", "#fde047", "#38bdf8", "#4ade80", "#fda4af"];

const PLACEMENT_PRESETS = [
  { label: "Low", value: 18 },
  { label: "Standard", value: 45 },
  { label: "Elevated", value: 85 },
  { label: "High", value: 140 },
];

interface SubtitleSettingsProps {
  onLoadExternalSubtitle: () => Promise<void>;
}

export function SubtitleSettings({ onLoadExternalSubtitle }: SubtitleSettingsProps) {
  const {
    accentColor,
    accentText,
    subFont,
    subSize,
    subColor,
    subBold,
    subItalic,
    subBgStyle,
    subBorderColor,
    subBorderSize,
    subMarginY,
    subAnchor,
    subAutoLift,
    setSubFont,
    setSubSize,
    setSubColor,
    setSubBold,
    setSubItalic,
    setSubBgStyle,
    setSubBorderColor,
    setSubBorderSize,
    setSubMarginY,
    setSubAnchor,
    setSubAutoLift,
  } = useThemeStore(
    useShallow((s) => ({
      accentColor: s.accentColor,
      accentText: s.accentText,
      subFont: s.subFont,
      subSize: s.subSize,
      subColor: s.subColor,
      subBold: s.subBold,
      subItalic: s.subItalic,
      subBgStyle: s.subBgStyle,
      subBorderColor: s.subBorderColor,
      subBorderSize: s.subBorderSize,
      subMarginY: s.subMarginY,
      subAnchor: s.subAnchor,
      subAutoLift: s.subAutoLift,
      setSubFont: s.setSubFont,
      setSubSize: s.setSubSize,
      setSubColor: s.setSubColor,
      setSubBold: s.setSubBold,
      setSubItalic: s.setSubItalic,
      setSubBgStyle: s.setSubBgStyle,
      setSubBorderColor: s.setSubBorderColor,
      setSubBorderSize: s.setSubBorderSize,
      setSubMarginY: s.setSubMarginY,
      setSubAnchor: s.setSubAnchor,
      setSubAutoLift: s.setSubAutoLift,
    })),
  );

  const {
    subtitleTracks,
    currentSubtitleTrackId,
    selectSubtitleTrack,
    subDelay,
    setSubDelay,
  } = usePlayerStore(
    useShallow((s) => ({
      subtitleTracks: s.subtitleTracks,
      currentSubtitleTrackId: s.currentSubtitleTrackId,
      selectSubtitleTrack: s.selectSubtitleTrack,
      subDelay: s.subDelay,
      setSubDelay: s.setSubDelay,
    })),
  );

  const [subCodepage, setSubCodepage] = useState("auto");

  useEffect(() => {
    storageService.getPreference<string>("subCodepage").then((cp) => {
      if (cp) setSubCodepage(cp);
    });
  }, []);

  const handleResetSubtitles = async () => {
    await setSubFont(DEFAULT_THEME.subFont);
    await setSubSize(DEFAULT_THEME.subSize);
    await setSubColor(DEFAULT_THEME.subColor);
    await setSubBold(DEFAULT_THEME.subBold);
    await setSubItalic(DEFAULT_THEME.subItalic);
    await setSubBgStyle(DEFAULT_THEME.subBgStyle);
    await setSubBorderColor(DEFAULT_THEME.subBorderColor);
    await setSubBorderSize(DEFAULT_THEME.subBorderSize);
    await setSubMarginY(DEFAULT_THEME.subMarginY);
    await setSubAnchor(DEFAULT_THEME.subAnchor);
    await setSubAutoLift(DEFAULT_THEME.subAutoLift);
  };

  // Scale preview offset proportionally inside the mini 16:9 preview stage
  const previewEdgeOffsetPx = Math.round(Math.min(72, (subMarginY ?? 45) * 0.34));
  const previewFontSizePx = Math.max(11, Math.min(24, Math.round((subSize ?? 55) * 0.28)));

  return (
    <div className="space-y-5">
      {/* Header + Reset */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Subtitles style={{ color: accentColor }} className="w-4 h-4" />
            <span>Subtitle Placement &amp; Styling</span>
          </h3>
          <p className="text-xs text-neutral-400 mt-0.5">
            Customize position, typography, contrast, and sync in real time
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleResetSubtitles()}
          style={{ color: accentColor }}
          className="flex items-center gap-1.5 text-xs font-medium hover:brightness-110 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* Live Placement & Style Preview Stage */}
      <div className="relative h-36 w-full rounded-2xl overflow-hidden border border-white/10 bg-gradient-to-br from-neutral-900 via-slate-900 to-black shadow-inner flex items-center justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.06),transparent_60%)] pointer-events-none" />
        <span className="text-[10px] font-mono uppercase tracking-widest text-white/20 select-none">
          Live Preview ({subAnchor === "top" ? "Top" : "Bottom"} • {subMarginY} px)
        </span>
        <div
          className="absolute left-4 right-4 flex justify-center pointer-events-none transition-all duration-150"
          style={
            subAnchor === "top"
              ? { top: `${Math.max(8, previewEdgeOffsetPx)}px` }
              : { bottom: `${Math.max(8, previewEdgeOffsetPx)}px` }
          }
        >
          <span
            style={{
              fontFamily: subFont || "Segoe UI",
              fontSize: `${previewFontSizePx}px`,
              color: subColor || "#ffffff",
              fontWeight: subBold ? 700 : 400,
              fontStyle: subItalic ? "italic" : "normal",
              backgroundColor: subBgStyle === "box" ? "rgba(0, 0, 0, 0.72)" : "transparent",
              padding: subBgStyle === "box" ? "3px 10px" : "0",
              borderRadius: subBgStyle === "box" ? "6px" : "0",
              textShadow:
                subBgStyle === "outline"
                  ? `0 0 ${Math.max(1, subBorderSize)}px ${subBorderColor}, 0 1px 2px ${subBorderColor}`
                  : subBgStyle === "none"
                    ? "0 2px 4px rgba(0,0,0,0.9)"
                    : "none",
            }}
            className="text-center leading-snug max-w-[90%]"
          >
            Every story, in view.
          </span>
        </div>
      </div>

      {/* Section 1: Placement & Positioning */}
      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-white">Screen Anchor</span>
            <p className="text-[11px] text-neutral-400">
              Pin subtitles to the bottom or top of the video frame
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
            <button
              type="button"
              onClick={() => void setSubAnchor("bottom")}
              style={subAnchor === "bottom" ? { backgroundColor: accentColor, color: accentText } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                subAnchor === "bottom" ? "shadow" : "text-neutral-400 hover:text-white"
              }`}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Bottom</span>
            </button>
            <button
              type="button"
              onClick={() => void setSubAnchor("top")}
              style={subAnchor === "top" ? { backgroundColor: accentColor, color: accentText } : undefined}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                subAnchor === "top" ? "shadow" : "text-neutral-400 hover:text-white"
              }`}
            >
              <ArrowUpToLine className="w-3.5 h-3.5" />
              <span>Top</span>
            </button>
          </div>
        </div>

        {/* Vertical Position Slider + Presets */}
        <div className="space-y-2 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="font-semibold text-neutral-200">
                Vertical Distance ({subAnchor === "top" ? "from top" : "from bottom"})
              </span>
              <p className="text-[11px] text-neutral-400">
                Move subtitles lower toward the edge or higher into the frame
              </p>
            </div>
            <span className="font-mono text-xs text-neutral-200 font-semibold">
              {subMarginY ?? 45} px
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void setSubMarginY((subMarginY ?? 45) - 10)}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-neutral-300 cursor-pointer"
            >
              Lower
            </button>
            <input
              type="range"
              min={0}
              max={220}
              step={2}
              value={subMarginY ?? 45}
              onChange={(e) => void setSubMarginY(Number(e.target.value))}
              style={{ accentColor }}
              className="flex-1 h-1.5 bg-white/20 rounded-lg cursor-pointer"
            />
            <button
              type="button"
              onClick={() => void setSubMarginY((subMarginY ?? 45) + 10)}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-mono text-neutral-300 cursor-pointer"
            >
              Higher
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {PLACEMENT_PRESETS.map((preset) => {
              const active = Math.abs((subMarginY ?? 45) - preset.value) <= 4;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => void setSubMarginY(preset.value)}
                  style={active ? { backgroundColor: accentColor, color: accentText } : undefined}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? "shadow"
                      : "bg-white/5 text-neutral-300 hover:bg-white/10 border border-white/5"
                  }`}
                >
                  {preset.label} ({preset.value}px)
                </button>
              );
            })}
          </div>
        </div>

        {/* Auto-Lift Toggle */}
        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div>
            <span className="text-xs font-semibold text-neutral-200">
              Auto-Lift Above Control Bar
            </span>
            <p className="text-[11px] text-neutral-400">
              Automatically raises bottom subtitles when player controls are visible and lowers them when hidden
            </p>
          </div>
          <input
            type="checkbox"
            checked={subAutoLift ?? true}
            onChange={(e) => void setSubAutoLift(e.target.checked)}
            style={{ accentColor }}
            className="w-4 h-4 rounded bg-neutral-800 border-white/20 cursor-pointer shrink-0"
          />
        </div>
      </div>

      {/* Section 2: Typography & Contrast */}
      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <span className="font-semibold text-neutral-200 text-xs">Font Typeface</span>
            <p className="text-[11px] text-neutral-400">Font rendered on screen</p>
          </div>
          <SelectDropdown<string>
            value={subFont || "Segoe UI"}
            onChange={(font) => setSubFont(font)}
            options={SUB_FONT_OPTIONS}
            menuHeader="Subtitle Font"
            width="w-60"
          />
        </div>

        <div className="space-y-1.5 pt-2 border-t border-white/5">
          <div className="flex justify-between text-xs">
            <span className="text-neutral-200 font-semibold">Font Size</span>
            <span className="font-mono text-neutral-300">{subSize} pt</span>
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={subSize}
            onChange={(e) => void setSubSize(Number(e.target.value))}
            style={{ accentColor }}
            className="w-full h-1.5 bg-white/20 rounded-lg cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div>
            <span className="font-semibold text-neutral-200 text-xs">Text Color</span>
            <p className="text-[11px] text-neutral-400">Quick swatches or custom color</p>
          </div>
          <div className="flex items-center gap-2">
            {COLOR_SWATCHES.map((hex) => {
              const active = subColor.toLowerCase() === hex.toLowerCase();
              return (
                <button
                  key={hex}
                  type="button"
                  onClick={() => void setSubColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-5 h-5 rounded-full border transition cursor-pointer flex items-center justify-center ${
                    active ? "border-white scale-110 shadow" : "border-white/25 opacity-80 hover:opacity-100"
                  }`}
                  title={hex}
                >
                  {active && <Check className="w-3 h-3 text-black" />}
                </button>
              );
            })}
            <input
              type="color"
              value={subColor}
              onChange={(e) => void setSubColor(e.target.value)}
              className="w-7 h-7 rounded border-none bg-transparent cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 cursor-pointer">
            <span className="text-xs font-medium text-neutral-200">Bold Text</span>
            <input
              type="checkbox"
              checked={Boolean(subBold)}
              onChange={(e) => void setSubBold(e.target.checked)}
              style={{ accentColor }}
              className="w-4 h-4 rounded bg-neutral-800 border-white/20 cursor-pointer"
            />
          </label>
          <label className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 border border-white/5 cursor-pointer">
            <span className="text-xs font-medium text-neutral-200">Italicize</span>
            <input
              type="checkbox"
              checked={Boolean(subItalic)}
              onChange={(e) => void setSubItalic(e.target.checked)}
              style={{ accentColor }}
              className="w-4 h-4 rounded bg-neutral-800 border-white/20 cursor-pointer"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div>
            <span className="font-semibold text-neutral-200 text-xs">Contrast Style</span>
            <p className="text-[11px] text-neutral-400">Outline stroke, cinema box, or drop shadow</p>
          </div>
          <SelectDropdown<"outline" | "box" | "none">
            value={subBgStyle || "outline"}
            onChange={(style) => setSubBgStyle(style)}
            options={SUB_BG_OPTIONS}
            menuHeader="Contrast Style"
            width="w-60"
          />
        </div>

        {subBgStyle === "outline" && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/5">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-neutral-300 font-medium">Outline Size</span>
                <span className="font-mono text-neutral-400">{subBorderSize} px</span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={0.5}
                value={subBorderSize}
                onChange={(e) => void setSubBorderSize(Number(e.target.value))}
                style={{ accentColor }}
                className="w-full h-1.5 bg-white/20 rounded-lg cursor-pointer"
              />
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/5 border border-white/5">
              <span className="text-xs font-medium text-neutral-300">Outline Color</span>
              <input
                type="color"
                value={subBorderColor}
                onChange={(e) => void setSubBorderColor(e.target.value)}
                className="w-6 h-6 rounded border-none bg-transparent cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>

      {/* Section 3: Sync, Tracks & Encoding */}
      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3.5">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-neutral-200 font-semibold">Subtitle Delay (Sync)</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-neutral-300">{subDelay.toFixed(1)} s</span>
              {subDelay !== 0 && (
                <button
                  type="button"
                  onClick={() => void setSubDelay(0)}
                  className="text-[11px] text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            min={-5}
            max={5}
            step={0.1}
            value={subDelay}
            onChange={(e) => void setSubDelay(Number(e.target.value))}
            style={{ accentColor }}
            className="w-full h-1.5 bg-white/20 rounded-lg cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5">
          <div>
            <span className="font-semibold text-neutral-200 text-xs">Character Encoding</span>
            <p className="text-[11px] text-neutral-400">Fallback codepage for legacy .srt files</p>
          </div>
          <SelectDropdown<string>
            value={subCodepage}
            onChange={async (val) => {
              setSubCodepage(val);
              await storageService.setPreference("subCodepage", val);
              await playerService.setMpvProperty("sub-codepage", val);
            }}
            options={SUB_CODEPAGE_OPTIONS}
            menuHeader="Subtitle Character Encoding"
            width="w-60"
          />
        </div>

        <div className="pt-2 border-t border-white/5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-200">
              Active Tracks ({subtitleTracks.length})
            </span>
            <button
              type="button"
              onClick={() => void onLoadExternalSubtitle()}
              style={{ color: accentColor }}
              className="flex items-center gap-1 text-xs font-medium hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Load .SRT / .ASS</span>
            </button>
          </div>
          {subtitleTracks.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => void selectSubtitleTrack(0)}
                style={!currentSubtitleTrackId ? { backgroundColor: accentColor, color: accentText } : undefined}
                className={`px-2.5 py-1 rounded-lg text-xs transition cursor-pointer ${
                  !currentSubtitleTrackId
                    ? "font-semibold shadow"
                    : "bg-white/5 text-neutral-300 hover:bg-white/10"
                }`}
              >
                Off
              </button>
              {subtitleTracks.map((track) => {
                const active = currentSubtitleTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => void selectSubtitleTrack(track.id)}
                    style={active ? { backgroundColor: accentColor, color: accentText } : undefined}
                    className={`px-2.5 py-1 rounded-lg text-xs transition cursor-pointer ${
                      active
                        ? "font-semibold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {track.title || track.lang || `Track ${track.id}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
