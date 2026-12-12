import { useState } from "react";
import {
  Check,
  Eye,
  RotateCcw,
  Type,
  Layout,
  Download,
  Upload,
  Bookmark,
  Trash2,
  Layers,
  Palette,
  CheckCircle2,
  Info,
  Zap,
  Sparkles,
  Share2,
  FileDown,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  useThemeStore,
  ACCENT_PRESETS,
  COMPLETE_THEME_PRESETS,
} from "../../stores/themeStore";
import { AppearanceSandbox, type SandboxPreviewFocus } from "./AppearanceSandbox";

interface AppearanceSettingsProps {
  [key: string]: any;
}

type AppearanceSubTab = "themes" | "surface" | "controls" | "subtitles" | "library_hud";

const WINDOWS_FONTS = [
  { id: "Segoe UI", name: "Segoe UI", family: "'Segoe UI', sans-serif", note: "Windows Default" },
  { id: "Arial", name: "Arial", family: "Arial, sans-serif", note: "Clean Standard" },
  { id: "Trebuchet MS", name: "Trebuchet MS", family: "'Trebuchet MS', sans-serif", note: "Humanist" },
  { id: "Georgia", name: "Georgia", family: "Georgia, serif", note: "Cinematic Serif" },
  { id: "Tahoma", name: "Tahoma", family: "Tahoma, sans-serif", note: "Ultra Legible" },
  { id: "Verdana", name: "Verdana", family: "Verdana, sans-serif", note: "Wide Geometry" },
  { id: "Impact", name: "Impact", family: "Impact, sans-serif", note: "Bold Cinema" },
  { id: "Consolas", name: "Consolas", family: "Consolas, monospace", note: "Sci-Fi Mono" },
];

const POPULAR_SUBTITLE_COLORS = [
  { color: "#ffffff", label: "Pure White" },
  { color: "#fef08a", label: "Golden Yellow" },
  { color: "#ffff00", label: "Vivid Yellow" },
  { color: "#67e8f9", label: "Cyber Cyan" },
  { color: "#34d399", label: "Neon Mint" },
  { color: "#fbcfe8", label: "Rose Quartz" },
  { color: "#e2e8f0", label: "Soft Slate" },
  { color: "#fb923c", label: "Warm Amber" },
];

