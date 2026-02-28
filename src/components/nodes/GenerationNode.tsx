"use client";

import { memo } from "react";
import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Sparkles, Play, Pause } from "lucide-react";
import { useGenerationSession } from "@/contexts/GenerationSessionContext";

export interface GenerationNodeData {
  prompt?: string;
  onGenerate?: () => void;
  generating?: boolean;
}

export const GenerationNode = memo(function GenerationNode({
  data,
  selected,
}: NodeProps) {
  const d = data as GenerationNodeData;
  const session = useGenerationSession();

  return (
    <div
      className={`rounded-lg border-2 bg-gradient-to-br from-indigo-50 to-purple-50 px-4 py-3 shadow-md dark:from-indigo-950/30 dark:to-purple-950/30 ${
        selected
          ? "border-indigo-500"
          : "border-indigo-300 dark:border-indigo-800"
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!bg-indigo-400"
      />
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-indigo-500" />
        <span className="text-sm font-semibold text-indigo-900 dark:text-indigo-100">
          Generate
        </span>
      </div>
      {d.prompt && (
        <p className="mt-2 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
          {d.prompt}
        </p>
      )}
      {session?.hasSession && (
        <div className="mt-2 flex items-center gap-2">
          <button
            onClick={session.isPlaying ? session.pause : session.play}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 hover:bg-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300 dark:hover:bg-indigo-800/50"
            title={session.isPlaying ? "Pause" : "Play"}
          >
            {session.isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 ml-0.5" />
            )}
          </button>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {session.isPlaying ? "Playing" : "Paused"}
          </span>
        </div>
      )}
      {session?.error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">
          {session.error}
        </p>
      )}
      <button
        onClick={d.onGenerate}
        disabled={session?.isGenerating ?? d.generating}
        className="mt-2 w-full rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
      >
        {(session?.isGenerating ?? d.generating) ? "Generating (30s)..." : "Generate Music"}
      </button>
    </div>
  );
});
