import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { resolveNodeData, type NodeDataMap } from "@/lib/promptBuilder";
import type { TasteProfile } from "@/lib/taste";

export async function POST(request: NextRequest) {
  const apiKey = process.env.GOOGLE_GENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_GENAI_API_KEY not configured" },
      { status: 500 },
    );
  }

  const body = await request.json();
  const { nodeData, taste } = body as {
    nodeData: NodeDataMap;
    taste?: TasteProfile | null;
  };

  const resolved = resolveNodeData(nodeData);
  const baseParts: string[] = [];
  if (resolved.genre) baseParts.push(resolved.genre);
  if (resolved.mood) baseParts.push(resolved.mood);
  if (resolved.tempo) baseParts.push(`${resolved.tempo} BPM`);
  if (resolved.instruments?.length) {
    baseParts.push(`featuring ${resolved.instruments.join(", ")}`);
  }
  const base =
    baseParts.length > 0 ? baseParts.join(", ") : "instrumental music";

  const ai = new GoogleGenAI({ apiKey });
  const prompt = `You are an expert music prompt writer for Lyria, an AI music generator. Your job is to expand and enrich the user's parameters into a detailed, evocative prompt.

**User parameters:** ${base}
${taste && (taste.genres.length > 0 || taste.moods.length > 0) ? `**User's music taste:** genres ${taste.genres.join(", ")}, moods ${taste.moods.join(", ")}` : ""}

**Instructions:**
- Expand these parameters into a rich, specific prompt (2-4 phrases, 25-50 words)
- Add relevant details: texture (warm, crisp, lush), production style (sparse, layered), rhythm feel (driving, laid-back)
- Include concrete instruments and sounds when implied by the genre
- Use evocative terms Lyria understands: "synth pads", "lo-fi drums", "dreamy reverb", "punchy bass"
- Avoid vague words; be specific (e.g. "melancholic piano ballad" not just "sad music")
- Do NOT add preamble, quotes, or explanation
Return ONLY the prompt text.`;

  try {
    const res = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });
    const text = (res as { text?: string }).text?.trim() ?? base;
    console.log("Gemini refine response:", text);
    return NextResponse.json({ prompt: text });
  } catch (e) {
    console.error("Gemini refine error:", e);
    return NextResponse.json({ prompt: base });
  }
}
