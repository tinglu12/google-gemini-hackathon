"use client";

import { memo, useCallback, useRef, useState } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Music2, Play, Pause } from "lucide-react";
import type { ReferenceTrack } from "@/lib/promptBuilder";

let currentTrackAudio: HTMLAudioElement | null = null;

export interface TrackNodeData {
  track: ReferenceTrack;
}

export const TrackNode = memo(function TrackNode({
  data,
  selected,
}: NodeProps) {
  const d = data as unknown as TrackNodeData;
  const t = d.track;
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const togglePlay = useCallback(() => {
    if (!t.previewUrl) return;
    if (isPlaying) {
      audioRef.current?.pause();
      if (currentTrackAudio === audioRef.current) currentTrackAudio = null;
      setIsPlaying(false);
      return;
    }
    if (currentTrackAudio && currentTrackAudio !== audioRef.current) {
      currentTrackAudio.pause();
      currentTrackAudio.currentTime = 0;
    }
    const audio = audioRef.current ?? new Audio(t.previewUrl);
    if (!audioRef.current) {
      audioRef.current = audio;
      audio.addEventListener("ended", () => {
        setIsPlaying(false);
        if (currentTrackAudio === audio) currentTrackAudio = null;
      });
    }
    audio.src = t.previewUrl;
    audio.play().catch(() => setIsPlaying(false));
    currentTrackAudio = audio;
    setIsPlaying(true);
  }, [t.previewUrl, isPlaying]);

  return (
    <div
      className={`rounded-lg border-2 bg-white px-3 py-2 shadow-md dark:bg-zinc-900 ${
        selected ? "border-indigo-500" : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <Handle type="source" position={Position.Right} className="!bg-indigo-400" />
      <div className="flex items-center gap-2">
        <Music2 className="h-4 w-4 shrink-0 text-indigo-500" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {t.name}
          </p>
          {t.artist && (
            <p className="truncate text-xs text-zinc-500">{t.artist}</p>
          )}
        </div>
        {t.previewUrl && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 transition-colors hover:bg-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-400 dark:hover:bg-indigo-800/50"
            title={isPlaying ? "Pause" : "Play preview"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 ml-0.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
});
