"use client";

import { memo } from "react";
import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { Music2 } from "lucide-react";
import type { ReferenceTrack } from "@/lib/promptBuilder";

const TEMPO_PRESETS = [
  { label: "Slow", value: 60 },
  { label: "Medium", value: 100 },
  { label: "Fast", value: 140 },
  { label: "Very Fast", value: 180 },
];

export const TempoNode = memo(function TempoNode({
  id,
  data,
  selected,
}: NodeProps) {
  const { setNodes } = useReactFlow();
  const linkedTrack = data.linkedTrack as ReferenceTrack | undefined;
  const linkedAnalysis = data.linkedAnalysis as { tempo?: number } | undefined;
  const isAnalyzing = data.isAnalyzing as boolean | undefined;
  const bpm =
    linkedAnalysis?.tempo ??
    linkedTrack?.tempo ??
    Number(data.value ?? 100);
  const update = (v: number) => {
    setNodes((nds) =>
      nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, value: v } } : n))
    );
  };
  return (
    <div
      className={`rounded-lg border-2 bg-white px-3 py-2 shadow-md dark:bg-zinc-900 ${
        selected ? "border-indigo-500" : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-zinc-400" />
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Tempo (BPM)
        </span>
        {(linkedTrack || linkedAnalysis) && (linkedAnalysis?.tempo != null || linkedTrack?.tempo != null) && (
          <span className="flex items-center gap-0.5 truncate text-[10px] text-indigo-600 dark:text-indigo-400" title={linkedTrack?.name}>
            <Music2 className="h-2.5 w-2.5 shrink-0" />
            from track
          </span>
        )}
      </div>
      {(linkedAnalysis?.tempo != null || (linkedTrack && linkedTrack.tempo != null) || isAnalyzing) ? (
        <div className="mt-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
          {isAnalyzing ? "Analyzing..." : `${bpm} BPM`}
        </div>
      ) : (
        <>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="range"
              min={40}
              max={200}
              value={bpm}
              onChange={(e) => update(parseInt(e.target.value, 10))}
              className="flex-1"
            />
            <span className="w-10 text-right text-sm font-medium text-zinc-700 dark:text-zinc-300">
              {bpm}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {TEMPO_PRESETS.map((p) => (
              <button
                key={p.value}
                onClick={() => update(p.value)}
                className={`rounded px-2 py-0.5 text-xs ${
                  bpm === p.value
                    ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </>
      )}
      <Handle type="source" position={Position.Right} className="!bg-zinc-400" />
    </div>
  );
});
