"use client";

import { useState, useCallback, useEffect } from "react";
import { MusicNodeEditor } from "@/components/MusicNodeEditor";
import { TasteProfile } from "@/components/TasteProfile";
import { TasteOnboarding } from "@/components/TasteOnboarding";
import { LyriaPlayer } from "@/components/LyriaPlayer";
import { AuthButton } from "@/components/AuthButton";
import { GenerationSessionProvider } from "@/contexts/GenerationSessionContext";
import { FavoritesTab } from "@/components/FavoritesTab";
import {
  getTasteProfile,
  getFavorites,
  type TasteProfile as TasteProfileType,
  type MusicTrack,
} from "@/lib/taste";
import {
  buildPrompt,
  collectNodeData,
  type NodeDataMap,
  type TrackAnalysis,
} from "@/lib/promptBuilder";

const emptyTaste: TasteProfileType = {
  genres: [],
  moods: [],
  instruments: [],
  tags: [],
};

type SidebarTab = "browse" | "favorites";

export default function Home() {
  const [taste, setTaste] = useState(emptyTaste);
  const [showTastePanel, setShowTastePanel] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("browse");

  useEffect(() => {
    setTaste(getTasteProfile());
  }, [showTastePanel]);

  useEffect(() => {
    setTaste(getTasteProfile());
  }, []);
  const [generationRequest, setGenerationRequest] = useState<{
    prompt: string;
    nodeData: NodeDataMap;
  } | null>(null);
  const [skipRefine, setSkipRefine] = useState(true);
  const [favorites, setFavorites] = useState<MusicTrack[]>([]);

  useEffect(() => {
    setFavorites(getFavorites());
  }, [showTastePanel]);

  const handleGenerate = useCallback(
    async ({
      prompt,
      nodeData,
      nodes,
      edges,
      generationNodeId,
      analysisMap: cachedAnalysis = new Map(),
    }: {
      prompt: string;
      nodeData: NodeDataMap;
      nodes: Parameters<typeof collectNodeData>[0];
      edges: Parameters<typeof collectNodeData>[1];
      generationNodeId: string;
      analysisMap?: Map<string, TrackAnalysis>;
    }) => {
      let finalPrompt = prompt;

      const attrTypes = ["genre", "mood", "tempo", "instrument"];
      const urlToTrackNode = new Map<string, { nodeId: string; name?: string }>();
      for (const edge of edges) {
        const targetNode = nodes.find((n) => n.id === edge.target);
        const sourceNode = nodes.find((n) => n.id === edge.source);
        if (sourceNode?.type !== "track") continue;
        const track = (sourceNode.data as { track?: { previewUrl?: string; name?: string } })?.track;
        if (!track?.previewUrl) continue;
        if (edge.target === generationNodeId || (targetNode && attrTypes.includes(targetNode.type ?? ""))) {
          urlToTrackNode.set(track.previewUrl, { nodeId: edge.source, name: track.name });
        }
      }

      const analysisMap = new Map(cachedAnalysis);
      const urlsToAnalyze = [...urlToTrackNode.keys()].filter((url) => !analysisMap.has(url));
      for (const url of urlsToAnalyze) {
        try {
          const res = await fetch("/api/audio/analyze", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ audioUrl: url }),
          });
          const data = await res.json();
          if (data.genre || data.mood || data.tempo || data.instruments?.length || data.prompt) {
            analysisMap.set(url, {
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

      const mergedNodeData =
        analysisMap.size > 0
          ? collectNodeData(nodes, edges, generationNodeId, analysisMap)
          : nodeData;

      const refTrackNodeIds = edges
        .filter((e) => e.target === generationNodeId)
        .map((e) => e.source)
        .filter((id) => nodes.find((n) => n.id === id)?.type === "track");
      const analyzedPrompts = refTrackNodeIds
        .map((id) => {
          const node = nodes.find((n) => n.id === id);
          const track = (node?.data as { track?: { previewUrl?: string } })?.track;
          return track?.previewUrl ? analysisMap.get(track.previewUrl)?.prompt : undefined;
        })
        .filter(Boolean) as string[];

      if (analyzedPrompts.length > 0) {
        const base = buildPrompt(mergedNodeData, taste, true);
        finalPrompt = base
          ? `${base}, ${analyzedPrompts.join("; ")}`
          : analyzedPrompts.join("; ");
      } else if (!skipRefine) {
        try {
          const res = await fetch("/api/prompt/refine", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nodeData: mergedNodeData, taste }),
          });
          const data = await res.json();
          finalPrompt = data.prompt ?? prompt;
        } catch {
          // Keep original prompt
        }
      }

      setGenerationRequest({ prompt: finalPrompt, nodeData: mergedNodeData });
    },
    [taste, skipRefine],
  );

  return (
    <GenerationSessionProvider>
      <div className="flex h-screen flex-col bg-zinc-100 dark:bg-zinc-950">
        <header className="flex shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-4 py-2 dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Gemini Music Generator
        </h1>
        <div className="flex items-center gap-4">
          <label
            className="flex cursor-pointer items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400"
            title="Uses Gemini API quota when enabled"
          >
            <input
              type="checkbox"
              checked={!skipRefine}
              onChange={(e) => setSkipRefine(!e.target.checked)}
              className="rounded border-zinc-400"
            />
            <span>AI refine prompt</span>
          </label>
          <LyriaPlayer
            generationRequest={generationRequest}
            onRequestConsumed={() => setGenerationRequest(null)}
          />
          <AuthButton />
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-96 shrink-0 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <div className="border-b border-zinc-200 p-3 dark:border-zinc-800">
            <TasteProfile
              profile={taste}
              onRefine={() => {
                setShowTastePanel(true);
                setSidebarTab("browse");
              }}
            />
          </div>
          <div className="flex border-b border-zinc-200 dark:border-zinc-800">
            <button
              onClick={() => setSidebarTab("browse")}
              className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${
                sidebarTab === "browse"
                  ? "border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              Browse
            </button>
            <button
              onClick={() => setSidebarTab("favorites")}
              className={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${
                sidebarTab === "favorites"
                  ? "border-b-2 border-indigo-500 text-indigo-600 dark:text-indigo-400"
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              Favorites
            </button>
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            <div
              className={`flex flex-1 flex-col overflow-hidden ${sidebarTab !== "browse" ? "hidden" : ""}`}
            >
              {showTastePanel ? (
                <TasteOnboarding
                  onClose={() => setShowTastePanel(false)}
                  onTasteUpdate={() => {
                    setTaste(getTasteProfile());
                    setFavorites(getFavorites());
                  }}
                />
              ) : (
                <div className="p-3">
                  <button
                    onClick={() => setShowTastePanel(true)}
                    className="w-full rounded-lg border border-dashed border-zinc-300 py-4 text-sm text-zinc-500 hover:border-zinc-400 hover:text-zinc-600 dark:border-zinc-700 dark:hover:border-zinc-600"
                  >
                    Browse music to refine taste
                  </button>
                </div>
              )}
            </div>
            <div
              className={`flex flex-1 flex-col overflow-hidden p-3 ${sidebarTab !== "favorites" ? "hidden" : ""}`}
            >
              <FavoritesTab
                favorites={favorites}
                onFavoritesChange={() => setFavorites(getFavorites())}
              />
            </div>
          </div>
        </aside>
        <main className="flex-1 overflow-hidden">
          <MusicNodeEditor taste={taste} onGenerate={handleGenerate} />
        </main>
      </div>
    </div>
    </GenerationSessionProvider>
  );
}