export function AppearanceSettings(_props?: AppearanceSettingsProps) {
  const {
    accentId,
    accentColor,
    accentGlow,
    accentText,
    glassStyle,
    glassOpacity,
    glassBlur,
    glassBorder,
    controlBarStyle,
    uiRounded,
    scrubberGlow,
    scrubberGlowIntensity,
    scrubberHeight,
    showChapterMarkers,
    subFont,
    subSize,
    subColor,
    subBold,
    subItalic,
    subBgStyle,
    subBorderSize,
    subBorderColor,
    subMarginY,
    customThemes,
    applyThemePreset,
    setAccentPreset,
    setCustomAccentColor,
    setGlassStyle,
    setGlassOpacity,
    setGlassBlur,
    setGlassBorder,
    setControlBarStyle,
    setUiRounded,
    setScrubberGlow,
    setScrubberGlowIntensity,
    setScrubberHeight,
    setShowChapterMarkers,
    setSubColor,
    setSubSize,
    setSubFont,
    setSubBold,
    setSubItalic,
    setSubBgStyle,
    setSubBorderSize,
    setSubBorderColor,
    setSubMarginY,
    saveCustomTheme,
    deleteCustomTheme,
    applyCustomTheme,
    exportThemeJson,
    exportThemeShareCode,
    importThemeJson,
    ecoBlur,
    motionPreset,
    autoEcoOnBattery,
    uiDensity,
    uiSurfaceContrast,
    libraryDensity,
    libraryStartupTab,
    launchToLibrary,
    cardShowFileSize,
    cardShowNewBadge,
    cardShowWatchedBadge,
    osdPosition,
    hiddenControlButtons,
    updateUiSettings,
    resetTheme,
  } = useThemeStore();

  const [activeSubTab, setActiveSubTab] = useState<AppearanceSubTab>("themes");
  const [previewFocus, setPreviewFocus] = useState<SandboxPreviewFocus>("player");
  const [feelTestOpen, setFeelTestOpen] = useState(false);
  const [customAccentHex, setCustomAccentHex] = useState(accentColor);
  const [customSubHex, setCustomSubHex] = useState(subColor);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSavingTheme, setIsSavingTheme] = useState(false);
  const [newThemeName, setNewThemeName] = useState("");
  const [isImportingTheme, setIsImportingTheme] = useState(false);
  const [importJsonText, setImportJsonText] = useState("");
  const [saveImportedAsPreset, setSaveImportedAsPreset] = useState(true);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleCopyShareCode = async (customThemeId?: string, label?: string) => {
    try {
      const code = exportThemeShareCode(customThemeId);
      await navigator.clipboard.writeText(code);
      showToast(label ? `Share code for "${label}" copied!` : "Shareable theme code copied to clipboard!");
    } catch {
      showToast("Failed to copy share code.");
    }
  };

  const handleDownloadThemeFile = () => {
    const jsonStr = exportThemeJson();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eytaa-custom-theme.json";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded eytaa-custom-theme.json!");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await importThemeJson(text, { saveAsPreset: saveImportedAsPreset });
      if (res.ok) {
        setIsImportingTheme(false);
        setImportJsonText("");
        showToast(res.name ? `Imported & applied "${res.name}"!` : "Theme file imported and applied!");
      } else {
        showToast("Invalid theme file format.");
      }
    } catch {
      showToast("Could not read theme file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleSaveTheme = async () => {
    if (!newThemeName.trim()) return;
    await saveCustomTheme(newThemeName.trim());
    setNewThemeName("");
    setIsSavingTheme(false);
    showToast("Custom theme saved successfully!");
  };

  const handleImportSubmit = async () => {
    if (!importJsonText.trim()) return;
    const res = await importThemeJson(importJsonText.trim(), { saveAsPreset: saveImportedAsPreset });
    if (res.ok) {
      setIsImportingTheme(false);
      setImportJsonText("");
      showToast(res.name ? `Imported & applied "${res.name}"!` : "Theme imported and applied!");
    } else {
      showToast("Invalid theme share code or JSON.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toastMessage && (
        <div
          style={{ backgroundColor: accentColor, color: accentText }}
          className="p-2.5 px-4 rounded-xl shadow-xl text-xs font-bold flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-200"
        >
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="opacity-80 hover:opacity-100 ml-3"
          >
            ✕
          </button>
        </div>
      )}

      {/* Live Interactive Sandbox Preview (Player + Library + Subtitles + Controls) */}
      <AppearanceSandbox
        previewFocus={previewFocus}
        onChangeFocus={setPreviewFocus}
      />

      {/* Segmented Section Navigator (Tab Pills) */}
      <div className="flex flex-wrap items-center p-1 bg-white/[0.04] border border-white/10 rounded-xl gap-1">
        {[
          { id: "themes", label: "Themes & Colors", icon: <Palette className="w-3.5 h-3.5" /> },
          { id: "surface", label: "Surface & Glass", icon: <Layers className="w-3.5 h-3.5" /> },
          { id: "controls", label: "Player Controls", icon: <Layout className="w-3.5 h-3.5" /> },
          { id: "subtitles", label: "Subtitles", icon: <Type className="w-3.5 h-3.5" /> },
          { id: "library_hud", label: "Library & HUD", icon: <Eye className="w-3.5 h-3.5" /> },
        ].map((tab) => {
          const isActive = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                const next = tab.id as AppearanceSubTab;
                setActiveSubTab(next);
                if (next === "library_hud") setPreviewFocus("library");
                else if (next === "subtitles") setPreviewFocus("subtitles");
                else if (next === "controls") setPreviewFocus("controls");
                else setPreviewFocus("player");
              }}
              style={
                isActive
                  ? {
                      color: accentText,
                    }
                  : undefined
              }
              className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold ui-press cursor-pointer ${
                isActive
                  ? "font-bold"
                  : "text-neutral-400 hover:text-white hover:bg-white/5"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="appearance-subtab-pill"
                  style={{ backgroundColor: accentColor, boxShadow: `0 2px 8px ${accentGlow}` }}
                  className="absolute inset-0 rounded-lg"
                  transition={{ type: "spring", stiffness: 520, damping: 36 }}
                />
              )}
              <span className="relative z-10">{tab.icon}</span>
              <span className="hidden sm:inline relative z-10">{tab.label}</span>
              <span className="sm:hidden relative z-10">{tab.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Themes & Colors */}
      {activeSubTab === "themes" && (
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Section 1A: Primary Accent Color */}
          <div className="space-y-3 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
                <Palette className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Primary Accent Color</span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Applies to playback controls, buttons, scrubber progress line, and active state indicators
              </p>
            </div>

            {/* Active Theme Skin Sync Banner */}
            {(() => {
              const activeSkin = COMPLETE_THEME_PRESETS.find((p) => p.id === accentId);
              if (!activeSkin) return null;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shadow-sm"
                      style={{ backgroundColor: activeSkin.accentColor }}
                    />
                    <span className="text-neutral-300">
                      Accent synced from skin: <strong className="text-white font-semibold">{activeSkin.name}</strong>
                    </span>
                  </div>
                  <span className="text-[10px] text-neutral-400">
                    Click any swatch below to customize independently
                  </span>
                </div>
              );
            })()}

            {/* Accent Presets Swatches */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {ACCENT_PRESETS.map((preset) => {
                const isSelected = accentId === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setAccentPreset(preset.id)}
                    className={`flex items-center gap-2 p-2 rounded-xl border transition text-left cursor-pointer ${
                      isSelected
                        ? "bg-white/10 border-white/40 shadow-lg scale-[1.02]"
                        : "bg-white/[0.03] border-white/5 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div
                      style={{
                        backgroundColor: preset.color,
                        boxShadow: isSelected ? `0 0 10px ${preset.glow}` : "none",
                      }}
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 border border-black/20"
                    >
                      {isSelected && <Check className="w-3 h-3" style={{ color: preset.text }} />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{preset.name}</div>
                      <div className="text-[9px] font-mono text-neutral-400 uppercase">
                        {preset.color}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Custom Accent Color Wheel & Hex */}
            <div className="p-3 rounded-xl bg-black/30 border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => {
                    setCustomAccentHex(e.target.value);
                    setCustomAccentColor(e.target.value);
                  }}
                  className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                  title="Pick custom accent color"
                />
                <div>
                  <div className="text-xs font-semibold text-white">Custom Accent Wheel</div>
                  <div className="text-[11px] text-neutral-400">Dial in any color on the spectrum</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customAccentHex}
                  onChange={(e) => {
                    setCustomAccentHex(e.target.value);
                    if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                      setCustomAccentColor(e.target.value);
                    }
                  }}
                  placeholder="#F59E0B"
                  maxLength={7}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs font-mono text-white text-center uppercase focus:outline-none focus:border-white/40"
                />
                <div
                  style={{ backgroundColor: accentColor, color: accentText }}
                  className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg font-mono flex items-center gap-1 shadow border border-black/20"
                >
                  <Check className="w-3 h-3" />
                  <span>{accentText === "#0a0a0a" ? "DARK TEXT" : "LIGHT TEXT"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 1B: Complete Aesthetic Themes */}
          <div className="space-y-3 p-4 rounded-2xl bg-white/[0.02] border border-white/5">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-white uppercase tracking-wider">
                <Palette className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Curated Design Skins</span>
              </div>
              <p className="text-xs text-neutral-400 mt-0.5">
                Handcrafted modern looks that re-style surfaces, control layout, glassmorphism, and subtitles together
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {COMPLETE_THEME_PRESETS.map((preset) => {
                const isSelected = accentId === preset.id;
                const skinRadius =
                  preset.uiRounded === "pill"
                    ? "16px"
                    : preset.uiRounded === "sharp"
                    ? "4px"
                    : "11px";
                return (
                  <button
                    key={preset.id}
                    onClick={() => applyThemePreset(preset.id)}
                    style={{
                      borderRadius: skinRadius,
                      borderColor: isSelected ? preset.accentColor : undefined,
                      boxShadow: isSelected ? `0 4px 20px ${preset.accentGlow}` : undefined,
                    }}
                    className={`flex flex-col p-3 border text-left ui-press cursor-pointer group ${
                      isSelected
                        ? "bg-white/[0.09]"
                        : "bg-white/[0.025] border-white/10 hover:bg-white/[0.06] hover:border-white/20"
                    }`}
                  >
                    {/* Visual Skin Swatch Strip */}
                    <div
                      style={{
                        backgroundColor:
                          preset.glassStyle === "oled"
                            ? "#000000"
                            : preset.glassStyle === "aero"
                            ? "rgba(18, 22, 32, 0.72)"
                            : "rgba(18, 19, 24, 0.9)",
                        borderColor:
                          preset.glassBorder === "glow"
                            ? preset.accentColor
                            : "rgba(255,255,255,0.12)",
                        borderRadius: preset.uiRounded === "pill" ? "9999px" : "8px",
                      }}
                      className="w-full px-2.5 py-1.5 mb-2.5 border flex items-center justify-between"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          style={{
                            backgroundColor: preset.accentColor,
                            boxShadow: `0 0 8px ${preset.accentGlow}`,
                          }}
                          className="w-3 h-3 rounded-full shrink-0"
                        />
                        <span className="h-1.5 w-10 rounded-full bg-white/20" />
                      </div>
                      {isSelected ? (
                        <span
                          style={{ backgroundColor: preset.accentColor, color: preset.accentText }}
                          className="text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase flex items-center gap-0.5"
                        >
                          <Check className="w-2.5 h-2.5" /> Active
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-neutral-400 uppercase">
                          {preset.glassStyle} • {preset.uiRounded}
                        </span>
                      )}
                    </div>

                    <div className="text-xs font-bold text-white group-hover:text-neutral-100">
                      {preset.name}
                    </div>
                    <div className="text-[11px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                      {preset.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 1C: Backup, Import & Custom Presets Toolbar */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Theme Profiles & Backup
                </h4>
                <p className="text-xs text-neutral-400">
                  Save your current style as a personal preset, or share via JSON
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setIsSavingTheme(true)}
                  style={{ backgroundColor: accentColor, color: accentText }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold ui-press shadow hover:brightness-110 cursor-pointer"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Save Look</span>
                </button>
                <button
                  onClick={() => void handleCopyShareCode()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-200 hover:text-white border border-white/10 text-xs font-semibold ui-press cursor-pointer"
                  title="Copy a compact EYTAA1 share code to send to others"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share Code</span>
                </button>
                <button
                  onClick={handleDownloadThemeFile}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-200 hover:text-white border border-white/10 text-xs font-semibold ui-press cursor-pointer"
                  title="Download theme as a .json file"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Export File</span>
                </button>
                <button
                  onClick={() => setIsImportingTheme(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-200 hover:text-white border border-white/10 text-xs font-semibold ui-press cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import</span>
                </button>
              </div>
            </div>

            {/* Save Theme Modal */}
            {isSavingTheme && (
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/15 space-y-2 animate-in fade-in duration-150">
                <div className="text-xs font-bold text-white">Name Your Custom Theme</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="e.g. My Midnight Cinema"
                    className="flex-1 px-3 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white focus:outline-none focus:border-white/40"
                  />
                  <button
                    onClick={handleSaveTheme}
                    style={{ backgroundColor: accentColor, color: accentText }}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold shadow"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsSavingTheme(false)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-neutral-300 hover:bg-white/10"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Import Theme Modal */}
            {isImportingTheme && (
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/15 space-y-2.5 animate-in fade-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white">Paste Share Code (EYTAA1:...) or JSON</div>
                  <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-neutral-200 cursor-pointer ui-press">
                    <Download className="w-3 h-3" />
                    <span>Load .json File</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </label>
                </div>
                <textarea
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder="Paste EYTAA1:... share code or theme JSON here..."
                  rows={3}
                  className="ui-field w-full text-xs font-mono text-white"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-[11px] text-neutral-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={saveImportedAsPreset}
                      onChange={(e) => setSaveImportedAsPreset(e.target.checked)}
                      style={{ accentColor: accentColor }}
                      className="rounded cursor-pointer"
                    />
                    <span>Also save to My Presets</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      onClick={handleImportSubmit}
                      style={{ backgroundColor: accentColor, color: accentText }}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold shadow ui-press cursor-pointer"
                    >
                      Apply Theme
                    </button>
                    <button
                      onClick={() => setIsImportingTheme(false)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/5 text-neutral-300 hover:bg-white/10 ui-press cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* User Custom Saved Themes List */}
            {customThemes && customThemes.length > 0 && (
              <div className="pt-2 border-t border-white/5 space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  Your Saved Presets
                </div>
                <div className="flex flex-wrap gap-2">
                  {customThemes.map((ct) => (
                    <div
                      key={ct.id}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs"
                    >
                      <button
                        onClick={() => applyCustomTheme(ct.id)}
                        className="font-semibold text-white hover:underline flex items-center gap-2 cursor-pointer"
                      >
                        <div
                          style={{ backgroundColor: ct.settings.accentColor || "#f59e0b" }}
                          className="w-2.5 h-2.5 rounded-full"
                        />
                        <span>{ct.name}</span>
                      </button>
                      <button
                        onClick={() => void handleCopyShareCode(ct.id, ct.name)}
                        className="text-neutral-400 hover:text-white ml-1 p-0.5 cursor-pointer"
                        title={`Copy share code for "${ct.name}"`}
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteCustomTheme(ct.id)}
                        className="text-neutral-500 hover:text-red-400 p-0.5 cursor-pointer"
                        title="Delete custom preset"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Surface & Glassmorphism */}
      {activeSubTab === "surface" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Surface & Glassmorphism Engine
            </h4>
            <p className="text-xs text-neutral-400">
              Customize transparency, blur, and edge light across all player panels
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { id: "frosted", title: "Frosted Glass", desc: "Balanced modern blur" },
              { id: "oled", title: "Deep OLED", desc: "100% True black & 0 blur" },
              { id: "aero", title: "Aero Glass", desc: "Crystal translucent glow" },
              { id: "solid", title: "Solid Matte", desc: "Opaque dark contrast" },
              { id: "cyber", title: "Cyber Neon", desc: "Radiant glowing border" },
            ].map((item) => {
              const isSelected = glassStyle === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setGlassStyle(item.id as any)}
                  style={{
                    borderColor: isSelected ? accentColor : undefined,
                    backgroundColor: isSelected ? `${accentGlow}` : undefined,
                  }}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    isSelected
                      ? "border-white/40 text-white font-bold shadow-md"
                      : "bg-white/[0.03] border-white/5 text-neutral-300 hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="text-xs font-semibold">{item.title}</div>
                  <div className="text-[10px] text-neutral-400 mt-0.5">{item.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Sliders for Opacity and Blur */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Opacity */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span>Backdrop Opacity</span>
                  <span className="font-mono text-neutral-400">
                    {Math.round((glassOpacity ?? 0.85) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.25"
                  max="1.0"
                  step="0.05"
                  value={glassOpacity ?? 0.85}
                  onChange={(e) => setGlassOpacity(parseFloat(e.target.value))}
                  style={{ accentColor: accentColor }}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Blur Strength */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span>Blur Strength</span>
                  <span className="font-mono text-neutral-400">{glassBlur ?? 16} px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="36"
                  step="2"
                  value={glassBlur ?? 16}
                  onChange={(e) => setGlassBlur(parseInt(e.target.value))}
                  style={{ accentColor: accentColor }}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Glass Border */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-neutral-300">
                  <span>Glass Border Style</span>
                  <span className="font-mono text-neutral-400 uppercase">{glassBorder}</span>
                </div>
                <div className="flex gap-1.5">
                  {(["none", "subtle", "glow"] as const).map((b) => (
                    <button
                      key={b}
                      onClick={() => setGlassBorder(b)}
                      style={{
                        backgroundColor: glassBorder === b ? accentColor : undefined,
                        color: glassBorder === b ? accentText : undefined,
                      }}
                      className={`flex-1 py-1 rounded-lg text-xs font-semibold capitalize ui-press cursor-pointer ${
                        glassBorder === b
                          ? "font-bold shadow"
                          : "bg-white/5 text-neutral-300 hover:bg-white/10"
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Field Contrast, Density & Motion Physics */}
          <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-4">
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                Fields, Density & Physical Response
              </h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Tune input field contrast, control spacing, and animation physics without extra GPU load
              </p>
            </div>

            {/* Field Contrast */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span>Field & Input Contrast</span>
                <span className="font-mono text-neutral-400 capitalize">{uiSurfaceContrast}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: "stealth", label: "Stealth" },
                  { id: "balanced", label: "Balanced" },
                  { id: "high", label: "High Contrast" },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateUiSettings({ uiSurfaceContrast: opt.id })}
                    style={uiSurfaceContrast === opt.id ? { backgroundColor: accentColor, color: accentText } : undefined}
                    className={`py-1.5 rounded-lg text-xs font-semibold ui-press cursor-pointer ${
                      uiSurfaceContrast === opt.id
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* UI Field Density */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span>Control & Field Density</span>
                <span className="font-mono text-neutral-400 capitalize">{uiDensity}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(["compact", "comfortable", "spacious"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateUiSettings({ uiDensity: d })}
                    style={uiDensity === d ? { backgroundColor: accentColor, color: accentText } : undefined}
                    className={`py-1.5 rounded-lg text-xs font-semibold capitalize ui-press cursor-pointer ${
                      uiDensity === d
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Motion & Interaction Physics */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-neutral-300">
                <span>Motion & Physical Feel</span>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setFeelTestOpen((p) => !p)}
                    style={{ borderColor: `${accentColor}60`, color: accentColor }}
                    className="px-2.5 py-0.5 rounded-lg bg-white/5 hover:bg-white/10 border text-[10px] font-semibold flex items-center gap-1 ui-press cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Test Feel</span>
                  </button>
                  <AnimatePresence>
                    {feelTestOpen && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 4 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{
                          opacity: 0,
                          scale: 0.95,
                          y: 4,
                          transition: { duration: 0.13, ease: [0.32, 0, 0.67, 0] },
                        }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute right-0 bottom-full mb-2 w-48 ui-popover p-2.5 origin-bottom-right z-30 text-[11px] text-neutral-200 space-y-1"
                      >
                        <div className="font-bold text-white capitalize">
                          Mode: {motionPreset}
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          {motionPreset === "crisp"
                            ? "180ms ease-out popovers & 110ms tactile press."
                            : motionPreset === "minimal"
                            ? "Reduced travel & zero spring bounce."
                            : "Instant 0ms state shifts for max battery."}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: "crisp", label: "Crisp Physics", desc: "Snappy springs & curves" },
                  { id: "minimal", label: "Minimal", desc: "Subtle fades, low GPU" },
                  { id: "instant", label: "Instant", desc: "Zero motion, max battery" },
                ] as const).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateUiSettings({ motionPreset: m.id })}
                    style={motionPreset === m.id ? { backgroundColor: accentColor, color: accentText } : undefined}
                    className={`p-2 rounded-xl text-left ui-press cursor-pointer border ${
                      motionPreset === m.id
                        ? "border-transparent font-bold shadow"
                        : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-xs font-semibold">{m.label}</div>
                    <div className={`text-[10px] mt-0.5 ${motionPreset === m.id ? "opacity-80" : "text-neutral-400"}`}>
                      {m.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Controls & Layout */}
      {activeSubTab === "controls" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Control Bar & Layout Personalization
            </h4>
            <p className="text-xs text-neutral-400">
              Control bar geometry, corner curvature, and scrubber thickness
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Control Bar Layout */}
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
              <div className="text-xs font-medium text-neutral-200">Control Bar Layout</div>
              <div className="flex gap-2">
                {[
                  { id: "floating", label: "Floating Island" },
                  { id: "dock", label: "Full Edge Dock" },
                  { id: "minimal", label: "Minimalist" },
                ].map((layout) => (
                  <button
                    key={layout.id}
                    onClick={() => setControlBarStyle(layout.id as any)}
                    style={{
                      backgroundColor: controlBarStyle === layout.id ? accentColor : undefined,
                      color: controlBarStyle === layout.id ? accentText : undefined,
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      controlBarStyle === layout.id
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {layout.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Corner Curvature */}
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
              <div className="text-xs font-medium text-neutral-200">Corner Curvature</div>
              <div className="flex gap-2">
                {[
                  { id: "sharp", label: "Sharp Modern" },
                  { id: "rounded", label: "Smooth Rounded" },
                  { id: "pill", label: "Full Pill" },
                ].map((round) => (
                  <button
                    key={round.id}
                    onClick={() => setUiRounded(round.id as any)}
                    style={{
                      backgroundColor: uiRounded === round.id ? accentColor : undefined,
                      color: uiRounded === round.id ? accentText : undefined,
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      uiRounded === round.id
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {round.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Scrubber Thickness & Neon Aura */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
              <div className="text-xs font-medium text-neutral-200">Timeline Scrubber Thickness</div>
              <div className="flex gap-2">
                {[
                  { id: "slim", label: "Slim" },
                  { id: "medium", label: "Standard" },
                  { id: "bold", label: "Bold" },
                  { id: "chunky", label: "Chunky" },
                ].map((thick) => (
                  <button
                    key={thick.id}
                    onClick={() => setScrubberHeight(thick.id as any)}
                    style={{
                      backgroundColor: scrubberHeight === thick.id ? accentColor : undefined,
                      color: scrubberHeight === thick.id ? accentText : undefined,
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      scrubberHeight === thick.id
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {thick.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-medium text-neutral-200">Progress Neon Aura</div>
                  <div className="text-[11px] text-neutral-500">Radiant aura along playback line</div>
                </div>
                <input
                  type="checkbox"
                  checked={scrubberGlow}
                  onChange={(e) => setScrubberGlow(e.target.checked)}
                  style={{ accentColor: accentColor }}
                  className="w-4 h-4 rounded cursor-pointer"
                />
              </div>
              {scrubberGlow && (
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] text-neutral-400">Intensity</span>
                  <input
                    type="range"
                    min="0.2"
                    max="1.0"
                    step="0.1"
                    value={scrubberGlowIntensity ?? 0.6}
                    onChange={(e) => setScrubberGlowIntensity(parseFloat(e.target.value))}
                    style={{ accentColor: accentColor }}
                    className="flex-1 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Chapter Markers Toggle */}
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-neutral-200">Timeline Chapter Markers</div>
              <div className="text-[11px] text-neutral-500">Show chapter tick divisions along progress bar</div>
            </div>
            <input
              type="checkbox"
              checked={showChapterMarkers}
              onChange={(e) => setShowChapterMarkers(e.target.checked)}
              style={{ accentColor: accentColor }}
              className="w-4 h-4 rounded cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* TAB 4: Subtitles Typography & Deep Styling */}
      {activeSubTab === "subtitles" && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              Subtitles Typography & Custom Styling
            </h4>
            <p className="text-xs text-neutral-400">
              Customize font family, font color, size, stroke outlines, and screen position
            </p>
          </div>

          {/* 1-Click Subtitle Quick Presets */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "netflix", label: "Streaming Clean", color: "#ffffff", font: "Segoe UI", bg: "outline" as const, bold: true },
              { id: "cinema", label: "Cinema Gold", color: "#fef08a", font: "Georgia", bg: "outline" as const, bold: false },
              { id: "contrast", label: "High-Contrast Box", color: "#ffffff", font: "Arial", bg: "box" as const, bold: true },
              { id: "minimal", label: "Soft Minimal", color: "#e2e8f0", font: "Trebuchet MS", bg: "none" as const, bold: false },
            ].map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => {
                  setSubColor(sp.color);
                  setSubFont(sp.font);
                  setSubBgStyle(sp.bg);
                  setSubBold(sp.bold);
                }}
                className="p-2 rounded-xl ui-card hover:bg-white/[0.08] text-left ui-press cursor-pointer"
              >
                <div className="text-[11px] font-bold text-white">{sp.label}</div>
                <div className="text-[10px] font-mono text-neutral-400 mt-0.5 truncate">
                  {sp.font} • {sp.bg}
                </div>
              </button>
            ))}
          </div>

          {/* Subtitle Compatibility Info Callout */}
          <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-200 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-semibold text-blue-300 text-xs">Subtitle Format Compatibility</span>
              <p className="text-[11px] text-blue-200/80 leading-relaxed">
                Custom fonts, colors, stroke outlines, and cinema box styling apply to all text-based subtitles (SRT, WebVTT, ASS/SSA).
                Image-based subtitles (Blu-ray PGS & DVD VobSub) are pre-rendered bitmap frames encoded into the video file and do not support font replacement.
              </p>
            </div>
          </div>

          {/* 1. Custom Font Color Picker with Color Wheel & HEX */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Subtitle Font Color
                </span>
                <p className="text-[11px] text-neutral-400">
                  Pick any custom shade, type a 6-digit hex code, or click a popular color chip
                </p>
              </div>
              <span className="font-mono text-xs text-neutral-300 uppercase font-bold">
                {subColor}
              </span>
            </div>

            {/* Color Wheel + Hex input + Contrast preview */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={subColor}
                  onChange={(e) => {
                    setCustomSubHex(e.target.value);
                    setSubColor(e.target.value);
                  }}
                  className="w-9 h-9 rounded-xl cursor-pointer bg-transparent border-0 p-0 shadow"
                  title="Pick any custom subtitle color"
                />
                <div>
                  <div className="text-xs font-semibold text-white">Custom Subtitle Color Wheel</div>
                  <div className="text-[11px] text-neutral-400">Unlimited colors & shades</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customSubHex}
                  onChange={(e) => {
                    setCustomSubHex(e.target.value);
                    if (/^#[0-9A-Fa-f]{6}$/.test(e.target.value)) {
                      setSubColor(e.target.value);
                    }
                  }}
                  placeholder="#FFFFFF"
                  maxLength={7}
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs font-mono text-white text-center uppercase focus:outline-none focus:border-white/40"
                />
                <div
                  style={{ backgroundColor: subColor, color: "#000000" }}
                  className="text-[10px] font-bold px-2.5 py-1.5 rounded-lg font-mono shadow border border-black/20 flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>SAMPLE</span>
                </div>
              </div>
            </div>

            {/* Quick Palette Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {POPULAR_SUBTITLE_COLORS.map((c) => {
                const isSelected = subColor.toLowerCase() === c.color.toLowerCase();
                return (
                  <button
                    key={c.color}
                    onClick={() => {
                      setCustomSubHex(c.color);
                      setSubColor(c.color);
                    }}
                    style={{
                      borderColor: isSelected ? accentColor : "rgba(255,255,255,0.1)",
                      backgroundColor: isSelected ? `${accentGlow}` : "rgba(255,255,255,0.03)",
                    }}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition cursor-pointer ${
                      isSelected ? "text-white font-bold shadow-md" : "text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <span
                      style={{ backgroundColor: c.color }}
                      className="w-4 h-4 rounded-full inline-block border border-black/50 shrink-0"
                    />
                    <span className="text-xs truncate">{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Visual Font Cards Grid */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-neutral-200">Font Family (System Verified)</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {WINDOWS_FONTS.map((f) => {
                const isSelected = subFont.toLowerCase() === f.id.toLowerCase();
                return (
                  <button
                    key={f.id}
                    onClick={() => setSubFont(f.id)}
                    style={{
                      borderColor: isSelected ? accentColor : undefined,
                      backgroundColor: isSelected ? `${accentGlow}` : undefined,
                    }}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      isSelected
                        ? "border-white/40 text-white font-bold shadow-md"
                        : "bg-white/[0.03] border-white/5 text-neutral-300 hover:bg-white/[0.07]"
                    }`}
                  >
                    <div style={{ fontFamily: f.family }} className="text-sm font-semibold truncate">
                      {f.name}
                    </div>
                    <div className="text-[10px] text-neutral-400 mt-0.5">{f.note}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Backdrop Style (Box vs Outline vs Drop Shadow) */}
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
            <div className="text-xs font-medium text-neutral-200">Subtitle Backdrop Style</div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: "outline", label: "Outlined Stroke", desc: "High contrast edge outline" },
                { id: "box", label: "Cinema Box", desc: "Netflix-style dark pill" },
                { id: "none", label: "Drop Shadow", desc: "Clean floating text" },
              ].map((style) => {
                const isSelected = subBgStyle === style.id;
                return (
                  <button
                    key={style.id}
                    onClick={() => setSubBgStyle(style.id as any)}
                    style={{
                      backgroundColor: isSelected ? accentColor : undefined,
                      color: isSelected ? accentText : undefined,
                    }}
                    className={`p-2.5 rounded-xl text-left transition cursor-pointer ${
                      isSelected
                        ? "font-bold shadow"
                        : "bg-white/5 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="text-xs font-semibold">{style.label}</div>
                    <div className={`text-[10px] mt-0.5 ${isSelected ? "opacity-80" : "text-neutral-400"}`}>
                      {style.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Font Size & Bold/Italic */}
          <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/5 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-neutral-200">
              <span>Font Size & Weight</span>
              <span className="font-mono text-neutral-400">{subSize} pt</span>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="35"
                max="85"
                step="2"
                value={subSize}
                onChange={(e) => setSubSize(parseInt(e.target.value))}
                style={{ accentColor: accentColor }}
                className="flex-1 cursor-pointer"
              />
              <div className="flex gap-1.5">
                <button
                  onClick={() => setSubBold(!subBold)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    subBold
                      ? "bg-white/20 border-white/40 text-white"
                      : "bg-white/5 border-white/10 text-neutral-400"
                  }`}
                  title="Toggle Bold"
                >
                  B
                </button>
                <button
                  onClick={() => setSubItalic(!subItalic)}
                  className={`px-3 py-1.5 rounded-lg text-xs italic font-serif border transition cursor-pointer ${
                    subItalic
                      ? "bg-white/20 border-white/40 text-white"
                      : "bg-white/5 border-white/10 text-neutral-400"
                  }`}
                  title="Toggle Italic"
                >
                  I
                </button>
              </div>
            </div>
          </div>

          {/* 5. Stroke Width & Outline Color */}
          {subBgStyle === "outline" && (
            <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider">
                Outline Stroke Calibration
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-neutral-300">
                    <span>Outline Stroke Width</span>
                    <span className="font-mono text-neutral-400">{subBorderSize ?? 3} px</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="6"
                    step="1"
                    value={subBorderSize ?? 3}
                    onChange={(e) => setSubBorderSize(parseInt(e.target.value))}
                    style={{ accentColor: accentColor }}
                    className="w-full cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-neutral-300">
                    <span>Outline Stroke Color</span>
                    <span className="font-mono text-neutral-400 uppercase">{subBorderColor}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[
                      { color: "#000000", label: "Black" },
                      { color: "#171717", label: "Dark Gray" },
                      { color: "#1e1b4b", label: "Midnight" },
                      { color: "#ffffff", label: "White" },
                    ].map((bc) => (
                      <button
                        key={bc.color}
                        onClick={() => setSubBorderColor(bc.color)}
                        style={{
                          borderColor:
                            subBorderColor.toLowerCase() === bc.color.toLowerCase()
                              ? accentColor
                              : "transparent",
                        }}
                        className={`flex-1 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          subBorderColor.toLowerCase() === bc.color.toLowerCase()
                            ? "bg-white/15 text-white"
                            : "bg-white/5 text-neutral-300 hover:bg-white/10"
                        }`}
                      >
                        {bc.label}
                      </button>
                    ))}
                    <input
                      type="color"
                      value={subBorderColor}
                      onChange={(e) => setSubBorderColor(e.target.value)}
                      className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
                      title="Choose outline color"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. Vertical Position from Bottom */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-300">
              <div>
                <span className="font-semibold text-white">Vertical Position from Bottom</span>
                <p className="text-[11px] text-neutral-400">
                  Elevate subtitles higher or lower them on screen
                </p>
              </div>
              <span className="font-mono text-xs text-neutral-300">{subMarginY} px</span>
            </div>
            <input
              type="range"
              min="20"
              max="120"
              step="5"
              value={subMarginY}
              onChange={(e) => setSubMarginY(parseInt(e.target.value))}
              style={{ accentColor: accentColor }}
              className="w-full cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* SUBTAB 5: LIBRARY & HUD CUSTOMIZATION */}
      {activeSubTab === "library_hud" && (
        <div className="space-y-4">
          {/* Eco Blur / Battery Optimization */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-white">Eco Blur (Reduced Transparency)</h4>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Disables expensive glass blur layers to save laptop GPU & battery power
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateUiSettings({ ecoBlur: !ecoBlur })}
                style={ecoBlur ? { backgroundColor: accentColor, color: accentText } : {}}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ui-press cursor-pointer shrink-0 ${
                  ecoBlur
                    ? "border-transparent shadow-sm"
                    : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                }`}
              >
                {ecoBlur ? "Enabled" : "Disabled"}
              </button>
            </div>

            <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-2">
                <Zap style={{ color: accentColor }} className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-white">Auto-Eco on Battery</h4>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Automatically disable live blur and step down motion when unplugged
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateUiSettings({ autoEcoOnBattery: !autoEcoOnBattery })}
                style={autoEcoOnBattery ? { backgroundColor: accentColor, color: accentText } : {}}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border ui-press cursor-pointer shrink-0 ${
                  autoEcoOnBattery
                    ? "border-transparent shadow-sm"
                    : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                }`}
              >
                {autoEcoOnBattery ? "Enabled" : "Disabled"}
              </button>
            </div>
          </div>

          {/* Library Grid Density & Startup */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Library Card Density</span>
                <span className="text-[11px] text-neutral-400 font-mono capitalize">{libraryDensity}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(["compact", "comfortable", "spacious"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => updateUiSettings({ libraryDensity: d })}
                    style={
                      libraryDensity === d
                        ? { backgroundColor: accentColor, color: accentText, borderColor: accentColor }
                        : {}
                    }
                    className={`py-2 rounded-xl text-xs font-semibold border capitalize transition cursor-pointer ${
                      libraryDensity === d
                        ? "font-bold shadow-sm"
                        : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-xs font-bold text-white block">Default Library Startup Tab</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "hub", label: "Media Hub" },
                    { id: "movies", label: "Movies" },
                    { id: "series", label: "TV Shows" },
                    { id: "music", label: "Music" },
                    { id: "collections", label: "Collections" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateUiSettings({ libraryStartupTab: t.id })}
                    style={
                      libraryStartupTab === t.id
                        ? { backgroundColor: accentColor, color: accentText }
                        : {}
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      libraryStartupTab === t.id
                        ? "border-transparent font-bold shadow-sm"
                        : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div>
                <span className="text-xs font-bold text-white">Open Library on Launch</span>
                <p className="text-[11px] text-neutral-400">
                  Automatically open Media Library when launching without a video file
                </p>
              </div>
              <button
                type="button"
                onClick={() => updateUiSettings({ launchToLibrary: !launchToLibrary })}
                style={launchToLibrary ? { backgroundColor: accentColor, color: accentText } : {}}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 ${
                  launchToLibrary
                    ? "border-transparent shadow-sm"
                    : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                }`}
              >
                {launchToLibrary ? "On" : "Off"}
              </button>
            </div>
          </div>

          {/* Card Metadata Badges */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
            <h4 className="text-xs font-bold text-white">Library Card Badges</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { key: "cardShowFileSize" as const, label: "Show File Size", val: cardShowFileSize },
                { key: "cardShowNewBadge" as const, label: 'Show "New" Badge', val: cardShowNewBadge },
                { key: "cardShowWatchedBadge" as const, label: 'Show "Watched" Pill', val: cardShowWatchedBadge },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => updateUiSettings({ [opt.key]: !opt.val })}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs transition cursor-pointer ${
                    opt.val
                      ? "bg-white/10 border-white/25 text-white font-semibold"
                      : "bg-white/[0.02] border-white/5 text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  <span>{opt.label}</span>
                  <CheckCircle2
                    className="w-3.5 h-3.5 shrink-0"
                    style={opt.val ? { color: accentColor } : { opacity: 0.25 }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* OSD Position & Control Bar Buttons */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
            <div className="space-y-2">
              <span className="text-xs font-bold text-white block">On-Screen Feedback (OSD) Style</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "top-center", label: "Top Center", alignClass: "left-1/2 -translate-x-1/2 top-1.5" },
                    { id: "top-left", label: "Top Left", alignClass: "left-2 top-1.5" },
                    { id: "minimal", label: "Minimal Pill", alignClass: "left-1/2 -translate-x-1/2 top-1.5 scale-75" },
                  ] as const
                ).map((pos) => (
                  <button
                    key={pos.id}
                    type="button"
                    onClick={() => updateUiSettings({ osdPosition: pos.id })}
                    style={
                      osdPosition === pos.id
                        ? { backgroundColor: accentColor, color: accentText, borderColor: accentColor }
                        : {}
                    }
                    className={`p-2 rounded-xl text-xs font-semibold border ui-press cursor-pointer flex flex-col items-center gap-1.5 ${
                      osdPosition === pos.id
                        ? "font-bold shadow-sm"
                        : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10"
                    }`}
                  >
                    <div className="w-full h-7 rounded-md bg-black/45 border border-white/10 relative overflow-hidden">
                      <span
                        style={{ backgroundColor: osdPosition === pos.id ? accentText : accentColor }}
                        className={`absolute h-1.5 w-6 rounded-full ${pos.alignClass}`}
                      />
                    </div>
                    <span>{pos.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <span className="text-xs font-bold text-white block">
                Visible Control Bar Buttons
              </span>
              <p className="text-[11px] text-neutral-400">
                Hide buttons you rarely use for a cleaner player bar
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "chapters", label: "Chapters" },
                  { id: "fit", label: "Video Fit" },
                  { id: "autoplay", label: "Auto-Next" },
                  { id: "repeat", label: "Repeat" },
                  { id: "profiles", label: "Profiles" },
                  { id: "sleep", label: "Sleep Timer" },
                  { id: "pip", label: "PiP" },
                ].map((btn) => {
                  const visible = !hiddenControlButtons.includes(btn.id);
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => {
                        const next = visible
                          ? [...hiddenControlButtons, btn.id]
                          : hiddenControlButtons.filter((id) => id !== btn.id);
                        updateUiSettings({ hiddenControlButtons: next });
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                        visible
                          ? "bg-white/10 border-white/25 text-white"
                          : "bg-white/[0.02] border-white/5 text-neutral-500 line-through"
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer: Reset Theme */}
      <div className="pt-2 flex justify-between items-center border-t border-white/5">
        <span className="text-[11px] text-neutral-500">
          All customizations are automatically synchronized and persisted.
        </span>
        <button
          onClick={resetTheme}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white text-xs font-medium ui-press border border-white/10 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Defaults</span>
        </button>
      </div>
    </div>
  );
}
