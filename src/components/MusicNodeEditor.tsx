"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  Panel,
  useNodesState,
  useEdgesState,
  addEdge,
  reconnectEdge,
  type Connection,
  type Node,
  type Edge,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { GenreNode } from "./nodes/GenreNode";
import { MoodNode } from "./nodes/MoodNode";
import { TempoNode } from "./nodes/TempoNode";
import { InstrumentNode } from "./nodes/InstrumentNode";
import { GenerationNode } from "./nodes/GenerationNode";
import { TrackNode } from "./nodes/TrackNode";
import {
  collectNodeData,
  buildPrompt,
  getLinkedTrack,
  getLinkedTrackNodeId,
  type NodeDataMap,
  type ReferenceTrack,
  type TrackAnalysis,
} from "@/lib/promptBuilder";
import type { TasteProfile } from "@/lib/taste";
import { Plus } from "lucide-react";
import { parseDroppedTrack } from "@/components/ReferenceTrackSelector";

const DRAG_TYPE = "application/x-music-reference";

const nodeTypes = {
  genre: GenreNode,
  mood: MoodNode,
  tempo: TempoNode,
  instrument: InstrumentNode,
  generation: GenerationNode,
  track: TrackNode,
};

const initialNodes: Node[] = [
  {
    id: "genre-1",
    type: "genre",
    position: { x: 50, y: 50 },
    data: { value: "ambient" },
  },
  {
    id: "mood-1",
    type: "mood",
    position: { x: 50, y: 150 },
    data: { value: "calm" },
  },
  {
    id: "tempo-1",
    type: "tempo",
    position: { x: 50, y: 250 },
    data: { value: 100 },
  },
  {
    id: "instrument-1",
    type: "instrument",
    position: { x: 50, y: 350 },
    data: { value: ["pads", "synth"] },
  },
  {
    id: "generation-1",
    type: "generation",
    position: { x: 400, y: 200 },
    data: {},
  },
];

const initialEdges: Edge[] = [
  { id: "e1", source: "genre-1", target: "generation-1" },
  { id: "e2", source: "mood-1", target: "generation-1" },
  { id: "e3", source: "tempo-1", target: "generation-1" },
  { id: "e4", source: "instrument-1", target: "generation-1" },
];

interface MusicNodeEditorProps {
  taste: TasteProfile | null;
  onGenerate: (params: {
    prompt: string;
    nodeData: NodeDataMap;
    nodes: Node[];
    edges: Edge[];
    generationNodeId: string;
    analysisMap?: Map<string, TrackAnalysis>;
  }) => void;
  generating?: boolean;
}

const FLOW_STORAGE = "music-node-flow";

function loadFlow(): { nodes: Node[]; edges: Edge[] } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(FLOW_STORAGE);
    if (!raw) return null;
    const { nodes, edges } = JSON.parse(raw);
    return { nodes, edges };
  } catch {
    return null;
  }
}

