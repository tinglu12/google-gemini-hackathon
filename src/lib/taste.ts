export interface TasteProfile {
  genres: string[];
  moods: string[];
  instruments: string[];
  tags: string[];
}

export interface MusicTrack {
  id: string;
  source: string;
  name: string;
  artist?: string;
  duration: number;
  genres: string[];
  moods: string[];
  instruments: string[];
  tags: string[];
  previewUrl?: string;
}

const STORAGE_FAVORITES = "music-favorites";
const STORAGE_PROFILE = "music-taste-profile";

export function getFavorites(): MusicTrack[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_FAVORITES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setFavorites(tracks: MusicTrack[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_FAVORITES, JSON.stringify(tracks));
}

export function addFavorite(track: MusicTrack) {
  const favs = getFavorites();
  if (favs.some((f) => f.id === track.id)) return;
  setFavorites([...favs, track]);
}

export function removeFavorite(trackId: string) {
  setFavorites(getFavorites().filter((f) => f.id !== trackId));
}

export function isFavorite(trackId: string): boolean {
  return getFavorites().some((f) => f.id === trackId);
}

export function buildTasteProfile(favorites: MusicTrack[]): TasteProfile {
  const genres: Record<string, number> = {};
  const moods: Record<string, number> = {};
  const instruments: Record<string, number> = {};
  const tags: Record<string, number> = {};

  for (const t of favorites) {
    for (const g of t.genres) {
      const k = g.toLowerCase().trim();
      if (k) genres[k] = (genres[k] ?? 0) + 1;
    }
    for (const m of t.moods) {
      const k = m.toLowerCase().trim();
      if (k) moods[k] = (moods[k] ?? 0) + 1;
    }
    for (const i of t.instruments) {
      const k = i.toLowerCase().trim();
      if (k) instruments[k] = (instruments[k] ?? 0) + 1;
    }
    for (const tag of t.tags) {
      const k = tag.toLowerCase().trim();
      if (k && k.length > 1) tags[k] = (tags[k] ?? 0) + 1;
    }
  }

  const top = (obj: Record<string, number>, n: number) =>
    Object.entries(obj)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k]) => k);

  return {
    genres: top(genres, 10),
    moods: top(moods, 10),
    instruments: top(instruments, 10),
    tags: top(tags, 15),
  };
}

export function getStoredProfile(): TasteProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_PROFILE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getTasteProfile(): TasteProfile {
  const stored = getStoredProfile();
  if (stored) return stored;
  const favs = getFavorites();
  const profile = buildTasteProfile(favs);
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
  }
  return profile;
}

export function updateStoredProfile(profile: TasteProfile) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_PROFILE, JSON.stringify(profile));
}
