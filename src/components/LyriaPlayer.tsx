"use client";

import { useRef, useEffect } from "react";
import { createLyriaSession } from "@/lib/lyria";
import { stopAll } from "@/lib/globalAudio";
import { useGenerationSession } from "@/contexts/GenerationSessionContext";
import type { LiveMusicSession } from "@google/genai";
import type { NodeDataMap } from "@/lib/promptBuilder";

const SAMPLE_RATE = 48000;
const CHANNELS = 2;
const GENERATE_DURATION_SEC = 30;

interface LyriaPlayerProps {
  generationRequest: { prompt: string; nodeData: NodeDataMap } | null;
  onRequestConsumed: () => void;
}

export function LyriaPlayer({
  generationRequest,
  onRequestConsumed,
}: LyriaPlayerProps) {
  const sessionRef = useRef<LiveMusicSession | null>(null);
  const pcmChunksRef = useRef<Int16Array[]>([]);
  const startTimeRef = useRef<number>(0);
  const finishedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sessionCtx = useGenerationSession();

  useEffect(() => {
    if (!generationRequest || !sessionCtx) return;
    stopAll();
    const { prompt, nodeData } = generationRequest;
    onRequestConsumed();

    const setBuffer = sessionCtx.setBuffer;
    const setGenerating = sessionCtx.setGenerating;
    const setError = sessionCtx.setError;

    const stopExisting = () => {
      const s = sessionRef.current;
      if (s) {
        try {
          s.stop();
          s.close();
        } catch {
          // ignore
        }
        sessionRef.current = null;
      }
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    stopExisting();
    pcmChunksRef.current = [];
    finishedRef.current = false;

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_GENAI_API_KEY;
    if (!apiKey) {
      setError("Add NEXT_PUBLIC_GOOGLE_GENAI_API_KEY to .env.local");
      return;
    }
    setError(null);
    setGenerating(true);

    const finishAndPlay = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const chunks = pcmChunksRef.current;
      let ctx = audioContextRef.current;
      if (!ctx) {
        ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
        audioContextRef.current = ctx;
      }
      if (chunks.length === 0) {
        setBuffer(null);
        setGenerating(false);
        return;
      }
      const totalSamples = chunks.reduce((sum, c) => sum + c.length / CHANNELS, 0);
      const buffer = ctx.createBuffer(CHANNELS, totalSamples, SAMPLE_RATE);
      const ch0 = buffer.getChannelData(0);
      const ch1 = buffer.getChannelData(1);
      let offset = 0;
      for (const pcm of chunks) {
        const samples = pcm.length / CHANNELS;
        for (let i = 0; i < samples; i++) {
          ch0[offset + i] = pcm[i * 2] / 32768;
          ch1[offset + i] = pcm[i * 2 + 1] / 32768;
        }
        offset += samples;
      }
      setBuffer(buffer, ctx);
      setGenerating(false);
      sessionCtx.play();
    };

    createLyriaSession(
      apiKey,
      { prompt, nodeData },
      {
        onAudioChunk: (pcm: Int16Array) => {
          pcmChunksRef.current.push(new Int16Array(pcm));
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          if (elapsed >= GENERATE_DURATION_SEC) {
            stopExisting();
            finishAndPlay();
          }
        },
        onError: (e) => setError(String(e)),
        onClose: () => {
          sessionRef.current = null;
          if (!finishedRef.current && pcmChunksRef.current.length > 0) {
            finishAndPlay();
          } else if (!finishedRef.current) {
            setBuffer(null);
            setGenerating(false);
          }
        },
      },
    )
      .then((session) => {
        sessionRef.current = session;
        startTimeRef.current = Date.now();
        session.play();
        timerRef.current = setTimeout(() => {
          stopExisting();
          finishAndPlay();
        }, GENERATE_DURATION_SEC * 1000);
      })
      .catch((e) => {
        setError(String(e));
        setBuffer(null);
        setGenerating(false);
      });

    return () => {
      stopExisting();
    };
  }, [generationRequest, onRequestConsumed, sessionCtx]);

  return null;
}
