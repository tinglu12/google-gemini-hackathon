const FREESOUND_BASE = "https://freesound.org/apiv2";

export interface FreesoundSound {
  id: number;
  name: string;
  tags: string[];
  description?: string;
  duration: number;
  username: string;
  license: string;
  previews?: {
    "preview-hq-mp3"?: string;
    "preview-lq-mp3"?: string;
  };
  analysis?: {
    rhythm?: { bpm?: number };
  };
}

export interface FreesoundSearchParams {
  query?: string;
  filter?: string;
  page?: number;
  page_size?: number;
}

export async function searchFreesound(
  apiKey: string,
  params: FreesoundSearchParams = {}
): Promise<FreesoundSound[]> {
  const { query = "music", filter = "", page = 1, page_size = 20 } = params;
  const url = new URL(`${FREESOUND_BASE}/search/text/`);
  url.searchParams.set("token", apiKey);
  url.searchParams.set("query", query);
  url.searchParams.set("fields", "id,name,tags,duration,username,license,previews");
  url.searchParams.set("page", String(page));
  url.searchParams.set("page_size", String(Math.min(page_size, 30)));
  if (filter) url.searchParams.set("filter", filter);

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Freesound API error: ${res.status}`);
  const data = (await res.json()) as { results?: FreesoundSound[] };
  return data.results ?? [];
}
