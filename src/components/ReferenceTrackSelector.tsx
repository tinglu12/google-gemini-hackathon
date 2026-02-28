"use client";

import { GripVertical, Music2, X } from "lucide-react";
import type { MusicTrack } from "@/lib/taste";
import type { ReferenceTrack } from "@/lib/promptBuilder";

const DRAG_TYPE = "application/x-music-reference";

interface ReferenceTrackSelectorProps {
  favorites: MusicTrack[];
  selected: ReferenceTrack | null;
  onSelect: (track: ReferenceTrack | null) => void;
}

export function toReferenceTrack(t: MusicTrack): ReferenceTrack {
  return {
    name: t.name,
    artist: t.artist,
    genres: t.genres,
    moods: t.moods,
    instruments: t.instruments,
    tags: t.tags,
    previewUrl: t.previewUrl,
  };
}

export function parseDroppedTrack(data: string): ReferenceTrack | null {
  try {
    return JSON.parse(data) as ReferenceTrack;
  } catch {
    return null;
  }
}

export function ReferenceTrackSelector({
  favorites,
  selected,
  onSelect,
}: ReferenceTrackSelectorProps) {
  const jamendoFavorites = favorites.filter((f) => f.source === "jamendo");

  if (jamendoFavorites.length === 0) return null;

  return (
    <div className="border-b border-zinc-200 p-3 dark:border-zinc-800">
      <div className="mb-2 flex items-center gap-2">
        <Music2 className="h-4 w-4 text-indigo-500" />
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Reference track
        </h3>
      </div>
      <p className="mb-2 text-xs text-zinc-500 dark:text-zinc-400">
        Drag a track onto the Generate node
      </p>
      {selected ? (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-indigo-200 bg-indigo-50 p-2 dark:border-indigo-800 dark:bg-indigo-950/30">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {selected.name}
            </p>
            {selected.artist && (
              <p className="truncate text-xs text-zinc-500">{selected.artist}</p>
            )}
          </div>
          <button
            onClick={() => onSelect(null)}
            className="shrink-0 rounded p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-700 dark:hover:bg-zinc-700"
            title="Clear reference"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      <div className="mt-2 max-h-32 space-y-1 overflow-y-auto">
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
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {t.name}
              </p>
              {t.artist && (
                <p className="truncate text-xs text-zinc-500">{t.artist}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
