import { Folder, FolderPlus, RefreshCw, Trash2 } from "lucide-react";
import { LibraryFolder, ThumbnailCacheStats } from "../../services/library/libraryService";
import { useThemeStore } from "../../stores/themeStore";
import { formatBytes } from "./mediaCenterUtils";

export interface FoldersViewProps {
  folders: LibraryFolder[];
  isScanning: boolean;
  cacheStats: ThumbnailCacheStats;
  isCleaningCache: boolean;
  onAddFolder: () => void;
  onScanFolder: (folderPath: string) => void;
  onRemoveFolder: (folderPath: string) => void;
  onClearCache: () => void;
  onCleanMissing: () => void;
}

export function FoldersView({
  folders,
  isScanning,
  cacheStats,
  isCleaningCache,
  onAddFolder,
  onScanFolder,
  onRemoveFolder,
  onClearCache,
  onCleanMissing,
}: FoldersViewProps) {
  const { accentColor, accentText } = useThemeStore();

  return (
    <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div>
          <h2 className="text-sm font-bold text-white">Watched Folders</h2>
          <p className="text-xs text-neutral-400">
            Folders monitored and scanned for movies, series, and music
          </p>
        </div>
        <button
          onClick={onAddFolder}
          style={{ backgroundColor: accentColor, color: accentText }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition hover:brightness-110 active:scale-95 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span>Add Folder</span>
        </button>
      </div>

      {/* Folder List */}
      <div className="space-y-2.5">
        {folders.map((folder) => (
          <div
            key={folder.folder_path}
            className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center text-neutral-400 shrink-0">
                <Folder className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    {folder.folder_path.split(/[/\\]/).pop()}
                  </span>
                  {!folder.is_accessible && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      Offline / Unplugged
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-neutral-500 font-mono truncate max-w-md">
                  {folder.folder_path} • {folder.item_count} items
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onScanFolder(folder.folder_path)}
                disabled={isScanning || !folder.is_accessible}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white transition disabled:opacity-40"
                title="Rescan Folder"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onRemoveFolder(folder.folder_path)}
                className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-neutral-400 hover:text-rose-400 transition"
                title="Remove Folder from Library"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Storage & Cache Management */}
      <div className="pt-4 border-t border-white/10 space-y-3">
        <h3 className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
          Storage & Cache Cleaners
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white">Thumbnail Artwork Cache</span>
              <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                {cacheStats.count} cached images ({formatBytes(cacheStats.total_bytes)})
              </p>
            </div>
            <button
              onClick={onClearCache}
              disabled={isCleaningCache}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition cursor-pointer"
            >
              Clear Cache
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white">Reconcile Missing Files</span>
              <p className="text-[11px] text-neutral-400 font-mono mt-0.5">
                Remove deleted files from database
              </p>
            </div>
            <button
              onClick={onCleanMissing}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-neutral-300 hover:text-white transition cursor-pointer"
            >
              Clean Missing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
