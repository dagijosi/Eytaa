import { create } from "zustand";
import { storageService } from "../services/storage/storageService";
import { playerService } from "../services/player/mpvPlayerService";

export interface AccentPreset {
  id: string;
  name: string;
  color: string;
  hover: string;
  glow: string;
  text: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: "amber",
    name: "Studio Amber",
    color: "#f59e0b",
    hover: "#fbbf24",
    glow: "rgba(245, 158, 11, 0.38)",
    text: "#0a0a0a",
  },
  {
    id: "sky",
    name: "Ice Sky",
    color: "#38bdf8",
    hover: "#7dd3fc",
    glow: "rgba(56, 189, 248, 0.38)",
    text: "#0a0a0a",
  },
  {
    id: "indigo",
    name: "Electric Indigo",
    color: "#6366f1",
    hover: "#818cf8",
    glow: "rgba(99, 102, 241, 0.42)",
    text: "#ffffff",
  },
  {
    id: "lavender",
    name: "Soft Lavender",
    color: "#c084fc",
    hover: "#d8b4fe",
    glow: "rgba(192, 132, 252, 0.4)",
    text: "#0a0a0a",
  },
  {
    id: "rose",
    name: "Velvet Rose",
    color: "#fb7185",
    hover: "#fda4af",
    glow: "rgba(251, 113, 133, 0.4)",
    text: "#0a0a0a",
  },
  {
    id: "emerald",
    name: "Mint Emerald",
    color: "#10b981",
    hover: "#34d399",
    glow: "rgba(16, 185, 129, 0.38)",
    text: "#0a0a0a",
  },
  {
    id: "teal",
    name: "Aurora Teal",
    color: "#2dd4bf",
    hover: "#5eead4",
    glow: "rgba(45, 212, 191, 0.38)",
    text: "#0a0a0a",
  },
  {
    id: "coral",
    name: "Warm Coral",
    color: "#f97316",
    hover: "#fb923c",
    glow: "rgba(249, 115, 22, 0.38)",
    text: "#0a0a0a",
  },
  {
    id: "crimson",
    name: "Cinema Red",
    color: "#ef4444",
    hover: "#f87171",
    glow: "rgba(239, 68, 68, 0.4)",
    text: "#ffffff",
  },
  {
    id: "platinum",
    name: "Studio Platinum",
    color: "#e2e8f0",
    hover: "#ffffff",
    glow: "rgba(226, 232, 240, 0.28)",
    text: "#0a0a0a",
  },
  {
    id: "blue",
    name: "Sapphire",
    color: "#3b82f6",
    hover: "#60a5fa",
    glow: "rgba(59, 130, 246, 0.4)",
    text: "#ffffff",
  },
  {
    id: "gold",
    name: "Champagne",
    color: "#eab308",
    hover: "#facc15",
    glow: "rgba(234, 179, 8, 0.36)",
    text: "#0a0a0a",
  },
];

export interface FullThemePreset {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  accentHover: string;
  accentGlow: string;
  accentText: string;
  glassStyle: "frosted" | "oled" | "aero" | "solid" | "cyber";
  glassOpacity: number;
  glassBlur: number;
  glassBorder: "none" | "subtle" | "glow";
  controlBarStyle: "floating" | "dock" | "minimal";
  uiRounded: "sharp" | "rounded" | "pill";
  scrubberHeight: "slim" | "medium" | "bold" | "chunky";
  scrubberGlow: boolean;
  subColor: string;
  subFont: string;
  subBgStyle: "none" | "box" | "outline";
}

