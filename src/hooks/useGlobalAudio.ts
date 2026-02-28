"use client";

import { useState, useEffect, useCallback } from "react";
import { toggleTrack, getPlayingId, subscribe } from "@/lib/globalAudio";

export function useGlobalAudio() {
  const [playingId, setPlayingId] = useState<string | null>(() => getPlayingId());

  useEffect(() => {
    return subscribe(() => setPlayingId(getPlayingId()));
  }, []);

  const handleTogglePlay = useCallback(
    (trackId: string, previewUrl: string | undefined) => {
      if (!previewUrl) return;
      toggleTrack(trackId, previewUrl);
    },
    []
  );

  return { playingId, handleTogglePlay };
}