function saveFlow(nodes: Node[], edges: Edge[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(FLOW_STORAGE, JSON.stringify({ nodes, edges }));
}

export function MusicNodeEditor({
  taste,
  onGenerate,
  generating,
}: MusicNodeEditorProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [hydrated, setHydrated] = useState(false);
  const [analysisMap, setAnalysisMap] = useState<Map<string, TrackAnalysis>>(new Map());
  const [analyzingTrackIds, setAnalyzingTrackIds] = useState<Set<string>>(new Set());
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const analysisMapRef = useRef(analysisMap);
  analysisMapRef.current = analysisMap;

  useEffect(() => {
    const saved = loadFlow();
    if (saved?.nodes?.length && saved?.edges?.length) {
      setNodes(saved.nodes);
      setEdges(saved.edges);
    }
    setHydrated(true);
  }, [setNodes, setEdges]);

  useEffect(() => {
    if (hydrated) saveFlow(nodes, edges);
  }, [nodes, edges, hydrated]);

  const attrTypes = ["genre", "mood", "tempo", "instrument"];
  useEffect(() => {
    if (!hydrated) return;
    const currentNodes = nodesRef.current;
    const tracksToAnalyze = new Map<string, string>();
    for (const edge of edges) {
      const sourceNode = currentNodes.find((n) => n.id === edge.source);
      const targetNode = currentNodes.find((n) => n.id === edge.target);
      if (sourceNode?.type !== "track") continue;
      const track = (sourceNode.data as { track?: { previewUrl?: string } })?.track;
      if (!track?.previewUrl) continue;
      if (targetNode && attrTypes.includes(targetNode.type ?? "")) {
        tracksToAnalyze.set(edge.source, track.previewUrl);
      }
    }
    if (tracksToAnalyze.size === 0) {
      setAnalysisMap(new Map());
      setAnalyzingTrackIds(new Set());
      return;
    }
    const existing = analysisMapRef.current;
    const urlsToAnalyze = [...new Set(tracksToAnalyze.values())].filter((url) => !existing.has(url));
    const trackIdsAnalyzing = new Set(
      urlsToAnalyze.length > 0
        ? [...tracksToAnalyze.entries()].filter(([, url]) => urlsToAnalyze.includes(url)).map(([id]) => id)
        : [],
    );
    if (urlsToAnalyze.length === 0) {
      setAnalyzingTrackIds(new Set());
      return;
    }
    setAnalyzingTrackIds(trackIdsAnalyzing);
    const analyze = async () => {
      const next = new Map<string, TrackAnalysis>();
      for (const url of urlsToAnalyze) {
        try {
          const res = await fetch("/api/audio/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioUrl: url }),
          });
          const data = await res.json();
          if (data.genre || data.mood || data.tempo || data.instruments?.length || data.prompt) {
            next.set(url, {
              genre: data.genre,
              mood: data.mood,
              tempo: data.tempo,
              instruments: data.instruments,
              prompt: data.prompt,
            });
          }
        } catch (e) {
          console.error("Audio analyze failed for", url, e);
        }
      }
      setAnalysisMap((prev) => {
        const merged = new Map(prev);
        for (const [k, v] of next) merged.set(k, v);
        return merged;
      });
      setAnalyzingTrackIds(new Set());
    };
    analyze();
  }, [edges, hydrated]);

  const onConnect = useCallback(
    (conn: Connection) => setEdges((eds) => addEdge(conn, eds)),
    [setEdges],
  );

  const edgeReconnectSuccessful = useRef(true);
  const onReconnectStart = useCallback(() => {
    edgeReconnectSuccessful.current = false;
  }, []);
  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      edgeReconnectSuccessful.current = true;
      setEdges((eds) => reconnectEdge(oldEdge, newConnection, eds));
    },
    [setEdges],
  );
  const onReconnectEnd = useCallback(
    (_: MouseEvent | TouchEvent, edge: Edge) => {
      if (!edgeReconnectSuccessful.current) {
        setEdges((eds) => eds.filter((e) => e.id !== edge.id));
      }
      edgeReconnectSuccessful.current = true;
    },
    [setEdges],
  );

  const isValidConnection = useCallback((conn: Connection | Edge) => {
    const sourceNode = nodes.find((n) => n.id === conn.source);
    const targetNode = nodes.find((n) => n.id === conn.target);
    if (!sourceNode || !targetNode) return true;
    const attrTypes = ["genre", "mood", "tempo", "instrument"];
    // Track can connect to attribute nodes or generation
    if (sourceNode.type === "track") {
      return targetNode.type === "generation" || attrTypes.includes(targetNode.type ?? "");
    }
    return true;
  }, [nodes]);

  const genNode = nodes.find((n) => n.type === "generation");
  const nodeData = genNode
    ? collectNodeData(nodes, edges, genNode.id, analysisMap)
    : {};
  const prompt = buildPrompt(nodeData, taste ?? undefined);

  const generateParamsRef = useRef({
    prompt,
    nodeData,
    nodes,
    edges,
    generationNodeId: genNode?.id ?? "",
    analysisMap,
  });
  generateParamsRef.current = {
    prompt,
    nodeData,
    nodes,
    edges,
    generationNodeId: genNode?.id ?? "",
    analysisMap,
  };

  useEffect(() => {
    if (!genNode) return;
    const stableOnGenerate = () => onGenerate(generateParamsRef.current);
    const attrTypes = ["genre", "mood", "tempo", "instrument"];
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id === genNode.id) {
          return {
            ...n,
            data: {
              ...n.data,
              prompt,
              onGenerate: stableOnGenerate,
              generating,
            },
          };
        }
        if (attrTypes.includes(n.type ?? "")) {
          const linkedTrack = getLinkedTrack(n.id, nds, edges);
          const trackNodeId = getLinkedTrackNodeId(n.id, nds, edges);
          const previewUrl = linkedTrack?.previewUrl;
          const linkedAnalysis = previewUrl ? analysisMap.get(previewUrl) : undefined;
          const isAnalyzing = trackNodeId ? analyzingTrackIds.has(trackNodeId) : false;
          return {
            ...n,
            data: {
              ...n.data,
              linkedTrack: linkedTrack ?? undefined,
              linkedAnalysis: linkedAnalysis ?? undefined,
              isAnalyzing,
            },
          };
        }
        return n;
      }),
    );
  }, [prompt, generating, genNode?.id, edges, analysisMap, analyzingTrackIds, setNodes]);

  const reactFlowRef = useRef<ReactFlowInstance | null>(null);

  const handlePaneDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const raw = e.dataTransfer.getData(DRAG_TYPE);
      if (!raw) return;
      const track = parseDroppedTrack(raw);
      if (!track || !reactFlowRef.current) return;
      const position = reactFlowRef.current.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      const id = `track-${Date.now()}`;
      const newNode: Node = {
        id,
        type: "track",
        position,
        data: { track },
      };
      setNodes((nds) => [...nds, newNode]);
    },
    [setNodes],
  );

  const handlePaneDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.types.includes(DRAG_TYPE)) {
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
    }
  }, []);

  const addNode = useCallback(
    (type: keyof typeof nodeTypes) => {
      const id = `${type}-${Date.now()}`;
      const y = 50 + nodes.filter((n) => n.type === type).length * 120;
      const baseData: Record<string, unknown> = {};
      if (type === "genre") baseData.value = "ambient";
      else if (type === "mood") baseData.value = "calm";
      else if (type === "tempo") baseData.value = 100;
      else if (type === "instrument") baseData.value = [];
      setNodes((nds) => [
        ...nds,
        {
          id,
          type,
          position: { x: 50, y },
          data: baseData,
        } as Node,
      ]);
    },
    [nodes, setNodes],
  );

  return (
    <div
      className="h-full w-full"
      onDrop={handlePaneDrop}
      onDragOver={handlePaneDragOver}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onReconnect={onReconnect}
        onReconnectStart={onReconnectStart}
        onReconnectEnd={onReconnectEnd}
        isValidConnection={isValidConnection}
        edgesReconnectable
        onInit={(instance) => {
          reactFlowRef.current = instance;
        }}
        nodeTypes={nodeTypes as never}
        fitView
        className="bg-zinc-100 dark:bg-zinc-950"
      >
        <Background />
        <Controls />
        <Panel position="top-left" className="m-2">
          <div className="mb-1 text-[10px] text-zinc-500 dark:text-zinc-400">
            Drag edge handles to reconnect; drop on empty space to disconnect. Select edge + Delete to remove.
          </div>
          <div className="flex flex-wrap gap-1">
            {(["genre", "mood", "tempo", "instrument"] as const).map((t) => (
              <button
                key={t}
                onClick={() => addNode(t)}
                className="flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2 py-1 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
              >
                <Plus className="h-3 w-3" />
                Add {t}
              </button>
            ))}
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
