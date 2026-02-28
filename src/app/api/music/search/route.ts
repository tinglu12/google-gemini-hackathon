import { NextResponse } from "next/server";
import { searchJamendoTracks } from "@/lib/jamendo";
import { searchFreesound } from "@/lib/freesound";

export interface MusicTrack {
  id: string;
  source: "jamendo" | "freesound";
  name: string;
  artist?: string;
  duration: number;
  genres: string[];
  moods: string[];
  instruments: string[];
  tags: string[];
  previewUrl?: string;
}

function normalizeJamendo(t: {
  id: string;
  name: string;
  artist_name?: string;
  duration: number;
  musicinfo?: {
    genre?: { name: string }[];
    moods?: { name: string }[];
    instruments?: { name: string }[];
  };
  audio?: string;
}): MusicTrack {
  return {
    id: `jamendo-${t.id}`,
    source: "jamendo",
    name: t.name,
    artist: t.artist_name,
    duration: t.duration,
    genres: t.musicinfo?.genre?.map((g) => g.name) ?? [],
    moods: t.musicinfo?.moods?.map((m) => m.name) ?? [],
    instruments: t.musicinfo?.instruments?.map((i) => i.name) ?? [],
    tags: [
      ...(t.musicinfo?.genre?.map((g) => g.name) ?? []),
      ...(t.musicinfo?.moods?.map((m) => m.name) ?? []),
    ],
    previewUrl: t.audio,
  };
}

function normalizeFreesound(
  s: { id: number; name: string; duration: number; tags: string[]; previews?: { "preview-hq-mp3"?: string } }
): MusicTrack {
  return {
    id: `freesound-${s.id}`,
    source: "freesound",
    name: s.name,
    duration: s.duration,
    genres: [],
    moods: [],
    instruments: [],
    tags: s.tags,
    previewUrl: s.previews?.["preview-hq-mp3"],
  };
}

export async function GET() {
  const jamendoId = process.env.JAMENDO_CLIENT_ID;
  const freesoundKey = process.env.FREESOUND_API_KEY;

  const results: MusicTrack[] = [];
  const targetCount = 20;

  if (jamendoId) {
    try {
      const jamendoLimit = freesoundKey ? Math.ceil(targetCount / 2) : targetCount;
      const randomOffset = Math.floor(Math.random() * 5000);
      const jamendo = await searchJamendoTracks(jamendoId, {
        limit: jamendoLimit,
        offset: randomOffset,
      });
      results.push(...jamendo.map(normalizeJamendo));
    } catch (e) {
      console.error("Jamendo search error:", e);
    }
  }

  if (freesoundKey) {
    try {
      const freesoundLimit = jamendoId ? Math.ceil(targetCount / 2) : targetCount;
      const randomPage = Math.floor(Math.random() * 20) + 1;
      const freesound = await searchFreesound(freesoundKey, {
        query: "music loop",
        page_size: freesoundLimit,
        page: randomPage,
      });
      results.push(...freesound.map(normalizeFreesound));
    } catch (e) {
      console.error("Freesound search error:", e);
    }
  }

  // Shuffle so Jamendo and Freesound are interleaved randomly
  for (let i = results.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [results[i], results[j]] = [results[j], results[i]];
  }

  if (results.length === 0) {
    results.push(
      {
        id: "demo-1",
        source: "jamendo",
        name: "Ambient Dreams",
        artist: "Demo Artist",
        duration: 180,
        genres: ["ambient", "electronic"],
        moods: ["calm", "peaceful"],
        instruments: ["synth", "pads"],
        tags: ["ambient", "electronic", "calm"],
      },
      {
        id: "demo-2",
        source: "jamendo",
        name: "Acoustic Morning",
        artist: "Demo Artist",
        duration: 210,
        genres: ["folk", "acoustic"],
        moods: ["uplifting", "warm"],
        instruments: ["guitar", "piano"],
        tags: ["folk", "acoustic", "uplifting"],
      },
      {
        id: "demo-3",
        source: "freesound",
        name: "Electronic Loop",
        duration: 120,
        genres: [],
        moods: [],
        instruments: [],
        tags: ["electronic", "loop", "synth"],
      }
    );
  }

  return NextResponse.json({ tracks: results });
}
