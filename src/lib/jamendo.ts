const JAMENDO_BASE = "https://api.jamendo.com/v3.0";

export interface JamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  album_name: string;
  album_id: string;
  musicinfo?: {
    genre?: { id: string; name: string }[];
    moods?: { id: string; name: string }[];
    instruments?: { id: string; name: string }[];
  };
  audio?: string;
  audiodownload?: string;
  license_ccurl?: string;
}

export interface JamendoSearchParams {
  search?: string;
  limit?: number;
  offset?: number;
  tags?: string;
}

export async function searchJamendoTracks(
  clientId: string,
  params: JamendoSearchParams = {}
): Promise<JamendoTrack[]> {
  const { search = "", limit = 20, offset = 0, tags } = params;
  const url = new URL(`${JAMENDO_BASE}/tracks/`);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("offset", String(offset));
  url.searchParams.set("include", "musicinfo");
  if (search) url.searchParams.set("namesearch", search);
  if (tags) url.searchParams.set("tags", tags);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Jamendo API error: ${res.status}`);
  const data = (await res.json()) as { results?: JamendoTrack[] };
  return data.results ?? [];
}
