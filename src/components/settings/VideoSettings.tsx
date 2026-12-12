import { useState } from "react";
import { RotateCcw, Check, Sparkles, FolderOpen, Trash2 } from "lucide-react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { playerService } from "../../services/player/mpvPlayerService";
import { usePlayerStore } from "../../stores/playerStore";

interface VideoSettingsProps {
  accentColor: string;
  brightness: number;
  handleBrightnessChange: (val: number) => Promise<void>;
  contrast: number;
  handleContrastChange: (val: number) => Promise<void>;
  saturation: number;
  handleSaturationChange: (val: number) => Promise<void>;
  gamma: number;
  handleGammaChange: (val: number) => Promise<void>;
  deinterlace: boolean;
  handleToggleDeinterlace: () => Promise<void>;
  handleResetVideo: () => Promise<void>;
}

export function VideoSettings({
  accentColor,
  brightness,
  handleBrightnessChange,
  contrast,
  handleContrastChange,
  saturation,
  handleSaturationChange,
  gamma,
  handleGammaChange,
  deinterlace,
  handleToggleDeinterlace,
  handleResetVideo,
}: VideoSettingsProps) {
  const [videoRenderer, setVideoRenderer] = useState<"gpu" | "gpu-next">(() =>
    playerService.getVideoRenderer()
  );
  const [shaderPreset, setShaderPreset] = useState<"off" | "lanczos" | "ewa" | "custom">(() => {
    try {
      return (localStorage.getItem("eytaa_shader_preset") as "off" | "lanczos" | "ewa" | "custom") || "off";
    } catch {
      return "off";
    }
  });
  const [customShaders, setCustomShaders] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem("eytaa_custom_glsl_shaders");
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const showOSD = usePlayerStore((s) => s.showOSD);

  const handleSelectRenderer = async (vo: "gpu" | "gpu-next") => {
    setVideoRenderer(vo);
    await playerService.setVideoRenderer(vo);
  };

  const applyShaderPreset = async (preset: "off" | "lanczos" | "ewa" | "custom", paths = customShaders) => {
    setShaderPreset(preset);
    try {
      localStorage.setItem("eytaa_shader_preset", preset);
    } catch {
      // ignore
    }
    if (preset === "off") {
      await playerService.setMpvProperty("scale", "bilinear");
      await playerService.setMpvProperty("deband", "no");
      await playerService.setGlslShaders([]);
      showOSD("Upscaling & Shaders: Native");
    } else if (preset === "lanczos") {
      await playerService.setMpvProperty("scale", "lanczos");
      await playerService.setMpvProperty("deband", "yes");
      await playerService.setGlslShaders([]);
      showOSD("Upscaling: Crisp Lanczos + Deband");
    } else if (preset === "ewa") {
      await playerService.setMpvProperty("scale", "ewa_lanczossharp");
      await playerService.setMpvProperty("deband", "yes");
      await playerService.setGlslShaders([]);
      showOSD("Upscaling: EWA Lanczos Sharp");
    } else if (preset === "custom") {
      await playerService.setGlslShaders(paths);
      showOSD(`GLSL Shaders: ${paths.length} active`);
    }
  };

  const handlePickShaders = async () => {
    const selected = await openDialog({
      multiple: true,
      directory: false,
      filters: [{ name: "MPV GLSL Shaders", extensions: ["glsl", "hook"] }],
    });
    if (!selected) return;
    const files = Array.isArray(selected) ? selected : [selected];
    setCustomShaders(files);
    try {
      localStorage.setItem("eytaa_custom_glsl_shaders", JSON.stringify(files));
    } catch {
      // ignore
    }
    await applyShaderPreset("custom", files);
  };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs text-neutral-400">
          Real-time GPU hardware color calibration:
        </span>
        <button
          onClick={handleResetVideo}
          style={{ color: accentColor }}
          className="flex items-center gap-1 text-xs hover:brightness-110 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Picture</span>
        </button>
      </div>

      {/* Brightness */}
      <div className="space-y-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
        <div className="flex justify-between text-xs">
          <span className="text-neutral-300 font-medium">Brightness</span>
          <span className="font-mono text-neutral-400">{brightness}</span>
        </div>
        <input
          type="range"
          min={-100}
          max={100}
          value={brightness}
          onChange={(e) => handleBrightnessChange(Number(e.target.value))}
          style={{ accentColor }}
          className="w-full h-1 bg-white/20 rounded-lg cursor-pointer"
        />
      </div>

      {/* Contrast */}
      <div className="space-y-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
        <div className="flex justify-between text-xs">
          <span className="text-neutral-300 font-medium">Contrast</span>
          <span className="font-mono text-neutral-400">{contrast}</span>
        </div>
        <input
          type="range"
          min={-100}
          max={100}
          value={contrast}
          onChange={(e) => handleContrastChange(Number(e.target.value))}
          style={{ accentColor }}
          className="w-full h-1 bg-white/20 rounded-lg cursor-pointer"
        />
      </div>

      {/* Saturation */}
      <div className="space-y-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
        <div className="flex justify-between text-xs">
          <span className="text-neutral-300 font-medium">Saturation</span>
          <span className="font-mono text-neutral-400">{saturation}</span>
        </div>
        <input
          type="range"
          min={-100}
          max={100}
          value={saturation}
          onChange={(e) => handleSaturationChange(Number(e.target.value))}
          style={{ accentColor }}
          className="w-full h-1 bg-white/20 rounded-lg cursor-pointer"
        />
      </div>

      {/* Gamma */}
      <div className="space-y-1.5 p-3 rounded-xl bg-white/5 border border-white/5">
        <div className="flex justify-between text-xs">
          <span className="text-neutral-300 font-medium">Gamma</span>
          <span className="font-mono text-neutral-400">{gamma}</span>
        </div>
        <input
          type="range"
          min={-100}
          max={100}
          value={gamma}
          onChange={(e) => handleGammaChange(Number(e.target.value))}
          style={{ accentColor }}
          className="w-full h-1 bg-white/20 rounded-lg cursor-pointer"
        />
      </div>

      {/* Deinterlace */}
      <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/5 border border-white/5">
        <div>
          <span className="font-medium text-neutral-200 text-xs">
            Deinterlacing (Yadif)
          </span>
          <p className="text-xs text-neutral-500">
            Fix interlaced lines on older DVD/broadcast media rips
          </p>
        </div>
        <input
          type="checkbox"
          checked={deinterlace}
          onChange={handleToggleDeinterlace}
          style={{ accentColor }}
          className="w-4 h-4 rounded bg-neutral-800 border-white/20 focus:ring-0 focus:ring-offset-0 cursor-pointer"
        />
      </div>

      {/* Rendering Engine & Power Efficiency */}
      <div className="pt-2">
        <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
                <span>GPU Video Output Engine</span>
                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Power Tuning
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 mt-0.5 leading-snug">
                Controls the underlying MPV video rendering pipeline and shader workload.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => handleSelectRenderer("gpu")}
              className={`p-3 rounded-lg border text-left transition-all ${
                videoRenderer === "gpu"
                  ? "bg-white/[0.08] border-emerald-500/50 shadow-sm"
                  : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 hover:border-white/20"
              }`}
            >
              <div className="font-bold text-white flex items-center justify-between mb-1">
                <span>Power-Optimized (vo=gpu)</span>
                {videoRenderer === "gpu" && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                    <Check className="w-3 h-3" />
                    Active
                  </span>
                )}
              </div>
              <div className="text-[11px] text-neutral-400 leading-tight">
                Standard Direct3D11 / Metal rendering. Lowest GPU wattage, ideal for laptops and battery life.
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleSelectRenderer("gpu-next")}
              className={`p-3 rounded-lg border text-left transition-all ${
                videoRenderer === "gpu-next"
                  ? "bg-white/[0.08] border-indigo-500/50 shadow-sm"
                  : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10 hover:border-white/20"
              }`}
            >
              <div className="font-bold text-white flex items-center justify-between mb-1">
                <span>High-Fidelity (vo=gpu-next)</span>
                {videoRenderer === "gpu-next" && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-400">
                    <Check className="w-3 h-3" />
                    Active
                  </span>
                )}
              </div>
              <div className="text-[11px] text-neutral-400 leading-tight">
                Next-gen libplacebo shader pipeline for dynamic HDR tone mapping. Best on AC power.
              </div>
            </button>
          </div>
          <p className="text-[10px] text-neutral-500 italic">
            * Changes are saved immediately and take effect for the next video or app launch.
          </p>
        </div>

        {/* Upscaling & GLSL Shaders */}
        <div className="p-3.5 rounded-xl bg-white/5 border border-white/5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-medium text-neutral-200 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: accentColor }} />
                <span>Upscaling &amp; GLSL Shaders (Anime4K / FSRCNNX)</span>
              </div>
              <p className="text-[11px] text-neutral-500">
                Enhance 720p/1080p video clarity or load custom mpv `.glsl` / `.hook` shaders.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {(
              [
                { id: "off", label: "Native (Off)", desc: "Lowest GPU load" },
                { id: "lanczos", label: "Lanczos + Deband", desc: "Balanced sharpness" },
                { id: "ewa", label: "EWA Sharp", desc: "High-fidelity scaler" },
                { id: "custom", label: "Custom GLSL", desc: `${customShaders.length} shader(s)` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id === "custom" && customShaders.length === 0) {
                    void handlePickShaders();
                  } else {
                    void applyShaderPreset(opt.id);
                  }
                }}
                className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                  shaderPreset === opt.id
                    ? "bg-white/10 border-white/30 text-white"
                    : "bg-white/[0.03] border-white/10 text-neutral-400 hover:bg-white/[0.07]"
                }`}
              >
                <div className="font-semibold text-[11px]">{opt.label}</div>
                <div className="text-[10px] text-neutral-500 mt-0.5">{opt.desc}</div>
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handlePickShaders()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white transition cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Load .glsl / .hook Shaders</span>
            </button>
            {customShaders.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCustomShaders([]);
                  try {
                    localStorage.removeItem("eytaa_custom_glsl_shaders");
                  } catch {
                    // ignore
                  }
                  void applyShaderPreset("off", []);
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
