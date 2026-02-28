"use client";

import { TasteProfile as TasteProfileType } from "@/lib/taste";
import { Music2 } from "lucide-react";

interface TasteProfileProps {
  profile: TasteProfileType;
  onRefine?: () => void;
}

export function TasteProfile({ profile, onRefine }: TasteProfileProps) {
  const hasData =
    profile.genres.length > 0 ||
    profile.moods.length > 0 ||
    profile.instruments.length > 0 ||
    profile.tags.length > 0;

  if (!hasData) {
    return (
      <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Add favorites from the music browser to build your taste profile.
        </p>
        {onRefine && (
          <button
            onClick={onRefine}
            className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            Browse music
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mb-2 flex items-center gap-2">
        <Music2 className="h-4 w-4 text-indigo-500" />
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          Your taste
        </h3>
      </div>
      <div className="space-y-2 text-xs">
        {profile.genres.length > 0 && (
          <div>
            <span className="text-zinc-500">Genres: </span>
            <span className="text-zinc-700 dark:text-zinc-300">
              {profile.genres.join(", ")}
            </span>
          </div>
        )}
        {profile.moods.length > 0 && (
          <div>
            <span className="text-zinc-500">Moods: </span>
            <span className="text-zinc-700 dark:text-zinc-300">
              {profile.moods.join(", ")}
            </span>
          </div>
        )}
        {profile.instruments.length > 0 && (
          <div>
            <span className="text-zinc-500">Instruments: </span>
            <span className="text-zinc-700 dark:text-zinc-300">
              {profile.instruments.join(", ")}
            </span>
          </div>
        )}
        {profile.tags.length > 0 && (
          <div>
            <span className="text-zinc-500">Tags: </span>
            <span className="text-zinc-700 dark:text-zinc-300">
              {profile.tags.slice(0, 8).join(", ")}
              {profile.tags.length > 8 && "..."}
            </span>
          </div>
        )}
      </div>
      {onRefine && (
        <button
          onClick={onRefine}
          className="mt-2 text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
        >
          Refine taste
        </button>
      )}
    </div>
  );
}
