"use client";

import { GoogleGenAI, MusicGenerationMode } from "@google/genai";
import { resolveNodeData, type NodeDataMap } from "./promptBuilder";

const MODEL = "models/lyria-realtime-exp";

export interface LyriaConfig {
  prompt: string;
  nodeData: NodeDataMap;
}

export async function createLyriaSession(
  apiKey: string,
  config: LyriaConfig,
  callbacks: {
    onAudioChunk: (pcmData: Int16Array) => void;
    onError: (err: unknown) => void;
    onClose: () => void;
  },
) {
  console.log(
    "[Lyria] createLyriaSession called, prompt:",
    config.prompt ?? "(empty)",
  );
  const prompt = config.prompt?.trim() || "instrumental music";
  const effectiveConfig = { ...config, prompt };

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: "v1alpha" as const },
  });
  const session = await ai.live.music.connect({
    model: MODEL,
    callbacks: {
      onmessage: (msg) => {
        const chunk = msg.audioChunk;
        if (chunk?.data) {
          const binary = atob(chunk.data);
          const buf = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
          const int16 = new Int16Array(
            buf.buffer,
            buf.byteOffset,
            buf.length / 2,
          );
          callbacks.onAudioChunk(int16);
        }
      },
      onerror: (e) => callbacks.onError(e),
      onclose: () => callbacks.onClose(),
    },
  });

  await session.setWeightedPrompts({
    weightedPrompts: [{ text: prompt, weight: 1 }],
  });

  const resolved = resolveNodeData(effectiveConfig.nodeData);
  const bpm = resolved.tempo ?? 100;
  await session.setMusicGenerationConfig({
    musicGenerationConfig: {
      bpm: Math.min(200, Math.max(60, bpm)),
      density: 0.7,
      brightness: 0.5,
      guidance: 3,
      musicGenerationMode: MusicGenerationMode.VOCALIZATION,
    },
  });

  return session;
}
