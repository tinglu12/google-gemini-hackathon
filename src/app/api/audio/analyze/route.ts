import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const GEMINI_AUDIO_MODEL = "gemini-2.5-flash";

export async function POST(request: NextRequest) {
  const apiKey =
    process.env.NEXT_PUBLIC_GOOGLE_GENAI_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Google GenAI API key not configured" },
      { status: 500 },
    );
  }

  const body = await request.json();
  const { audioUrl } = body as { audioUrl: string };
  if (!audioUrl || typeof audioUrl !== "string") {
    return NextResponse.json(
      { error: "audioUrl is required" },
      { status: 400 },
    );
  }
  console.log("Audio URL:", audioUrl);

  try {
    const res = await fetch(audioUrl);
    if (!res.ok) {
      throw new Error(`Failed to fetch audio: ${res.status}`);
    }
    const arrayBuffer = await res.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length > 20 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Audio file too large (max 20MB)" },
        { status: 400 },
      );
    }
    const base64 = Buffer.from(bytes).toString("base64");
    const mimeType = res.headers.get("content-type") || "audio/mpeg";

    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Listen carefully to this music clip and analyze it for a text-to-music AI.

Return a JSON object with these exact keys (use empty string or 0 if unclear):
- "genre": string, e.g. "ambient", "electronic", "lo-fi hip hop", "acoustic folk"
- "mood": string, e.g. "calm", "melancholic", "uplifting", "dreamy", "energetic"
- "tempo": number, approximate BPM (e.g. 90, 120)
- "instruments": array of strings, e.g. ["synth pads", "drums", "piano", "guitar"]
- "prompt": string, 2-4 rich phrases (40-60 words) describing the full character for a music generator. Include production style, texture, distinctive elements.

Return ONLY valid JSON, no markdown or explanation.`;

    const response = await ai.models.generateContent({
      model: GEMINI_AUDIO_MODEL,
      contents: [
        {
          role: "user",
          parts: [{ inlineData: { data: base64, mimeType } }, { text: prompt }],
        },
      ],
    });

    const text =
      (response as { text?: string }).text?.trim() || "{}";
    let parsed: { genre?: string; mood?: string; tempo?: number; instruments?: string[]; prompt?: string } = {};
    try {
      const cleaned = text.replace(/```json?\s*/g, "").replace(/```\s*$/g, "").trim();
      parsed = JSON.parse(cleaned) as typeof parsed;
    } catch {
      parsed = { prompt: text };
    }
    const result = {
      prompt: parsed.prompt || text || "instrumental music",
      genre: parsed.genre || undefined,
      mood: parsed.mood || undefined,
      tempo: typeof parsed.tempo === "number" && parsed.tempo > 0 ? parsed.tempo : undefined,
      instruments: Array.isArray(parsed.instruments) ? parsed.instruments.filter(Boolean) : undefined,
    };
    console.log("Audio analyze response:", result);
    return NextResponse.json(result);
  } catch (e) {
    console.error("Audio analyze error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to analyze audio" },
      { status: 500 },
    );
  }
}
