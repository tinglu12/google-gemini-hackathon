"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react";

const SAMPLE_RATE = 48000;
const CHANNELS = 2;

interface GenerationSessionContextValue {
  hasSession: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  isGenerating: boolean;
  error: string | null;
  setBuffer: (buffer: AudioBuffer | null, audioContext?: AudioContext) => void;
  setPlaying: (playing: boolean) => void;
  setPaused: (paused: boolean) => void;
  setGenerating: (generating: boolean) => void;
  setError: (error: string | null) => void;
  pause: () => void;
  play: () => void;
}

const GenerationSessionContext = createContext<GenerationSessionContextValue | null>(null);

export function GenerationSessionProvider({ children }: { children: ReactNode }) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const pausedAtRef = useRef<number>(0);

  const [hasSession, setHasSession] = useState(false);
  const [isPlaying, setPlaying] = useState(false);
  const [isPaused, setPaused] = useState(false);
  const [isGenerating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopPlayback = useCallback(() => {
    const src = sourceRef.current;
    if (src) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
      sourceRef.current = null;
    }
  }, []);

  const setBuffer = useCallback((buffer: AudioBuffer | null, ctx?: AudioContext) => {
    stopPlayback();
    bufferRef.current = buffer;
    if (ctx) audioContextRef.current = ctx;
    setHasSession(!!buffer);
    setGenerating(false);
    if (!buffer) {
      setPlaying(false);
      setPaused(false);
      pausedAtRef.current = 0;
    }
  }, [stopPlayback]);

  const pause = useCallback(() => {
    const buf = bufferRef.current;
    if (!buf) return;
    stopPlayback();
    const ctx = audioContextRef.current;
    if (ctx) {
      pausedAtRef.current = ctx.currentTime - startTimeRef.current;
      pausedAtRef.current = Math.max(0, Math.min(pausedAtRef.current, buf.duration));
    }
    setPlaying(false);
    setPaused(true);
  }, [stopPlayback]);

  const play = useCallback(async () => {
    const buf = bufferRef.current;
    if (!buf) return;
    stopPlayback();
    let ctx = audioContextRef.current;
    if (!ctx) {
      ctx = new AudioContext({ sampleRate: SAMPLE_RATE });
      audioContextRef.current = ctx;
    }
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    const source = ctx.createBufferSource();
    source.buffer = buf;
    source.connect(ctx.destination);
    const offset = pausedAtRef.current;
    source.start(0, offset);
    startTimeRef.current = ctx.currentTime - offset;
    source.onended = () => {
      sourceRef.current = null;
      pausedAtRef.current = 0;
      setPlaying(false);
      setPaused(false);
    };
    sourceRef.current = source;
    setPlaying(true);
    setPaused(false);
  }, [stopPlayback]);

  const value: GenerationSessionContextValue = {
    hasSession,
    isPlaying,
    isPaused,
    isGenerating,
    error,
    setBuffer,
    setPlaying,
    setPaused,
    setGenerating,
    setError,
    pause,
    play,
  };

  return (
    <GenerationSessionContext.Provider value={value}>
      {children}
    </GenerationSessionContext.Provider>
  );
}

export function useGenerationSession() {
  return useContext(GenerationSessionContext);
}