export const COMPLETE_THEME_PRESETS: FullThemePreset[] = [
  {
    id: "studio-amber",
    name: "Studio Amber",
    description: "Refined dark frosted cinema glass with warm amber highlights and balanced rounded controls",
    accentColor: "#f59e0b",
    accentHover: "#fbbf24",
    accentGlow: "rgba(245, 158, 11, 0.38)",
    accentText: "#0a0a0a",
    glassStyle: "frosted",
    glassOpacity: 0.86,
    glassBlur: 18,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "medium",
    scrubberGlow: true,
    subColor: "#ffffff",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "visionos",
    name: "VisionOS Frost",
    description: "Translucent spatial crystal glass with ice sky accents and soft pill-shaped floating controls",
    accentColor: "#38bdf8",
    accentHover: "#7dd3fc",
    accentGlow: "rgba(56, 189, 248, 0.4)",
    accentText: "#0a0a0a",
    glassStyle: "aero",
    glassOpacity: 0.65,
    glassBlur: 24,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "pill",
    scrubberHeight: "medium",
    scrubberGlow: true,
    subColor: "#ffffff",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "linear",
    name: "Linear Indigo",
    description: "Clean minimalist dark studio surfaces with crisp electric indigo accents and sharp legibility",
    accentColor: "#6366f1",
    accentHover: "#818cf8",
    accentGlow: "rgba(99, 102, 241, 0.42)",
    accentText: "#ffffff",
    glassStyle: "frosted",
    glassOpacity: 0.9,
    glassBlur: 16,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "medium",
    scrubberGlow: true,
    subColor: "#ffffff",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "velvet-rose",
    name: "Velvet Rose",
    description: "Modern streaming-app aesthetic with warm rose-coral accents and plush rounded floating surfaces",
    accentColor: "#fb7185",
    accentHover: "#fda4af",
    accentGlow: "rgba(251, 113, 133, 0.4)",
    accentText: "#0a0a0a",
    glassStyle: "frosted",
    glassOpacity: 0.86,
    glassBlur: 18,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "pill",
    scrubberHeight: "medium",
    scrubberGlow: true,
    subColor: "#fff1f2",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "midnight-lavender",
    name: "Midnight Lavender",
    description: "Cozy dark slate glass paired with soft lavender pills and warm cream cinema subtitles",
    accentColor: "#c084fc",
    accentHover: "#d8b4fe",
    accentGlow: "rgba(192, 132, 252, 0.4)",
    accentText: "#0a0a0a",
    glassStyle: "frosted",
    glassOpacity: 0.84,
    glassBlur: 18,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "pill",
    scrubberHeight: "bold",
    scrubberGlow: true,
    subColor: "#f5f3ff",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "emerald-obsidian",
    name: "Emerald Obsidian",
    description: "Deep obsidian glass with crisp mint-emerald highlights and clean rounded player geometry",
    accentColor: "#10b981",
    accentHover: "#34d399",
    accentGlow: "rgba(16, 185, 129, 0.38)",
    accentText: "#0a0a0a",
    glassStyle: "frosted",
    glassOpacity: 0.9,
    glassBlur: 16,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "medium",
    scrubberGlow: true,
    subColor: "#ecfdf5",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "arctic-slate",
    name: "Arctic Slate",
    description: "Calm polar slate surfaces with frost cyan accents — balanced contrast for long sessions",
    accentColor: "#88c0d0",
    accentHover: "#8fbcbb",
    accentGlow: "rgba(136, 192, 208, 0.36)",
    accentText: "#0f172a",
    glassStyle: "frosted",
    glassOpacity: 0.88,
    glassBlur: 16,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "medium",
    scrubberGlow: false,
    subColor: "#f1f5f9",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
  {
    id: "cyber-aurora",
    name: "Cyber Aurora",
    description: "Deep nocturnal glass with glowing aurora-teal edges and bold illuminated timeline",
    accentColor: "#2dd4bf",
    accentHover: "#5eead4",
    accentGlow: "rgba(45, 212, 191, 0.42)",
    accentText: "#0a0a0a",
    glassStyle: "cyber",
    glassOpacity: 0.92,
    glassBlur: 20,
    glassBorder: "glow",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "bold",
    scrubberGlow: true,
    subColor: "#ccfbf1",
    subFont: "Trebuchet MS",
    subBgStyle: "outline",
  },
  {
    id: "oled-cinema",
    name: "OLED Cinema",
    description: "100% pitch-black zero-blur surfaces with studio platinum accents — maximum battery & OLED contrast",
    accentColor: "#e2e8f0",
    accentHover: "#ffffff",
    accentGlow: "rgba(226, 232, 240, 0.25)",
    accentText: "#0a0a0a",
    glassStyle: "oled",
    glassOpacity: 1.0,
    glassBlur: 0,
    glassBorder: "subtle",
    controlBarStyle: "floating",
    uiRounded: "rounded",
    scrubberHeight: "slim",
    scrubberGlow: false,
    subColor: "#ffffff",
    subFont: "Segoe UI",
    subBgStyle: "outline",
  },
];

export interface CustomThemeProfile {
  id: string;
  name: string;
  createdAt: number;
  settings: Partial<ThemeSettings>;
}

export interface ThemeSettings {
  // Accent & Colors
  accentId: string;
  accentColor: string;
  accentHover: string;
  accentGlow: string;
  accentText: string;

  // Surface & Glassmorphism
  glassStyle: "frosted" | "oled" | "aero" | "solid" | "cyber";
  glassOpacity: number; // 0.20 to 1.00
  glassBlur: number; // 0 to 40
  glassBorder: "none" | "subtle" | "glow";

  // Layout & Controls
  controlBarStyle: "floating" | "dock" | "minimal";
  uiRounded: "sharp" | "rounded" | "pill";
  scrubberGlow: boolean;
  scrubberGlowIntensity: number; // 0.2 to 1.0
  scrubberHeight: "slim" | "medium" | "bold" | "chunky";
  showChapterMarkers: boolean;

  // Subtitles
  subFont: string;
  subSize: number;
  subColor: string;
  subBold: boolean;
  subItalic: boolean;
  subBgStyle: "none" | "box" | "outline";
  subBgColor: string;
  subBorderColor: string;
  subBorderSize: number;
  subMarginY: number;
  subAnchor: "bottom" | "top";
  subAutoLift: boolean;

  // Performance, Motion, Library & HUD Customization
  ecoBlur: boolean;
  motionPreset: "crisp" | "minimal" | "instant";
  autoEcoOnBattery: boolean;
  uiDensity: "compact" | "comfortable" | "spacious";
  uiSurfaceContrast: "balanced" | "high" | "stealth";
  libraryDensity: "compact" | "comfortable" | "spacious";
  libraryStartupTab: "hub" | "movies" | "series" | "music" | "collections";
  launchToLibrary: boolean;
  cardShowFileSize: boolean;
  cardShowNewBadge: boolean;
  cardShowWatchedBadge: boolean;
  osdPosition: "top-left" | "top-center" | "minimal";
  hiddenControlButtons: string[];

  // Custom User Saved Profiles
  customThemes: CustomThemeProfile[];
}

export const DEFAULT_THEME: ThemeSettings = {
  accentId: "amber",
  accentColor: "#f59e0b",
  accentHover: "#fbbf24",
  accentGlow: "rgba(245, 158, 11, 0.4)",
  accentText: "#0a0a0a",
  glassStyle: "frosted",
  glassOpacity: 0.85,
  glassBlur: 16,
  glassBorder: "subtle",
  controlBarStyle: "floating",
  uiRounded: "rounded",
  scrubberGlow: true,
  scrubberGlowIntensity: 0.6,
  scrubberHeight: "medium",
  showChapterMarkers: true,
  subFont: "Segoe UI",
  subSize: 55,
  subColor: "#ffffff",
  subBold: true,
  subItalic: false,
  subBgStyle: "outline",
  subBgColor: "rgba(0,0,0,0.75)",
  subBorderColor: "#000000",
  subBorderSize: 3,
  subMarginY: 45,
  subAnchor: "bottom",
  subAutoLift: true,
  ecoBlur: false,
  motionPreset: "crisp",
  autoEcoOnBattery: true,
  uiDensity: "comfortable",
  uiSurfaceContrast: "balanced",
  libraryDensity: "comfortable",
  libraryStartupTab: "hub",
  launchToLibrary: false,
  cardShowFileSize: true,
  cardShowNewBadge: true,
  cardShowWatchedBadge: true,
  osdPosition: "top-center",
  hiddenControlButtons: [],
  customThemes: [],
};

export function getAccessibleTextColor(hexColor: string): "#0a0a0a" | "#ffffff" {
  try {
    const cleanHex = hexColor.replace("#", "").trim();
    let r = 255, g = 255, b = 255;
    if (cleanHex.length === 6) {
      r = parseInt(cleanHex.substring(0, 2), 16);
      g = parseInt(cleanHex.substring(2, 4), 16);
      b = parseInt(cleanHex.substring(4, 6), 16);
    } else if (cleanHex.length === 3) {
      r = parseInt(cleanHex[0] + cleanHex[0], 16);
      g = parseInt(cleanHex[1] + cleanHex[1], 16);
      b = parseInt(cleanHex[2] + cleanHex[2], 16);
    }
    // WCAG 2.1 relative luminance calculation
    const sRGB = [r, g, b].map((val) => {
      const c = val / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    const luminance = 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
    return luminance > 0.42 ? "#0a0a0a" : "#ffffff";
  } catch {
    return "#ffffff";
  }
}

function applyCssVariables(theme: ThemeSettings, batteryEcoActive = false) {
  const root = document.documentElement;
  root.style.setProperty("--accent", theme.accentColor);
  root.style.setProperty("--accent-hover", theme.accentHover);
  root.style.setProperty("--accent-glow", theme.accentGlow);
  root.style.setProperty("--accent-text", theme.accentText);
  root.style.setProperty("--accent-focus", theme.accentColor);

  // Border radius variables
  const radiusVal =
    theme.uiRounded === "sharp"
      ? "2px"
      : theme.uiRounded === "pill"
      ? "28px"
      : "14px";
  const pillRadiusVal =
    theme.uiRounded === "sharp"
      ? "4px"
      : theme.uiRounded === "pill"
      ? "9999px"
      : "18px";
  const fieldRadiusVal =
    theme.uiRounded === "sharp"
      ? "2px"
      : theme.uiRounded === "pill"
      ? "16px"
      : "10px";
  root.style.setProperty("--ui-radius", radiusVal);
  root.style.setProperty("--ui-radius-pill", pillRadiusVal);
  root.style.setProperty("--ui-field-radius", fieldRadiusVal);

  // Glass backdrop variables
  let baseRgb: string;
  let opacity = theme.glassOpacity ?? 0.85;
  let blur = theme.glassBlur ?? 16;

  switch (theme.glassStyle) {
    case "oled":
      baseRgb = "0, 0, 0";
      opacity = 0.98;
      blur = 0;
      break;
    case "aero":
      baseRgb = "10, 10, 15";
      opacity = Math.min(opacity, 0.65);
      blur = Math.max(blur, 24);
      break;
    case "solid":
      baseRgb = "18, 18, 22";
      opacity = 1.0;
      blur = 0;
      break;
    case "cyber":
      baseRgb = "8, 10, 18";
      opacity = 0.92;
      blur = 20;
      break;
    case "frosted":
    default:
      baseRgb = "12, 12, 16";
      break;
  }

  const effectiveEcoBlur = theme.ecoBlur || (theme.autoEcoOnBattery && batteryEcoActive);
  if (effectiveEcoBlur) {
    blur = 0;
    opacity = Math.max(opacity, 0.94);
  }

  root.style.setProperty("--ui-bg", `rgba(${baseRgb}, ${opacity})`);
  root.style.setProperty("--ui-blur", `${blur}px`);

  // Border & Glow
  if (theme.glassBorder === "glow" || theme.glassStyle === "cyber") {
    root.style.setProperty("--ui-border", `1px solid ${theme.accentGlow}`);
    root.style.setProperty("--ui-border-glow", `0 0 16px ${theme.accentGlow}`);
  } else if (theme.glassBorder === "none") {
    root.style.setProperty("--ui-border", "1px solid transparent");
    root.style.setProperty("--ui-border-glow", "none");
  } else {
    // subtle
    root.style.setProperty("--ui-border", "1px solid rgba(255, 255, 255, 0.1)");
    root.style.setProperty("--ui-border-glow", "none");
  }

  // Surface contrast & field tokens
  const contrast = theme.uiSurfaceContrast ?? "balanced";
  if (contrast === "high") {
    root.style.setProperty("--ui-field-bg", "rgba(255, 255, 255, 0.08)");
    root.style.setProperty("--ui-field-hover", "rgba(255, 255, 255, 0.13)");
    root.style.setProperty("--ui-field-border", "rgba(255, 255, 255, 0.22)");
    root.style.setProperty("--ui-card-bg", "rgba(255, 255, 255, 0.05)");
  } else if (contrast === "stealth") {
    root.style.setProperty("--ui-field-bg", "rgba(255, 255, 255, 0.025)");
    root.style.setProperty("--ui-field-hover", "rgba(255, 255, 255, 0.055)");
    root.style.setProperty("--ui-field-border", "rgba(255, 255, 255, 0.07)");
    root.style.setProperty("--ui-card-bg", "rgba(255, 255, 255, 0.015)");
  } else {
    root.style.setProperty("--ui-field-bg", "rgba(255, 255, 255, 0.05)");
    root.style.setProperty("--ui-field-hover", "rgba(255, 255, 255, 0.09)");
    root.style.setProperty("--ui-field-border", "rgba(255, 255, 255, 0.12)");
    root.style.setProperty("--ui-card-bg", "rgba(255, 255, 255, 0.03)");
  }

  // Density tokens
  const density = theme.uiDensity ?? "comfortable";
  root.dataset.density = density;
  if (density === "compact") {
    root.style.setProperty("--ui-field-py", "0.375rem");
    root.style.setProperty("--ui-field-px", "0.625rem");
  } else if (density === "spacious") {
    root.style.setProperty("--ui-field-py", "0.625rem");
    root.style.setProperty("--ui-field-px", "0.875rem");
  } else {
    root.style.setProperty("--ui-field-py", "0.5rem");
    root.style.setProperty("--ui-field-px", "0.75rem");
  }

  // Motion Craft timing & easing tokens (power-aware)
  let effectiveMotion = theme.motionPreset ?? "crisp";
  if (theme.autoEcoOnBattery && batteryEcoActive && effectiveMotion === "crisp") {
    effectiveMotion = "minimal";
  }
  root.dataset.motion = effectiveMotion;

  root.style.setProperty("--ease-entrance", "cubic-bezier(0.16, 1, 0.3, 1)");
  root.style.setProperty("--ease-exit", "cubic-bezier(0.32, 0, 0.67, 0)");
  root.style.setProperty("--ease-move", "cubic-bezier(0.76, 0, 0.24, 1)");
  root.style.setProperty("--ease-press", "cubic-bezier(0.2, 0, 0, 1)");

  if (effectiveMotion === "instant") {
    root.style.setProperty("--t-press", "0ms");
    root.style.setProperty("--t-popover-enter", "0ms");
    root.style.setProperty("--t-popover-exit", "0ms");
    root.style.setProperty("--t-modal-enter", "0ms");
    root.style.setProperty("--t-stagger", "0ms");
  } else if (effectiveMotion === "minimal") {
    root.style.setProperty("--t-press", "80ms");
    root.style.setProperty("--t-popover-enter", "120ms");
    root.style.setProperty("--t-popover-exit", "90ms");
    root.style.setProperty("--t-modal-enter", "140ms");
    root.style.setProperty("--t-stagger", "0ms");
  } else {
    root.style.setProperty("--t-press", "110ms");
    root.style.setProperty("--t-popover-enter", "180ms");
    root.style.setProperty("--t-popover-exit", "130ms");
    root.style.setProperty("--t-modal-enter", "220ms");
    root.style.setProperty("--t-stagger", "30ms");
  }
}

function hexToAssColor(hex: string, alpha: number = 0): string {
  try {
    const clean = hex.replace("#", "").trim();
    let r = "FF", g = "FF", b = "FF";
    if (clean.length === 6) {
      r = clean.slice(0, 2);
      g = clean.slice(2, 4);
      b = clean.slice(4, 6);
    } else if (clean.length === 3) {
      r = clean[0] + clean[0];
      g = clean[1] + clean[1];
      b = clean[2] + clean[2];
    }
    // Alpha in ASS: 00 = completely opaque, FF = fully transparent
    const aVal = Math.max(0, Math.min(255, Math.round(alpha * 255)));
    const aHex = aVal.toString(16).padStart(2, "0").toUpperCase();
    return `&H${aHex}${b.toUpperCase()}${g.toUpperCase()}${r.toUpperCase()}`;
  } catch {
    return "&H00FFFFFF";
  }
}

let currentTopBarVisible = false;
let currentBottomBarVisible = false;

export function setSubtitleBarsVisible(topVisible: boolean, bottomVisible: boolean) {
  currentTopBarVisible = topVisible;
  currentBottomBarVisible = bottomVisible;
}

export function computeEffectiveSubPos(
  theme: Pick<ThemeSettings, "subMarginY" | "subAnchor" | "subAutoLift">,
  topBarVisible: boolean,
  bottomBarVisible: boolean,
): number {
  const margin = Math.max(0, Math.min(220, theme.subMarginY ?? 45));
  const anchor = theme.subAnchor ?? "bottom";
  const autoLift = theme.subAutoLift ?? true;

  if (anchor === "top") {
    // Map 0..220 -> 2%..35% from top; keep just below TopBar (>= 8%) when TopBar is visible
    const basePos = 2 + Math.round((margin / 220) * 33);
    return autoLift && topBarVisible ? Math.max(basePos, 8) : basePos;
  }

  // Map 0..220 -> 98%..65% from top; keep just above ControlBar (<= 89%) when ControlBar is visible
  const basePos = 98 - Math.round((margin / 220) * 33);
  return autoLift && bottomBarVisible ? Math.min(basePos, 89) : basePos;
}

async function safeSetSubProp(name: string, value: string | number | boolean): Promise<void> {
  try {
    await playerService.setMpvProperty(name, value);
  } catch {
    // Ignore version-specific mpv property aliases so remaining properties always apply
  }
}

export async function syncSubtitlesToMpv(theme: ThemeSettings) {
  // 1. Force override ASS styles & use sub-pos as the universal placement coordinate
  await safeSetSubProp("sub-ass-override", "force");
  await safeSetSubProp("sub-use-margins", "yes");
  await safeSetSubProp("sub-margin-y", 0);
  await safeSetSubProp(
    "sub-pos",
    computeEffectiveSubPos(theme, currentTopBarVisible, currentBottomBarVisible),
  );

  // 2. Base font properties (standard text tracks like SRT, WebVTT, and forced ASS)
  await safeSetSubProp("sub-color", theme.subColor);
  await safeSetSubProp("sub-font-size", theme.subSize);
  if (theme.subFont) {
    await safeSetSubProp("sub-font", theme.subFont);
  }
  await safeSetSubProp("sub-bold", theme.subBold ? "yes" : "no");
  await safeSetSubProp("sub-italic", theme.subItalic ? "yes" : "no");

  // 3. Subtitle background, outline & drop-shadow styling (universal + 0.39+ aliases)
  if (theme.subBgStyle === "box") {
    await safeSetSubProp("sub-border-style", "background-box");
    await safeSetSubProp("sub-back-color", "#B0000000");
    await safeSetSubProp("sub-border-color", "#B0000000");
    await safeSetSubProp("sub-outline-color", "#B0000000");
    await safeSetSubProp("sub-border-size", 0);
    await safeSetSubProp("sub-outline-size", 0);
    await safeSetSubProp("sub-shadow-offset", 0);
  } else if (theme.subBgStyle === "outline") {
    const borderSize = theme.subBorderSize ?? 3;
    const borderColor = theme.subBorderColor ?? "#000000";
    await safeSetSubProp("sub-border-style", "outline-and-shadow");
    await safeSetSubProp("sub-back-color", "#00000000");
    await safeSetSubProp("sub-border-size", borderSize);
    await safeSetSubProp("sub-outline-size", borderSize);
    await safeSetSubProp("sub-border-color", borderColor);
    await safeSetSubProp("sub-outline-color", borderColor);
    await safeSetSubProp("sub-shadow-offset", 1);
    await safeSetSubProp("sub-shadow-color", "#80000000");
  } else {
    // Clean drop shadow mode (no outline, strong soft shadow)
    await safeSetSubProp("sub-border-style", "outline-and-shadow");
    await safeSetSubProp("sub-back-color", "#00000000");
    await safeSetSubProp("sub-border-size", 0);
    await safeSetSubProp("sub-outline-size", 0);
    await safeSetSubProp("sub-shadow-offset", 3);
    await safeSetSubProp("sub-shadow-color", "#D0000000");
  }

  // 4. Force ASS/SSA subtitle engine overrides (for MKV with embedded ASS tracks)
  const assOverrides: string[] = [
    `FontName=${theme.subFont || "Segoe UI"}`,
    `PrimaryColour=${hexToAssColor(theme.subColor, 0)}`,
    theme.subBold ? "Bold=1" : "Bold=0",
    theme.subItalic ? "Italic=1" : "Italic=0",
  ];

  if (theme.subBgStyle === "box") {
    assOverrides.push("BorderStyle=3");
    assOverrides.push("BackColour=&H50000000");
    assOverrides.push("Outline=6");
    assOverrides.push("Shadow=0");
  } else if (theme.subBgStyle === "outline") {
    assOverrides.push("BorderStyle=1");
    assOverrides.push(`Outline=${theme.subBorderSize ?? 3}`);
    assOverrides.push(`OutlineColour=${hexToAssColor(theme.subBorderColor || "#000000", 0)}`);
    assOverrides.push("Shadow=1");
  } else {
    assOverrides.push("BorderStyle=1");
    assOverrides.push("Outline=0");
    assOverrides.push("Shadow=3");
    assOverrides.push("BackColour=&H40000000");
  }

  await safeSetSubProp("sub-ass-style-overrides", assOverrides.join(","));
}

interface ThemeStoreState extends ThemeSettings {
  batteryEcoActive: boolean;
  setBatteryEcoActive: (active: boolean) => void;
  initializeTheme: () => Promise<void>;
  applyThemePreset: (presetId: string) => Promise<void>;
  setAccentPreset: (presetId: string) => Promise<void>;
  setCustomAccentColor: (hex: string) => Promise<void>;
  setGlassStyle: (style: ThemeSettings["glassStyle"]) => Promise<void>;
  setGlassOpacity: (opacity: number) => Promise<void>;
  setGlassBlur: (blur: number) => Promise<void>;
  setGlassBorder: (border: ThemeSettings["glassBorder"]) => Promise<void>;
  setControlBarStyle: (style: ThemeSettings["controlBarStyle"]) => Promise<void>;
  setUiRounded: (rounded: ThemeSettings["uiRounded"]) => Promise<void>;
  setScrubberGlow: (enabled: boolean) => Promise<void>;
  setScrubberGlowIntensity: (intensity: number) => Promise<void>;
  setScrubberHeight: (height: ThemeSettings["scrubberHeight"]) => Promise<void>;
  setShowChapterMarkers: (show: boolean) => Promise<void>;
  setSubColor: (color: string) => Promise<void>;
  setSubSize: (size: number) => Promise<void>;
  setSubFont: (font: string) => Promise<void>;
  setSubBold: (bold: boolean) => Promise<void>;
  setSubItalic: (italic: boolean) => Promise<void>;
  setSubBgStyle: (style: ThemeSettings["subBgStyle"]) => Promise<void>;
  setSubBorderSize: (size: number) => Promise<void>;
  setSubBorderColor: (color: string) => Promise<void>;
  setSubMarginY: (margin: number) => Promise<void>;
  setSubAnchor: (anchor: "bottom" | "top") => Promise<void>;
  setSubAutoLift: (autoLift: boolean) => Promise<void>;
  saveCustomTheme: (name: string) => Promise<void>;
  deleteCustomTheme: (id: string) => Promise<void>;
  applyCustomTheme: (id: string) => Promise<void>;
  exportThemeJson: () => string;
  exportThemeShareCode: (customThemeId?: string) => string;
  importThemeJson: (jsonOrCode: string, options?: { saveAsPreset?: boolean }) => Promise<{ ok: boolean; name?: string }>;
  updateUiSettings: (patch: Partial<ThemeSettings>) => Promise<void>;
  resetTheme: () => Promise<void>;
}

export const useThemeStore = create<ThemeStoreState>((set, get) => ({
  ...DEFAULT_THEME,
  batteryEcoActive: false,

  setBatteryEcoActive: (active: boolean) => {
    if (get().batteryEcoActive === active) return;
    set({ batteryEcoActive: active });
    applyCssVariables(get(), active);
  },

  initializeTheme: async () => {
    try {
      const saved = await storageService.getPreference<ThemeSettings>("userThemeSettings");
      if (saved && typeof saved === "object") {
        const merged: ThemeSettings = { ...DEFAULT_THEME, ...saved };
        set(merged);
        applyCssVariables(merged, get().batteryEcoActive);
        await syncSubtitlesToMpv(merged);
        return;
      }
    } catch (err) {
      console.warn("Failed to load user theme settings:", err);
    }
    applyCssVariables(DEFAULT_THEME, get().batteryEcoActive);
  },

  applyThemePreset: async (presetId: string) => {
    const preset = COMPLETE_THEME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    const updated: Partial<ThemeSettings> = {
      accentId: preset.id,
      accentColor: preset.accentColor,
      accentHover: preset.accentHover,
      accentGlow: preset.accentGlow,
      accentText: preset.accentText,
      glassStyle: preset.glassStyle,
      glassOpacity: preset.glassOpacity,
      glassBlur: preset.glassBlur,
      glassBorder: preset.glassBorder,
      controlBarStyle: preset.controlBarStyle,
      uiRounded: preset.uiRounded,
      scrubberHeight: preset.scrubberHeight,
      scrubberGlow: preset.scrubberGlow,
      subColor: preset.subColor,
      subFont: preset.subFont,
      subBgStyle: preset.subBgStyle,
    };
    set(updated);
    const full = { ...get(), ...updated };
    applyCssVariables(full);
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setAccentPreset: async (presetId: string) => {
    const preset = ACCENT_PRESETS.find((p) => p.id === presetId) || ACCENT_PRESETS[0];
    const updated: Partial<ThemeSettings> = {
      accentId: preset.id,
      accentColor: preset.color,
      accentHover: preset.hover,
      accentGlow: preset.glow,
      accentText: preset.text,
    };
    set(updated);
    const full = { ...get(), ...updated };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setCustomAccentColor: async (hex: string) => {
    const accessibleText = getAccessibleTextColor(hex);
    const glow = `${hex}66`;
    const updated: Partial<ThemeSettings> = {
      accentId: "custom",
      accentColor: hex,
      accentHover: hex,
      accentGlow: glow,
      accentText: accessibleText,
    };
    set(updated);
    const full = { ...get(), ...updated };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setGlassStyle: async (style) => {
    set({ glassStyle: style });
    const full = { ...get(), glassStyle: style };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setGlassOpacity: async (opacity) => {
    set({ glassOpacity: opacity });
    const full = { ...get(), glassOpacity: opacity };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setGlassBlur: async (blur) => {
    set({ glassBlur: blur });
    const full = { ...get(), glassBlur: blur };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setGlassBorder: async (border) => {
    set({ glassBorder: border });
    const full = { ...get(), glassBorder: border };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setControlBarStyle: async (style) => {
    set({ controlBarStyle: style });
    const full = { ...get(), controlBarStyle: style };
    await storageService.setPreference("userThemeSettings", full);
  },

  setUiRounded: async (rounded) => {
    set({ uiRounded: rounded });
    const full = { ...get(), uiRounded: rounded };
    applyCssVariables(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setScrubberGlow: async (enabled) => {
    set({ scrubberGlow: enabled });
    const full = { ...get(), scrubberGlow: enabled };
    await storageService.setPreference("userThemeSettings", full);
  },

  setScrubberGlowIntensity: async (intensity) => {
    set({ scrubberGlowIntensity: intensity });
    const full = { ...get(), scrubberGlowIntensity: intensity };
    await storageService.setPreference("userThemeSettings", full);
  },

  setScrubberHeight: async (height) => {
    set({ scrubberHeight: height });
    const full = { ...get(), scrubberHeight: height };
    await storageService.setPreference("userThemeSettings", full);
  },

  setShowChapterMarkers: async (show) => {
    set({ showChapterMarkers: show });
    const full = { ...get(), showChapterMarkers: show };
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubColor: async (color) => {
    set({ subColor: color });
    const full = { ...get(), subColor: color };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubSize: async (size) => {
    set({ subSize: size });
    const full = { ...get(), subSize: size };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubFont: async (font) => {
    set({ subFont: font });
    const full = { ...get(), subFont: font };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubBold: async (bold) => {
    set({ subBold: bold });
    const full = { ...get(), subBold: bold };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubItalic: async (italic) => {
    set({ subItalic: italic });
    const full = { ...get(), subItalic: italic };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubBgStyle: async (style) => {
    set({ subBgStyle: style });
    const full = { ...get(), subBgStyle: style };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubBorderSize: async (size) => {
    set({ subBorderSize: size });
    const full = { ...get(), subBorderSize: size };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubBorderColor: async (color) => {
    set({ subBorderColor: color });
    const full = { ...get(), subBorderColor: color };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubMarginY: async (margin) => {
    const clamped = Math.max(0, Math.min(220, margin));
    set({ subMarginY: clamped });
    const full = { ...get(), subMarginY: clamped };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubAnchor: async (anchor) => {
    set({ subAnchor: anchor });
    const full = { ...get(), subAnchor: anchor };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  setSubAutoLift: async (autoLift) => {
    set({ subAutoLift: autoLift });
    const full = { ...get(), subAutoLift: autoLift };
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  saveCustomTheme: async (name: string) => {
    const current = get();
    const newProfile: CustomThemeProfile = {
      id: `theme_${Date.now()}`,
      name: name.trim() || "My Custom Theme",
      createdAt: Date.now(),
      settings: {
        accentId: "custom",
        accentColor: current.accentColor,
        accentHover: current.accentHover,
        accentGlow: current.accentGlow,
        accentText: current.accentText,
        glassStyle: current.glassStyle,
        glassOpacity: current.glassOpacity,
        glassBlur: current.glassBlur,
        glassBorder: current.glassBorder,
        controlBarStyle: current.controlBarStyle,
        uiRounded: current.uiRounded,
        scrubberGlow: current.scrubberGlow,
        scrubberGlowIntensity: current.scrubberGlowIntensity,
        scrubberHeight: current.scrubberHeight,
        showChapterMarkers: current.showChapterMarkers,
        subFont: current.subFont,
        subSize: current.subSize,
        subColor: current.subColor,
        subBold: current.subBold,
        subItalic: current.subItalic,
        subBgStyle: current.subBgStyle,
        subBgColor: current.subBgColor,
        subBorderColor: current.subBorderColor,
        subBorderSize: current.subBorderSize,
        subMarginY: current.subMarginY,
        subAnchor: current.subAnchor,
        subAutoLift: current.subAutoLift,
        motionPreset: current.motionPreset,
        uiDensity: current.uiDensity,
        uiSurfaceContrast: current.uiSurfaceContrast,
        ecoBlur: current.ecoBlur,
      },
    };
    const nextList = [...(current.customThemes || []), newProfile];
    set({ customThemes: nextList });
    const full = { ...get(), customThemes: nextList };
    await storageService.setPreference("userThemeSettings", full);
  },

  deleteCustomTheme: async (id: string) => {
    const nextList = (get().customThemes || []).filter((t) => t.id !== id);
    set({ customThemes: nextList });
    const full = { ...get(), customThemes: nextList };
    await storageService.setPreference("userThemeSettings", full);
  },

  applyCustomTheme: async (id: string) => {
    const profile = (get().customThemes || []).find((t) => t.id === id);
    if (!profile) return;
    const updated = { ...profile.settings, accentId: "custom" };
    set(updated);
    const full = { ...get(), ...updated };
    applyCssVariables(full);
    await syncSubtitlesToMpv(full);
    await storageService.setPreference("userThemeSettings", full);
  },

  exportThemeJson: () => {
    const s = get();
    const exportData = {
      version: 1,
      name: "Eytaa Custom Theme",
      exportedAt: new Date().toISOString(),
      theme: {
        accentColor: s.accentColor,
        accentHover: s.accentHover,
        accentGlow: s.accentGlow,
        accentText: s.accentText,
        glassStyle: s.glassStyle,
        glassOpacity: s.glassOpacity,
        glassBlur: s.glassBlur,
        glassBorder: s.glassBorder,
        controlBarStyle: s.controlBarStyle,
        uiRounded: s.uiRounded,
        scrubberGlow: s.scrubberGlow,
        scrubberGlowIntensity: s.scrubberGlowIntensity,
        scrubberHeight: s.scrubberHeight,
        showChapterMarkers: s.showChapterMarkers,
        subFont: s.subFont,
        subSize: s.subSize,
        subColor: s.subColor,
        subBold: s.subBold,
        subItalic: s.subItalic,
        subBgStyle: s.subBgStyle,
        subBgColor: s.subBgColor,
        subBorderColor: s.subBorderColor,
        subBorderSize: s.subBorderSize,
        subMarginY: s.subMarginY,
        subAnchor: s.subAnchor,
        subAutoLift: s.subAutoLift,
        motionPreset: s.motionPreset,
        uiDensity: s.uiDensity,
        uiSurfaceContrast: s.uiSurfaceContrast,
        ecoBlur: s.ecoBlur,
      },
    };
    return JSON.stringify(exportData, null, 2);
  },

  exportThemeShareCode: (customThemeId?: string) => {
    const s = get();
    const profile = customThemeId
      ? (s.customThemes || []).find((t) => t.id === customThemeId)
      : undefined;
    const src = profile ? { ...s, ...profile.settings } : s;
    const payload = {
      v: 1,
      n: profile?.name || "Eytaa Custom Theme",
      t: {
        accentColor: src.accentColor,
        accentHover: src.accentHover,
        accentGlow: src.accentGlow,
        accentText: src.accentText,
        glassStyle: src.glassStyle,
        glassOpacity: src.glassOpacity,
        glassBlur: src.glassBlur,
        glassBorder: src.glassBorder,
        controlBarStyle: src.controlBarStyle,
        uiRounded: src.uiRounded,
        scrubberGlow: src.scrubberGlow,
        scrubberGlowIntensity: src.scrubberGlowIntensity,
        scrubberHeight: src.scrubberHeight,
        showChapterMarkers: src.showChapterMarkers,
        subFont: src.subFont,
        subSize: src.subSize,
        subColor: src.subColor,
        subBold: src.subBold,
        subItalic: src.subItalic,
        subBgStyle: src.subBgStyle,
        subBgColor: src.subBgColor,
        subBorderColor: src.subBorderColor,
        subBorderSize: src.subBorderSize,
        subMarginY: src.subMarginY,
        subAnchor: src.subAnchor,
        subAutoLift: src.subAutoLift,
        motionPreset: src.motionPreset,
        uiDensity: src.uiDensity,
        uiSurfaceContrast: src.uiSurfaceContrast,
        ecoBlur: src.ecoBlur,
      },
    };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return `EYTAA1:${btoa(bin)}`;
  },

  importThemeJson: async (jsonOrCode: string, options?: { saveAsPreset?: boolean }) => {
    try {
      const trimmed = jsonOrCode.trim();
      let parsed: Record<string, any>;
      if (trimmed.startsWith("EYTAA1:")) {
        const b64 = trimmed.slice("EYTAA1:".length).trim();
        const bin = atob(b64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) {
          bytes[i] = bin.charCodeAt(i);
        }
        parsed = JSON.parse(new TextDecoder().decode(bytes));
      } else {
        parsed = JSON.parse(trimmed);
      }

      const incoming = parsed.theme || parsed.t || parsed;
      const incomingName: string | undefined = parsed.name || parsed.n;
      if (!incoming || typeof incoming !== "object") return { ok: false };

      const updated: Partial<ThemeSettings> = {
        accentId: "custom",
        accentColor: incoming.accentColor || get().accentColor,
        accentHover: incoming.accentHover || get().accentHover,
        accentGlow: incoming.accentGlow || get().accentGlow,
        accentText: incoming.accentText || get().accentText,
        glassStyle: incoming.glassStyle || get().glassStyle,
        glassOpacity: incoming.glassOpacity ?? get().glassOpacity,
        glassBlur: incoming.glassBlur ?? get().glassBlur,
        glassBorder: incoming.glassBorder || get().glassBorder,
        controlBarStyle: incoming.controlBarStyle || get().controlBarStyle,
        uiRounded: incoming.uiRounded || get().uiRounded,
        scrubberGlow: incoming.scrubberGlow ?? get().scrubberGlow,
        scrubberGlowIntensity: incoming.scrubberGlowIntensity ?? get().scrubberGlowIntensity,
        scrubberHeight: incoming.scrubberHeight || get().scrubberHeight,
        showChapterMarkers: incoming.showChapterMarkers ?? get().showChapterMarkers,
        subFont: incoming.subFont || get().subFont,
        subSize: incoming.subSize ?? get().subSize,
        subColor: incoming.subColor || get().subColor,
        subBold: incoming.subBold ?? get().subBold,
        subItalic: incoming.subItalic ?? get().subItalic,
        subBgStyle: incoming.subBgStyle || get().subBgStyle,
        subBgColor: incoming.subBgColor || get().subBgColor,
        subBorderColor: incoming.subBorderColor || get().subBorderColor,
        subBorderSize: incoming.subBorderSize ?? get().subBorderSize,
        subMarginY: incoming.subMarginY ?? get().subMarginY,
        subAnchor: incoming.subAnchor ?? get().subAnchor,
        subAutoLift: incoming.subAutoLift ?? get().subAutoLift,
        motionPreset: incoming.motionPreset || get().motionPreset,
        uiDensity: incoming.uiDensity || get().uiDensity,
        uiSurfaceContrast: incoming.uiSurfaceContrast || get().uiSurfaceContrast,
        ecoBlur: incoming.ecoBlur ?? get().ecoBlur,
      };

      set(updated);
      if (options?.saveAsPreset) {
        const presetName = incomingName?.trim() || "Shared Theme";
        await get().saveCustomTheme(presetName);
      }
      const full = { ...get(), ...updated };
      applyCssVariables(full, get().batteryEcoActive);
      await syncSubtitlesToMpv(full);
      await storageService.setPreference("userThemeSettings", full);
      return { ok: true, name: incomingName };
    } catch (e) {
      console.warn("Failed to import theme:", e);
      return { ok: false };
    }
  },

  updateUiSettings: async (patch: Partial<ThemeSettings>) => {
    set(patch);
    const full = { ...get(), ...patch };
    applyCssVariables(full, get().batteryEcoActive);
    await storageService.setPreference("userThemeSettings", full);
  },

  resetTheme: async () => {
    set(DEFAULT_THEME);
    applyCssVariables(DEFAULT_THEME, get().batteryEcoActive);
    await syncSubtitlesToMpv(DEFAULT_THEME);
    await storageService.setPreference("userThemeSettings", DEFAULT_THEME);
  },
}));
