import { NextRequest, NextResponse } from "next/server";
export const maxDuration = 60;
export async function POST(request: NextRequest) {
  const frame = await request.json() as { platform?: string; flowTitle?: string; title?: string; purpose?: string; elements?: string[]; primaryAction?: string };
  if (!frame.title) return NextResponse.json({ error: "A frame title is required." }, { status: 400 });
  const endpoint = process.env.AZURE_OPENAI_IMAGE_ENDPOINT, key = process.env.AZURE_OPENAI_IMAGE_API_KEY, deployment = process.env.AZURE_OPENAI_IMAGE_DEPLOYMENT, version = process.env.AZURE_OPENAI_IMAGE_API_VERSION ?? "preview";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure image generation is not configured." }, { status: 503 });
  const isMobile = frame.platform === "mobile";
  const format = isMobile ? "native mobile app screen on a 9:16 portrait canvas" : "responsive desktop website page on a 16:9 landscape canvas";
  const size = isMobile ? "720x1280" : "1280x720";
  const prompt = `Straight-on screenshot of a polished ${format} for "${frame.flowTitle}". Frame: "${frame.title}". Purpose: ${frame.purpose}. Visible UI: ${(frame.elements || []).join(", ")}. Primary CTA: "${frame.primaryAction}". Production-ready UX, accessible contrast, realistic concise UI copy, and a complete edge-to-edge interface composition. Use the available canvas for meaningful navigation, content, forms, tables, controls, and status feedback. Avoid oversized empty hero areas, blank colored panels, decorative green blocks, placeholder expanses, image-viewer overlays, expand icons, or unused space. No device mockup, hands, scenery, logos, or watermark.`;
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/v1/images/generations?api-version=${version}`, { method: "POST", headers: { "Content-Type": "application/json", "api-key": key }, body: JSON.stringify({ model: deployment, prompt, n: 1, size, quality: "low", output_format: "jpeg", output_compression: 82 }) });
    const result = await response.json() as { data?: Array<{ b64_json?: string; url?: string }>; error?: { message?: string } };
    if (!response.ok) return NextResponse.json({ error: result.error?.message || "Azure could not generate this frame." }, { status: response.status });
    const image = result.data?.[0]; if (!image?.b64_json && !image?.url) throw new Error();
    return NextResponse.json({ imageUrl: image.b64_json ? `data:image/jpeg;base64,${image.b64_json}` : image.url, aspectRatio: isMobile ? "9:16" : "16:9" });
  } catch { return NextResponse.json({ error: "The frame image could not be generated." }, { status: 502 }); }
}
