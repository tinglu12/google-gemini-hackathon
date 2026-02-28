"use client";

import { GripVertical, Music2, Play, Pause, Heart } from "lucide-react";
import type { MusicTrack } from "@/lib/taste";
import { toReferenceTrack } from "@/components/ReferenceTrackSelector";
import { removeFavorite } from "@/lib/taste";
import { useGlobalAudio } from "@/hooks/useGlobalAudio";

const DRAG_TYPE = "application/x-music-reference";

interface FavoritesTabProps {
  favorites: MusicTrack[];
  onFavoritesChange: () => void;
}

export function FavoritesTab({
  favorites,
  onFavoritesChange,
}: FavoritesTabProps) {
  const { playingId, handleTogglePlay } = useGlobalAudio();

  const jamendoFavorites = favorites.filter((f) => f.source === "jamendo");

  const togglePlay = (track: MusicTrack) => {
    handleTogglePlay(track.id, track.previewUrl);
  };

  const handleRemove = (track: MusicTrack) => {
    removeFavorite(track.id);
    onFavoritesChange();
  };

  if (jamendoFavorites.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
        <Heart className="mb-2 h-10 w-10 text-zinc-300 dark:text-zinc-600" />
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No favorites yet. Browse music and like tracks to add them here.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="mb-2 flex items-center gap-2 px-1">
        <Music2 className="h-4 w-4 text-indigo-500" />
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Your favorites
        </h3>
      </div>
      <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
        Drag a track onto the canvas to add it as a reference node
      </p>
      <div className="flex-1 space-y-1 overflow-y-auto">
        {jamendoFavorites.map((t) => (
          <div
            key={t.id}
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(DRAG_TYPE, JSON.stringify(toReferenceTrack(t)));
              e.dataTransfer.effectAllowed = "copy";
            }}
            className="flex cursor-grab items-center gap-2 rounded border border-zinc-200 bg-white p-2 active:cursor-grabbing dark:border-zinc-700 dark:bg-zinc-800"
          >
            <GripVertical className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <button
              onClick={() => togglePlay(t)}
              disabled={!t.previewUrl}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-zinc-600 hover:bg-zinc-200 disabled:opacity-40 dark:bg-zinc-700 dark:text-zinc-400"
            >
              {playingId === t.id ? (
                <Pause className="h-3 w-3" />
              ) : (
                <Play className="h-3 w-3 ml-0.5" />
              )}
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {t.name}
              </p>
              {t.artist && (
                <p className="truncate text-xs text-zinc-500">{t.artist}</p>
              )}
            </div>
            <button
              onClick={() => handleRemove(t)}
              className="shrink-0 rounded p-1 text-red-500/80 hover:bg-red-50 hover:text-red-600 dark:text-red-400/80 dark:hover:bg-red-950/30 dark:hover:text-red-400"
              title="Remove from favorites"
            >
              <Heart className="h-3.5 w-3.5 fill-current" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
