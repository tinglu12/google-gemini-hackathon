/**
 * Global audio singleton - ensures only one track plays at a time across the app.
 * Uses module-level refs to avoid stale closure issues with pause.
 */

let currentAudio: HTMLAudioElement | null = null;
let currentPlayingId: string | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

export function stopAll() {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  currentPlayingId = null;
  notify();
}

export function playTrack(trackId: string, previewUrl: string) {
  stopAll();
  const a = new Audio(previewUrl);
  a.play().catch(() => {});
  a.onended = () => {
    currentAudio = null;
    currentPlayingId = null;
    notify();
  };
  a.onerror = () => {
    currentAudio = null;
    currentPlayingId = null;
    notify();
  };
  currentAudio = a;
  currentPlayingId = trackId;
  notify();
}

export function toggleTrack(trackId: string, previewUrl: string): boolean {
  if (currentPlayingId === trackId && currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
    currentPlayingId = null;
    notify();
    return true;
  }
  playTrack(trackId, previewUrl);
  return false;
}

export function isPlaying(trackId: string): boolean {
  return currentPlayingId === trackId;
}

export function getPlayingId(): string | null {
  return currentPlayingId;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
