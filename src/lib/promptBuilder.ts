import type { Node, Edge } from "@xyflow/react";
import type { TasteProfile } from "./taste";

export interface ReferenceTrack {
  name: string;
  artist?: string;
  genres: string[];
  moods: string[];
  instruments: string[];
  tags: string[];
  /** URL to preview audio - when present, Gemini analyzes the actual song */
  previewUrl?: string;
  /** BPM from metadata or audio analysis - used when track is linked to Tempo node */
  tempo?: number;
}

/** Raw collected data - may have multiple values per field */
export interface NodeDataMap {
  /** Explicit genre nodes (user-set) */
  genres?: string[];
  /** Explicit mood nodes */
  moods?: string[];
  /** Explicit tempo nodes - BPM values */
  tempos?: number[];
  /** Explicit instrument nodes - merged arrays */
  instruments?: string[];
  /** Reference track nodes - multiple allowed */
  referenceTracks?: ReferenceTrack[];
}

/** Resolved values after applying precedence rules */
export interface ResolvedNodeData {
  genre?: string;
  mood?: string;
  tempo?: number;
  instruments?: string[];
  referenceTracks?: ReferenceTrack[];
}

/**
 * Precedence rules:
 * 1. Explicit nodes (genre, mood, tempo, instrument) OVERRIDE reference track metadata
 * 2. Multiple explicit nodes: tempo = average, genre/mood/instruments = merge (unique)
 * 3. Reference tracks fill gaps only when no explicit node for that field
 * 4. Multiple reference tracks: merge their metadata (genres, moods, instruments, tags)
 */
export function resolveNodeData(raw: NodeDataMap): ResolvedNodeData {
  const result: ResolvedNodeData = {};

  // Tempo: explicit nodes win, average if multiple
  if (raw.tempos && raw.tempos.length > 0) {
    result.tempo = Math.round(
      raw.tempos.reduce((a, b) => a + b, 0) / raw.tempos.length
    );
  }

  // Genre: explicit nodes win, merge if multiple
  if (raw.genres && raw.genres.length > 0) {
    result.genre = [...new Set(raw.genres)].join(", ");
  }

  // Mood: explicit nodes win, merge if multiple
  if (raw.moods && raw.moods.length > 0) {
    result.mood = [...new Set(raw.moods)].join(", ");
  }

  // Instruments: explicit nodes win, merge if multiple
  if (raw.instruments && raw.instruments.length > 0) {
    result.instruments = [...new Set(raw.instruments)];
  }

  // Reference tracks: always pass through (for audio analyze, etc.)
  if (raw.referenceTracks && raw.referenceTracks.length > 0) {
    result.referenceTracks = raw.referenceTracks;
  }

  // Fill gaps from reference tracks when no explicit value
  if (result.referenceTracks && result.referenceTracks.length > 0) {
    const merged = mergeReferenceTracks(result.referenceTracks);
    if (!result.genre && merged.genres.length > 0) {
      result.genre = merged.genres.join(", ");
    }
    if (!result.mood && merged.moods.length > 0) {
      result.mood = merged.moods.join(", ");
    }
    if (!result.instruments?.length && merged.instruments.length > 0) {
      result.instruments = merged.instruments;
    }
  }

  return result;
}

function mergeReferenceTracks(
  tracks: ReferenceTrack[]
): { genres: string[]; moods: string[]; instruments: string[]; tags: string[] } {
  const genres = new Set<string>();
  const moods = new Set<string>();
  const instruments = new Set<string>();
  const tags = new Set<string>();
  for (const t of tracks) {
    t.genres.forEach((g) => genres.add(g));
    t.moods.forEach((m) => moods.add(m));
    t.instruments.forEach((i) => instruments.add(i));
    t.tags.forEach((tag) => tags.add(tag));
  }
  return {
    genres: [...genres],
    moods: [...moods],
    instruments: [...instruments],
    tags: [...tags],
  };
}

export interface TrackAnalysis {
  genre?: string;
  mood?: string;
  tempo?: number;
  instruments?: string[];
  /** Descriptive prompt for reference track in generation */
  prompt?: string;
}

/**
 * When an attribute node (genre, mood, tempo, instrument) has an incoming edge
 * from a track, use the track's attribute. Otherwise use the node's user-selected value.
 */
export function getLinkedTrack(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): ReferenceTrack | null {
  const trackEdge = edges.find(
    (e) => e.target === nodeId && nodes.find((n) => n.id === e.source)?.type === "track"
  );
  if (!trackEdge) return null;
  const trackNode = nodes.find((n) => n.id === trackEdge.source);
  const d = trackNode?.data as Record<string, unknown> | undefined;
  return (d?.track as ReferenceTrack) ?? null;
}

/** Returns track node id when the given node has an incoming edge from a track */
export function getLinkedTrackNodeId(
  nodeId: string,
  nodes: Node[],
  edges: Edge[]
): string | null {
  const trackEdge = edges.find(
    (e) => e.target === nodeId && nodes.find((n) => n.id === e.source)?.type === "track"
  );
  return trackEdge?.source ?? null;
}

