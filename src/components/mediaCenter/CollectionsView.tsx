import { useState, useEffect, useCallback, useMemo } from "react";
import { open as openDialog, save as saveDialog } from "@tauri-apps/plugin-dialog";
import {
  FolderPlus,
  Play,
  Trash2,
  Layers,
  Plus,
  Search,
  Check,
  Shuffle,
  Edit3,
  Download,
  Upload,
  Copy,
  X,
} from "lucide-react";
import {
  libraryService,
  CollectionItem,
  LibraryItem,
  SharedCollectionItem,
  SharedCollectionPayload,
} from "../../services/library/libraryService";
import { MediaCard } from "./MediaCard";

function formatItemLabel(item: {
  title: string;
  series_name?: string;
  season_number?: number;
  episode_number?: number;
  year?: string;
}): string {
  const prefix = item.series_name
    ? `${item.series_name}${
        item.season_number != null && item.episode_number != null
          ? ` S${String(item.season_number).padStart(2, "0")}E${String(item.episode_number).padStart(2, "0")}`
          : ""
      } — `
    : "";
  const yearSuffix = item.year && !item.series_name ? ` (${item.year})` : "";
  return `${prefix}${item.title}${yearSuffix}`;
}

function buildSharePayload(
  collection: CollectionItem,
  items: LibraryItem[],
): SharedCollectionPayload {
  const watchedCount = items.filter((i) => i.is_watched).length;
  return {
    version: 1,
    name: collection.name,
    color: collection.color,
    exported_at: new Date().toISOString(),
    watched_count: watchedCount,
    total_count: items.length,
    items: items.map((item) => ({
      title: item.title,
      file_name: item.file_name,
      quick_hash: item.quick_hash,
      media_type: item.media_type,
      category: item.category,
      series_name: item.series_name,
      season_number: item.season_number,
      episode_number: item.episode_number,
      episode_title: item.episode_title,
      year: item.year,
      is_watched: item.is_watched,
    })),
  };
}

function matchSharedItemToLibrary(
  shared: SharedCollectionItem,
  libraryItems: LibraryItem[],
): LibraryItem | undefined {
  if (shared.quick_hash) {
    const byHash = libraryItems.find((i) => i.quick_hash && i.quick_hash === shared.quick_hash);
    if (byHash) return byHash;
  }

  const sharedFile = shared.file_name.trim().toLowerCase();
  if (sharedFile) {
    const byFile = libraryItems.find((i) => i.file_name.trim().toLowerCase() === sharedFile);
    if (byFile) return byFile;
  }

  if (shared.series_name && shared.season_number != null && shared.episode_number != null) {
    const targetSeries = shared.series_name.trim().toLowerCase();
    const byEpisode = libraryItems.find(
      (i) =>
        i.series_name?.trim().toLowerCase() === targetSeries &&
        i.season_number === shared.season_number &&
        i.episode_number === shared.episode_number,
    );
    if (byEpisode) return byEpisode;
  }

  const targetTitle = shared.title.trim().toLowerCase();
  if (shared.year) {
    const byTitleYear = libraryItems.find(
      (i) => i.title.trim().toLowerCase() === targetTitle && i.year === shared.year,
    );
    if (byTitleYear) return byTitleYear;
  }

  return libraryItems.find((i) => i.title.trim().toLowerCase() === targetTitle);
}

interface CollectionsViewProps {
  allItems: LibraryItem[];
  accentColor: string;
  accentText: string;
  cardFormat?: "poster" | "widescreen";
  onPlayItem: (item: LibraryItem) => void;
  onQueueCollection: (items: LibraryItem[]) => void;
  onQueue: (filePath: string) => void;
  onEdit: (item: LibraryItem) => void;
  onDelete?: (item: LibraryItem) => void;
  onToggleFavorite: (filePath: string) => void;
  onToggleWatched: (filePath: string, currentWatched: boolean) => void;
  onContextMenu?: (item: LibraryItem, x: number, y: number, collectionId?: number) => void;
  onCollectionsChanged?: () => void;
}

