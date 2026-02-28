"use client";

import { memo } from "react";
import { Handle, Position, useReactFlow, type NodeProps } from "@xyflow/react";
import { Music2 } from "lucide-react";
import type { ReferenceTrack } from "@/lib/promptBuilder";

const INSTRUMENTS = [
  "drums",
  "bass",
  "piano",
  "strings",
  "synth",
  "guitar",
  "vocals",
  "brass",
  "pads",
  "percussion",
  "organ",
  "flute",
];

export const InstrumentNode = memo(function InstrumentNode({
  id,
  data,
  selected,
}: NodeProps) {
  const { setNodes } = useReactFlow();
  const linkedTrack = data.linkedTrack as ReferenceTrack | undefined;
  const linkedAnalysis = data.linkedAnalysis as { instruments?: string[] } | undefined;
  const isAnalyzing = data.isAnalyzing as boolean | undefined;
  const instrumentsFromTrack = isAnalyzing
    ? []
    : linkedAnalysis?.instruments?.length
      ? linkedAnalysis.instruments
      : linkedTrack?.instruments?.length
        ? linkedTrack.instruments
        : ((data.value as string[] | undefined) ?? []);
  const selectedSet = new Set(instrumentsFromTrack);
  const toggle = (inst: string) => {
    const base = (data.value as string[] | undefined) ?? [];
    const next = selectedSet.has(inst)
      ? [...selectedSet].filter((x) => x !== inst)
      : [...selectedSet, inst];
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, value: next } } : n,
      ),
    );
  };
  const displayValue = isAnalyzing
    ? "Analyzing..."
    : instrumentsFromTrack.length
      ? instrumentsFromTrack.join(", ")
      : [...selectedSet].join(", ");
  return (
    <div
      className={`rounded-lg border-2 bg-white px-3 py-2 shadow-md dark:bg-zinc-900 ${
        selected ? "border-indigo-500" : "border-zinc-300 dark:border-zinc-700"
      }`}
    >
      <Handle type="target" position={Position.Left} className="!bg-zinc-400" />
      <div className="flex items-center justify-between gap-1">
        <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
          Instruments
        </span>
        {(linkedTrack || linkedAnalysis || isAnalyzing) && (
          <span
            className="flex items-center gap-0.5 truncate text-[10px] text-indigo-600 dark:text-indigo-400"
            title={linkedTrack?.name}
          >
            <Music2 className="h-2.5 w-2.5 shrink-0" />
            from track
          </span>
        )}
      </div>
      {linkedTrack || linkedAnalysis || isAnalyzing ? (
        <div className="mt-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-sm dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100">
          {displayValue || "—"}
        </div>
      ) : (
        <div className="mt-1 flex flex-wrap gap-1">
          {INSTRUMENTS.map((inst) => (
            <button
              key={inst}
              onClick={() => toggle(inst)}
              className={`rounded px-2 py-0.5 text-xs ${
                selectedSet.has(inst)
                  ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {inst}
            </button>
          ))}
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-zinc-400"
      />
    </div>
  );
});
