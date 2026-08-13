import { NextRequest, NextResponse } from "next/server";

type ScreenRequest = { flowTitle?: string; platform?: string; title?: string; type?: string; purpose?: string; elements?: string[]; primaryAction?: string; transition?: string };

export async function POST(request: NextRequest) {
  const screen = await request.json() as ScreenRequest;
  if (!screen.title) return NextResponse.json({ error: "Choose a screen to explain." }, { status: 400 });

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT, key = process.env.AZURE_OPENAI_API_KEY, deployment = process.env.AZURE_OPENAI_DEPLOYMENT, apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  const fallback = `${screen.title} is the part of the ${screen.platform === "mobile" ? "app" : "website"} where the user ${screen.purpose?.toLowerCase() || "completes this step"}. They see ${(screen.elements || []).slice(0,3).join(", ").toLowerCase() || "the information and controls needed for this step"}. Their main action is ${screen.primaryAction?.toLowerCase() || "to continue"}. After that, ${screen.transition?.toLowerCase() || "the journey moves to the next step"}.`;
  if (!endpoint || !key || !deployment) return NextResponse.json({ explanation: fallback });

  const context = `Flow: ${screen.flowTitle || "Product journey"}\nPlatform: ${screen.platform || "website"}\nScreen: ${screen.title}\nType: ${screen.type || "screen"}\nPurpose: ${screen.purpose || "Not specified"}\nVisible content: ${(screen.elements || []).join(", ")}\nMain action: ${screen.primaryAction || "Continue"}\nNext: ${screen.transition || "Next step"}`;
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST", headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({ temperature: .2, messages: [
        { role: "system", content: "Explain one product screen to a non-technical person in 3-5 very short sentences. Say what it is, what the user sees, what they do, and what happens next. Use simple everyday English, no headings, bullets, jargon, implementation details, or invented behavior." },
        { role: "user", content: context },
      ] }),
    });
    if (!response.ok) return NextResponse.json({ explanation: fallback });
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    return NextResponse.json({ explanation: payload.choices?.[0]?.message?.content?.trim() || fallback });
  } catch { return NextResponse.json({ explanation: fallback }); }
}