/**
 * @param analysisMap - When a track is linked to an attribute node and has previewUrl,
 * Gemini analysis results keyed by previewUrl. Use these instead of Jamendo metadata.
 * Fall back to Jamendo (track.genres etc) when no analysis for that track.
 */
export function collectNodeData(
  nodes: Node[],
  edges: Edge[],
  generationNodeId: string,
  analysisMap?: Map<string, TrackAnalysis>
): NodeDataMap {
  const data: NodeDataMap = {};
  const incoming = edges.filter((e) => e.target === generationNodeId);

  for (const edge of incoming) {
    const src = nodes.find((n) => n.id === edge.source);
    if (!src?.data) continue;
    const d = src.data as Record<string, unknown>;

    if (src.type === "track" && d.track) {
      if (!data.referenceTracks) data.referenceTracks = [];
      data.referenceTracks.push(d.track as ReferenceTrack);
    } else if (src.type === "genre") {
      const track = getLinkedTrack(src.id, nodes, edges);
      const analysis = track?.previewUrl ? analysisMap?.get(track.previewUrl) : undefined;
      if (analysis?.genre) {
        if (!data.genres) data.genres = [];
        data.genres.push(analysis.genre);
      } else if (track && track.genres.length > 0) {
        if (!data.genres) data.genres = [];
        data.genres.push(...track.genres);
      } else if (typeof d.value === "string" && d.value) {
        if (!data.genres) data.genres = [];
        data.genres.push(d.value);
      }
    } else if (src.type === "mood") {
      const track = getLinkedTrack(src.id, nodes, edges);
      const analysis = track?.previewUrl ? analysisMap?.get(track.previewUrl) : undefined;
      if (analysis?.mood) {
        if (!data.moods) data.moods = [];
        data.moods.push(analysis.mood);
      } else if (track && track.moods.length > 0) {
        if (!data.moods) data.moods = [];
        data.moods.push(...track.moods);
      } else if (typeof d.value === "string" && d.value) {
        if (!data.moods) data.moods = [];
        data.moods.push(d.value);
      }
    } else if (src.type === "tempo") {
      const track = getLinkedTrack(src.id, nodes, edges);
      const analysis = track?.previewUrl ? analysisMap?.get(track.previewUrl) : undefined;
      if (typeof analysis?.tempo === "number") {
        if (!data.tempos) data.tempos = [];
        data.tempos.push(analysis.tempo);
      } else if (track && typeof track.tempo === "number") {
        if (!data.tempos) data.tempos = [];
        data.tempos.push(track.tempo);
      } else if (typeof d.value === "number") {
        if (!data.tempos) data.tempos = [];
        data.tempos.push(d.value);
      }
    } else if (src.type === "instrument") {
      const track = getLinkedTrack(src.id, nodes, edges);
      const analysis = track?.previewUrl ? analysisMap?.get(track.previewUrl) : undefined;
      if (analysis?.instruments?.length) {
        data.instruments = [...(data.instruments || []), ...analysis.instruments];
      } else if (track && track.instruments.length > 0) {
        data.instruments = [...(data.instruments || []), ...track.instruments];
      } else if (Array.isArray(d.value)) {
        const arr = d.value as string[];
        data.instruments = [...(data.instruments || []), ...arr];
      }
    }
  }

  return data;
}

export function buildPrompt(
  nodeData: NodeDataMap,
  taste?: TasteProfile | null,
  /** When true, skip adding reference track to prompt (used when audio will be analyzed) */
  skipReference?: boolean
): string {
  const resolved = resolveNodeData(nodeData);
  const parts: string[] = [];
  if (resolved.genre) parts.push(resolved.genre);
  if (resolved.mood) parts.push(resolved.mood);
  if (resolved.tempo) parts.push(`${resolved.tempo} BPM`);
  if (resolved.instruments?.length) {
    parts.push(`featuring ${resolved.instruments.join(", ")}`);
  }
  let base = parts.length > 0 ? parts.join(", ") : "instrumental music";

  if (!skipReference && resolved.referenceTracks && resolved.referenceTracks.length > 0) {
    const merged = mergeReferenceTracks(resolved.referenceTracks);
    const refParts: string[] = [];
    for (const t of resolved.referenceTracks) {
      if (t.artist) refParts.push(`in the style of ${t.artist}`);
      if (t.name) refParts.push(`inspired by "${t.name}"`);
      break; // artist/name from first track
    }
    const meta = [
      ...merged.genres,
      ...merged.moods,
      ...merged.instruments,
      ...merged.tags,
    ].filter(Boolean);
    if (meta.length) refParts.push(`with ${meta.join(", ")}`);
    if (refParts.length) base = `${base}, ${refParts.join(" - ")}`;
  } else if (taste && (taste.genres.length > 0 || taste.moods.length > 0)) {
    const tasteParts = [...taste.genres, ...taste.moods];
    base = `${base}, influenced by ${tasteParts.join(" and ")}`;
  }
  return base;
}
