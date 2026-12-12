import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { groupMusicByArtist } from "./musicGrouping.ts";
import type { LibraryItem } from "../services/library/libraryService.ts";

function mockTrack(partial: Partial<LibraryItem>): LibraryItem {
  return {
    id: 1,
    folder_path: "D:/Music",
    file_path: "D:/Music/track.mp3",
    file_name: "track.mp3",
    title: "Track",
    media_type: "audio",
    file_size: 1000,
    duration: 200,
    last_modified: 0,
    added_at: "2026-01-01",
    is_favorite: false,
    is_available: true,
    is_duplicate: false,
    is_watched: false,
    manual_override: false,
    is_hdr: false,
    ...partial,
  };
}

describe("musicGrouping", () => {
  it("groups tracks by Artist and Album from folder hierarchy", () => {
    const tracks = [
      mockTrack({
        id: 1,
        file_path: "D:/Music/Bereket Tesfaye/I Am Forgiven/01 - Track One.mp3",
        file_name: "01 - Track One.mp3",
      }),
      mockTrack({
        id: 2,
        file_path: "D:/Music/Bereket Tesfaye/I Am Forgiven/02 - Track Two.mp3",
        file_name: "02 - Track Two.mp3",
      }),
      mockTrack({
        id: 3,
        file_path: "D:/Music/M83 - Midnight City.flac",
        file_name: "M83 - Midnight City.flac",
      }),
    ];

    const groups = groupMusicByArtist(tracks);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].artist, "Bereket Tesfaye");
    assert.equal(groups[0].albums.length, 1);
    assert.equal(groups[0].albums[0].album, "I Am Forgiven");
    assert.equal(groups[0].albums[0].tracks.length, 2);
    assert.equal(groups[1].artist, "M83");
    assert.equal(groups[1].albums[0].album, "Singles & Tracks");
  });
});
