import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) return NextResponse.json({ error: "Sarvam AI is not configured on this server." }, { status: 503 });

  try {
    const incoming = await request.formData();
    const audio = incoming.get("audio");
    if (!(audio instanceof File) || audio.size === 0) {
      return NextResponse.json({ error: "A recorded audio file is required." }, { status: 400 });
    }
    if (audio.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: "The recording is too large. Keep it under 30 seconds." }, { status: 413 });
    }

    const normalizedType = audio.type.split(";")[0].toLowerCase() || "audio/webm";
    const normalizedAudio = new File([await audio.arrayBuffer()], audio.name || "blueprint-recording.webm", { type: normalizedType });
    const form = new FormData();
    form.append("file", normalizedAudio, normalizedAudio.name);
    form.append("model", "saaras:v3");
    form.append("mode", "translate");
    form.append("language_code", "unknown");

    const response = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: { "api-subscription-key": key },
      body: form,
      signal: AbortSignal.timeout(45_000),
    });
    const payload = await response.json() as { transcript?: string; language_code?: string | null; error?: { message?: string } };
    if (!response.ok || !payload.transcript?.trim()) {
      return NextResponse.json({ error: payload.error?.message || "Sarvam AI could not understand this recording." }, { status: response.status || 502 });
    }
    return NextResponse.json({ transcript: payload.transcript.trim(), sourceLanguage: payload.language_code || "unknown" });
  } catch {
    return NextResponse.json({ error: "Voice transcription failed. Please try a shorter recording." }, { status: 502 });
  }
}
