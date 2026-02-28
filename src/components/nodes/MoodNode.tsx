"use client";

import { memo } from "react";
import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { Music2 } from "lucide-react";
import type { ReferenceTrack } from "@/lib/promptBuilder";

const MOODS = [
  "calm",
  "energetic",
  "dark",
  "uplifting",
  "peaceful",
  "melancholic",
  "joyful",
  "intense",
  "dreamy",
  "nostalgic",
  "mysterious",
  "warm",
  "cool",
];

export const MoodNode = memo(function MoodNode({
  id,
  data,
  selected,
}: NodeProps) {
  const { setNodes } = useReactFlow();
  const linkedTrack = data.linkedTrack as ReferenceTrack | undefined;
  const linkedAnalysis = data.linkedAnalysis as { mood?: string } | undefined;
  const isAnalyzing = data.isAnalyzing as boolean | undefined;
  const update = (v: string) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, value: v } } : n,
      ),
    );
  };
  const displayValue = isAnalyzing
    ? "Analyzing..."
    : linkedAnalysis?.mood
      ? linkedAnalysis.mood
      : linkedTrack?.moods?.length
        ? linkedTrack.moods.join(", ")
        : String(data.value ?? "");
  return (
    <div
      className={`rounded-lg border-2 bg-white px-3 py-2 shadow-md dark:bg-zinc-900 ${
        selected ? "border-indigo-500" : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-zinc-400" />
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Mood
        </span>
        {linkedTrack && (
          <span
            className="flex items-center gap-0.5 truncate text-[10px] text-indigo-600 dark:text-indigo-400"
            title={linkedTrack.name}
          >
            <Music2 className="h-2.5 w-2.5 shrink-0" />
            from track
          </span>
        )}
      </div>
      {linkedTrack ? (
        <div className="mt-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
          {displayValue || "—"}
        </div>
      ) : (
        <select
          value={String(data.value ?? "")}
          onChange={(e) => update(e.target.value)}
          className="mt-1 w-full rounded border border-zinc-300 bg-white px-2 py-1 text-sm dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
        >
          <option value="">Select...</option>
          {MOODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-zinc-400"
      />
    </div>
  );
});
