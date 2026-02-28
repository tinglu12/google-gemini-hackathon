"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Search,
  Heart,
  HeartOff,
  Play,
  Pause,
  Loader2,
  GripVertical,
} from "lucide-react";
import type { MusicTrack } from "@/app/api/music/search/route";
import {
  getFavorites,
  addFavorite,
  removeFavorite,
  isFavorite,
  buildTasteProfile,
  updateStoredProfile,
} from "@/lib/taste";
import { toReferenceTrack } from "@/components/ReferenceTrackSelector";
import { useGlobalAudio } from "@/hooks/useGlobalAudio";

const DRAG_TYPE = "application/x-music-reference";

interface TasteOnboardingProps {
  onClose?: () => void;
  onTasteUpdate?: () => void;
}

export function TasteOnboarding({
  onClose,
  onTasteUpdate,
}: TasteOnboardingProps) {
  const [query, setQuery] = useState("");
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const { playingId, handleTogglePlay } = useGlobalAudio();

  const search = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/music/search?q=${encodeURIComponent(query)}&limit=20`,
      );
      const data = await res.json();
      setTracks(data.tracks ?? []);
    } catch (e) {
      console.error(e);
      setTracks([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleFavorite = (track: MusicTrack) => {
    if (isFavorite(track.id)) {
      removeFavorite(track.id);
    } else {
      addFavorite(track);
    }
    const favs = getFavorites();
    const profile = buildTasteProfile(favs);
    updateStoredProfile(profile);
    onTasteUpdate?.();
  };

  const togglePlay = (track: MusicTrack) => {
    handleTogglePlay(track.id, track.previewUrl);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-zinc-200 p-3 dark:border-zinc-800">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search music..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          />
        </div>
        <button
          onClick={search}
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
        </button>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700"
          >
            Done
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <p className="mb-3 text-xs text-zinc-500">
          Like tracks to build your taste profile. Drag any track onto the
          Generate node to use as reference. Add API keys for Jamendo and
          Freesound in .env to enable search.
        </p>
        {tracks.length === 0 && !loading && (
          <p className="py-8 text-center text-sm text-zinc-500">
            No results. Try a search or add API keys.
          </p>
        )}
        <div className="space-y-2">
          {tracks.map((track) => (
            <div
              key={track.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  DRAG_TYPE,
                  JSON.stringify(toReferenceTrack(track)),
                );
                e.dataTransfer.effectAllowed = "copy";
              }}
              className="flex cursor-grab items-center gap-3 rounded-lg border border-zinc-200 bg-white p-3 active:cursor-grabbing dark:border-zinc-800 dark:bg-zinc-900"
            >
              <GripVertical className="h-4 w-4 shrink-0 text-zinc-400" />
              <button
                onClick={() => togglePlay(track)}
                disabled={!track.previewUrl}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200 disabled:opacity-40 dark:bg-zinc-800 dark:text-zinc-400"
              >
                {playingId === track.id ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4 ml-0.5" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {track.name}
                </p>
                {track.artist && (
                  <p className="truncate text-xs text-zinc-500">
                    {track.artist}
                  </p>
                )}
                {(track.genres.length > 0 || track.tags.length > 0) && (
                  <p className="mt-0.5 truncate text-xs text-zinc-400">
                    {[...track.genres, ...track.tags].slice(0, 5).join(", ")}
                  </p>
                )}
              </div>
              <button
                onClick={() => toggleFavorite(track)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isFavorite(track.id)
                    ? "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400"
                    : "bg-zinc-100 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-600 dark:bg-zinc-800 dark:hover:bg-zinc-700"
                }`}
              >
                {isFavorite(track.id) ? (
                  <HeartOff className="h-4 w-4" />
                ) : (
                  <Heart className="h-4 w-4" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