export function CollectionsView({
  allItems,
  accentColor,
  accentText,
  cardFormat = "widescreen",
  onPlayItem,
  onQueueCollection,
  onQueue,
  onEdit,
  onDelete,
  onToggleFavorite,
  onToggleWatched,
  onContextMenu,
  onCollectionsChanged,
}: CollectionsViewProps) {
  const [collections, setCollections] = useState<CollectionItem[]>([]);
  const [activeCollectionId, setActiveCollectionId] = useState<number | null>(null);
  const [collectionPaths, setCollectionPaths] = useState<string[]>([]);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [watchFilter, setWatchFilter] = useState<"all" | "unwatched" | "watched">("all");
  const [copiedFeedback, setCopiedFeedback] = useState(false);
  const [shareNotice, setShareNotice] = useState<{
    message: string;
    missingItems?: SharedCollectionItem[];
  } | null>(null);

  const loadCollections = useCallback(async () => {
    const list = await libraryService.getCollections();
    setCollections(list);
    if (list.length > 0 && activeCollectionId === null) {
      setActiveCollectionId(list[0].id);
    }
  }, [activeCollectionId]);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    if (activeCollectionId === null) {
      setCollectionPaths([]);
      return;
    }
    libraryService.getCollectionItems(activeCollectionId).then(setCollectionPaths);
    const unsub = libraryService.onLibraryChange(() => {
      libraryService.getCollectionItems(activeCollectionId).then(setCollectionPaths);
      void loadCollections();
    });
    return () => unsub();
  }, [activeCollectionId, loadCollections]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || creating) return;
    setCreating(true);
    try {
      const created = await libraryService.createCollection(trimmed);
      setNewName("");
      setCollections((prev) => [...prev, created]);
      setActiveCollectionId(created.id);
      setShowAddPicker(true);
      onCollectionsChanged?.();
    } catch (err) {
      console.warn("Create collection failed:", err);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteCollection = async (id: number) => {
    await libraryService.deleteCollection(id);
    setCollections((prev) => prev.filter((c) => c.id !== id));
    if (activeCollectionId === id) {
      setActiveCollectionId(null);
      setShowAddPicker(false);
      setIsRenaming(false);
    }
    onCollectionsChanged?.();
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    const trimmed = renameDraft.trim();
    if (!trimmed || trimmed === activeCollection.name) {
      setIsRenaming(false);
      return;
    }
    await libraryService.renameCollection(activeCollection.id, trimmed);
    setCollections((prev) =>
      prev.map((c) => (c.id === activeCollection.id ? { ...c, name: trimmed } : c)),
    );
    setIsRenaming(false);
    onCollectionsChanged?.();
  };

  const handleAddItem = async (filePath: string) => {
    if (activeCollectionId === null) return;
    await libraryService.addToCollection(activeCollectionId, [filePath]);
    setCollectionPaths((prev) => (prev.includes(filePath) ? prev : [filePath, ...prev]));
    void loadCollections();
    onCollectionsChanged?.();
  };

  const handleRemoveItem = async (filePath: string) => {
    if (activeCollectionId === null) return;
    await libraryService.removeFromCollection(activeCollectionId, filePath);
    setCollectionPaths((prev) => prev.filter((p) => p !== filePath));
    void loadCollections();
    onCollectionsChanged?.();
  };

  const pathSet = useMemo(() => new Set(collectionPaths), [collectionPaths]);
  const activeItems = useMemo(
    () => allItems.filter((item) => pathSet.has(item.file_path)),
    [allItems, pathSet],
  );
  const activeCollection = collections.find((c) => c.id === activeCollectionId) || null;
  const watchedCount = useMemo(
    () => activeItems.filter((item) => item.is_watched).length,
    [activeItems],
  );
  const watchedPct = activeItems.length > 0 ? Math.round((watchedCount / activeItems.length) * 100) : 0;
  const visibleItems = useMemo(() => {
    if (watchFilter === "watched") return activeItems.filter((i) => i.is_watched);
    if (watchFilter === "unwatched") return activeItems.filter((i) => !i.is_watched);
    return activeItems;
  }, [activeItems, watchFilter]);

  const handleCopySummary = async () => {
    if (!activeCollection) return;
    const header = `🎬 ${activeCollection.name} — ${watchedCount}/${activeItems.length} watched (${watchedPct}%)`;
    const lines = activeItems.map(
      (item) => `${item.is_watched ? "✅" : "⬜"} ${formatItemLabel(item)}`,
    );
    const text = [header, ...lines].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFeedback(true);
      window.setTimeout(() => setCopiedFeedback(false), 2000);
    } catch (err) {
      console.warn("Copy collection summary failed:", err);
    }
  };

  const handleExportCollection = async () => {
    if (!activeCollection) return;
    try {
      const safeName = activeCollection.name.replace(/[<>:"/\\|?*]+/g, "_").trim() || "collection";
      const savePath = await saveDialog({
        title: "Share / Export Collection",
        defaultPath: `${safeName}.eytaa-collection`,
        filters: [
          { name: "EYTAA Collection", extensions: ["eytaa-collection"] },
          { name: "JSON File", extensions: ["json"] },
        ],
      });
      if (!savePath) return;
      const payload = buildSharePayload(activeCollection, activeItems);
      await libraryService.exportCollection(savePath, payload);
      setShareNotice({
        message: `Exported "${activeCollection.name}" (${activeItems.length} items, ${watchedCount} watched). Share this file with a friend!`,
      });
    } catch (err) {
      console.warn("Export collection failed:", err);
      setShareNotice({ message: "Failed to export collection file." });
    }
  };

  const handleImportCollection = async () => {
    try {
      const selected = await openDialog({
        title: "Import Shared Collection",
        multiple: false,
        filters: [
          { name: "EYTAA Collection (*.eytaa-collection, *.json)", extensions: ["eytaa-collection", "json"] },
        ],
      });
      if (!selected || typeof selected !== "string") return;

      const payload = await libraryService.importCollection(selected);
      const baseName = payload.name.trim() || "Shared Collection";
      const existingNames = new Set(collections.map((c) => c.name.toLowerCase()));
      const finalName = existingNames.has(baseName.toLowerCase())
        ? `${baseName} (Shared)`
        : baseName;

      const created = await libraryService.createCollection(finalName, payload.color);
      const matchedPaths: string[] = [];
      const missingItems: SharedCollectionItem[] = [];

      for (const sharedItem of payload.items) {
        const match = matchSharedItemToLibrary(sharedItem, allItems);
        if (match) {
          if (!matchedPaths.includes(match.file_path)) {
            matchedPaths.push(match.file_path);
          }
        } else {
          missingItems.push(sharedItem);
        }
      }

      if (matchedPaths.length > 0) {
        await libraryService.addToCollection(created.id, matchedPaths);
      }

      await loadCollections();
      setActiveCollectionId(created.id);
      setWatchFilter("all");
      onCollectionsChanged?.();

      const sharerStats =
        payload.total_count > 0
          ? ` (sharer watched ${payload.watched_count}/${payload.total_count})`
          : "";
      setShareNotice({
        message: `Imported "${finalName}": matched ${matchedPaths.length} of ${payload.items.length} items in your library${sharerStats}.`,
        missingItems: missingItems.length > 0 ? missingItems : undefined,
      });
    } catch (err) {
      console.warn("Import collection failed:", err);
      setShareNotice({ message: "Could not import collection. Make sure it is a valid .eytaa-collection file." });
    }
  };

  const pickerCandidates = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return allItems
      .filter((it) => {
        if (!q) return true;
        return (
          it.title.toLowerCase().includes(q) ||
          it.file_name.toLowerCase().includes(q) ||
          (it.series_name && it.series_name.toLowerCase().includes(q))
        );
      })
      .slice(0, 40);
  }, [allItems, pickerSearch]);

  return (
    <div className="space-y-5">
      {/* Create Collection Box */}
      <form
        onSubmit={handleCreate}
        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
      >
        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          Create New Collection / Watchlist
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Type a new collection name (e.g. Weekend Watchlist, 4K Sci-Fi)..."
            className="flex-1 min-w-[220px] px-3.5 py-2 rounded-xl bg-black/50 border border-white/20 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-white/40"
          />
          <button
            type="submit"
            disabled={!newName.trim() || creating}
            style={{ backgroundColor: accentColor, color: accentText }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer hover:brightness-110 disabled:opacity-40 transition"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create Collection</span>
          </button>
          <button
            type="button"
            onClick={() => void handleImportCollection()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/15 text-neutral-200 cursor-pointer transition"
            title="Import a shared .eytaa-collection file from a friend"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </button>
        </div>
      </form>

      {shareNotice && (
        <div className="p-3.5 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <p className="text-xs text-neutral-200 font-medium">{shareNotice.message}</p>
            <button
              type="button"
              onClick={() => setShareNotice(null)}
              className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {shareNotice.missingItems && shareNotice.missingItems.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1">
              <p className="text-[11px] font-semibold text-neutral-400">
                Not in your local library yet ({shareNotice.missingItems.length}):
              </p>
              <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                {shareNotice.missingItems.map((m, idx) => (
                  <div
                    key={`${m.file_name}-${idx}`}
                    className="flex items-center justify-between gap-2 text-[11px] text-neutral-300 bg-black/30 px-2.5 py-1 rounded-lg"
                  >
                    <span className="truncate">{formatItemLabel(m)}</span>
                    <span className="text-[10px] font-mono text-neutral-500 shrink-0">
                      {m.is_watched ? "Sharer watched" : "Sharer unwatched"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {collections.length === 0 ? (
        <div className="py-16 text-center rounded-2xl border border-white/5 bg-white/[0.02]">
          <Layers className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-300">No Collections Yet</p>
          <p className="text-xs text-neutral-500 mt-1">
            Type a name above and click Create Collection, then add movies or shows directly inside.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Collection List */}
          <div className="space-y-1.5">
            {collections.map((col) => {
              const active = col.id === activeCollectionId;
              return (
                <div
                  key={col.id}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition cursor-pointer ${
                    active
                      ? "bg-white/10 border-white/20 text-white"
                      : "bg-white/[0.03] border-white/5 text-neutral-400 hover:text-white hover:bg-white/[0.06]"
                  }`}
                  onClick={() => setActiveCollectionId(col.id)}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{col.name}</div>
                    <div className="text-[10px] font-mono text-neutral-500">
                      {col.item_count} {col.item_count === 1 ? "item" : "items"}
                      {col.item_count > 0 ? ` · ${col.watched_count}/${col.item_count} watched` : ""}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteCollection(col.id);
                    }}
                    className="p-1 rounded-lg text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="Delete collection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Active Collection Items & Inline Media Picker */}
          <div className="lg:col-span-3 space-y-3">
            {activeCollection && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="min-w-0">
                  {isRenaming ? (
                    <form onSubmit={handleRenameSubmit} className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") setIsRenaming(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/25 text-xs font-bold text-white focus:outline-none focus:border-white/50"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/20 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsRenaming(false)}
                        className="px-2 py-1 rounded-lg text-[11px] text-neutral-400 hover:text-white cursor-pointer"
                      >
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold text-white truncate">{activeCollection.name}</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(activeCollection.name);
                          setIsRenaming(true);
                        }}
                        className="p-1 rounded-md text-neutral-500 hover:text-white hover:bg-white/10 transition cursor-pointer"
                        title="Rename collection"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <p className="text-[11px] text-neutral-400">
                      {activeItems.length} {activeItems.length === 1 ? "item" : "items"}
                      {activeItems.length > 0 && (
                        <>
                          {" · "}
                          <span className="text-neutral-200 font-semibold">
                            {watchedCount}/{activeItems.length} watched ({watchedPct}%)
                          </span>
                        </>
                      )}
                    </p>
                    {activeItems.length > 0 && (
                      <div className="w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${watchedPct}%`, backgroundColor: accentColor }}
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPicker((p) => !p)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition ${
                      showAddPicker
                        ? "bg-white/15 border-white/25 text-white"
                        : "bg-white/5 border-white/10 text-neutral-300 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddPicker ? "Done Adding" : "Add Movies / Shows"}</span>
                  </button>
                  {activeItems.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleCopySummary()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 cursor-pointer transition"
                        title="Copy collection list and watched progress to clipboard"
                      >
                        {copiedFeedback ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedFeedback ? "Copied!" : "Copy Summary"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleExportCollection()}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 cursor-pointer transition"
                        title="Export shareable .eytaa-collection file"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Share File</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const unwatched = activeItems.filter((i) => !i.is_watched);
                          const pool = unwatched.length > 0 ? unwatched : activeItems;
                          const pick = pool[Math.floor(Math.random() * pool.length)];
                          if (pick) onPlayItem(pick);
                        }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 cursor-pointer transition"
                        title="Play a random item from this collection"
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        <span>Surprise Me</span>
                      </button>
                      <button
                        onClick={() => onQueueCollection(activeItems)}
                        style={{ backgroundColor: accentColor, color: accentText }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer hover:brightness-110 transition"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play All</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {activeItems.length > 0 && (
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { key: "all", label: `All (${activeItems.length})` },
                    { key: "unwatched", label: `Unwatched (${activeItems.length - watchedCount})` },
                    { key: "watched", label: `Watched (${watchedCount})` },
                  ] as const
                ).map((tab) => {
                  const selected = watchFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setWatchFilter(tab.key)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                        selected
                          ? "bg-white/15 text-white border border-white/25"
                          : "bg-white/[0.03] text-neutral-400 hover:text-white border border-white/5"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Direct Inline Media Picker */}
            {showAddPicker && activeCollection && (
              <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/15 space-y-2.5">
                <div className="flex items-center gap-2 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5">
                  <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="Search your library to add to this collection..."
                    className="flex-1 bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                  {pickerCandidates.map((cand) => {
                    const added = pathSet.has(cand.file_path);
                    return (
                      <button
                        key={cand.file_path}
                        type="button"
                        onClick={() =>
                          added
                            ? void handleRemoveItem(cand.file_path)
                            : void handleAddItem(cand.file_path)
                        }
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs transition cursor-pointer ${
                          added
                            ? "bg-emerald-500/15 text-emerald-200 border border-emerald-500/30"
                            : "bg-white/[0.03] hover:bg-white/10 text-neutral-300 border border-transparent"
                        }`}
                      >
                        <span className="truncate flex-1">
                          {cand.series_name ? `${cand.series_name} • ` : ""}
                          {cand.title}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                          {cand.category || cand.media_type}
                        </span>
                        {added ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500 rounded-xl border border-white/5 bg-white/[0.02]">
                This collection is empty. Click <strong className="text-neutral-300">Add Movies / Shows</strong> above to add items.
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500 rounded-xl border border-white/5 bg-white/[0.02]">
                No {watchFilter} items in this collection.
              </div>
            ) : (
              <div
                className={`grid gap-3.5 ${
                  cardFormat === "poster"
                    ? "grid-cols-2 sm:grid-cols-3 md:grid-cols-4"
                    : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
                }`}
              >
                {visibleItems.map((item) => (
                  <MediaCard
                    key={item.file_path}
                    item={item}
                    viewFormat={cardFormat}
                    onPlay={() => onPlayItem(item)}
                    onQueue={onQueue}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onToggleFavorite={onToggleFavorite}
                    onToggleWatched={onToggleWatched}
                    onContextMenu={
                      onContextMenu
                        ? (it, x, y) => onContextMenu(it, x, y, activeCollection?.id)
                        : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
