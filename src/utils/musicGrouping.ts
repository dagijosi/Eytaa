import type { LibraryItem } from "../services/library/libraryService.ts";

export interface MusicAlbumGroup {
  album: string;
  tracks: LibraryItem[];
  totalDuration: number;
}

export interface MusicArtistGroup {
  key: string;
  artist: string;
  albums: MusicAlbumGroup[];
  tracks: LibraryItem[];
  totalDuration: number;
}

export function extractArtistAndAlbum(item: LibraryItem): {
  artist: string;
  album: string;
} {
  const normalizedFile = item.file_path.replace(/\\/g, "/");
  const normalizedFolder = (item.folder_path || "").replace(/\\/g, "/").replace(/\/+$/, "");

  if (normalizedFolder && normalizedFile.toLowerCase().startsWith(normalizedFolder.toLowerCase() + "/")) {
    const rel = normalizedFile.slice(normalizedFolder.length + 1);
    const segments = rel.split("/").filter(Boolean);
    // e.g. Artist/Album/01 - Track.mp3
    if (segments.length >= 3) {
      return {
        artist: segments[0].trim() || "Unknown Artist",
        album: segments[1].trim() || "Singles & Tracks",
      };
    }
    // e.g. Artist/Track.mp3
    if (segments.length === 2) {
      return {
        artist: segments[0].trim() || "Unknown Artist",
        album: "Singles & Tracks",
      };
    }
  }

  // Fallback: "Artist - Title" or "Artist — Title" in file_name / title
  const base = (item.file_name || item.title || "").replace(/\.[^.]+$/, "");
  const dashMatch = base.match(/^([^—–-]{2,40})\s+[—–-]\s+.+$/);
  if (dashMatch) {
    return {
      artist: dashMatch[1].trim(),
      album: "Singles & Tracks",
    };
  }

  return {
    artist: "Unknown Artist",
    album: "Singles & Tracks",
  };
}

export function groupMusicByArtist(items: LibraryItem[]): MusicArtistGroup[] {
  const artistMap = new Map<
    string,
    { artist: string; albumMap: Map<string, LibraryItem[]>; tracks: LibraryItem[] }
  >();

  for (const item of items) {
    const { artist, album } = extractArtistAndAlbum(item);
    const key = artist.toLowerCase();
    let entry = artistMap.get(key);
    if (!entry) {
      entry = { artist, albumMap: new Map(), tracks: [] };
      artistMap.set(key, entry);
    }
    entry.tracks.push(item);

    const albumList = entry.albumMap.get(album) || [];
    albumList.push(item);
    entry.albumMap.set(album, albumList);
  }

  const result: MusicArtistGroup[] = [];
  for (const [key, entry] of artistMap.entries()) {
    const albums: MusicAlbumGroup[] = Array.from(entry.albumMap.entries())
      .map(([album, tracks]) => ({
        album,
        tracks: [...tracks].sort((a, b) => a.file_name.localeCompare(b.file_name)),
        totalDuration: tracks.reduce((sum, t) => sum + (t.duration || 0), 0),
      }))
      .sort((a, b) => a.album.localeCompare(b.album));

    result.push({
      key,
      artist: entry.artist,
      albums,
      tracks: entry.tracks,
      totalDuration: entry.tracks.reduce((sum, t) => sum + (t.duration || 0), 0),
    });
  }

  return result.sort((a, b) => a.artist.localeCompare(b.artist));
}
