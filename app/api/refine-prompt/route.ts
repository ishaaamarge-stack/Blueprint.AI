import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const { prompt, context } = await request.json() as { prompt?: string; context?: "architecture" | "screen-flow" };
  if (!prompt?.trim()) return NextResponse.json({ error: "Enter a prompt to refine." }, { status: 400 });

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure OpenAI is not configured." }, { status: 503 });

  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({
        temperature: 0.25,
        messages: [
          { role: "system", content: context === "screen-flow" ? "Rewrite the user's rough idea into one production-quality product screen-flow brief. Preserve their intent. Clarify the target user, entry point, happy path, essential decisions, validation, loading, empty, failure, recovery, and completion states. Describe what journey to map without prescribing cloud services, APIs, databases, frameworks, or visual styling. Return only the refined request in clear English, 60-120 words, with no heading or bullets." : "Rewrite the user's rough app or website idea into one production-quality architecture request. Preserve their intent and named providers. Add only sensible missing architecture concerns as explicit requirements: users, core workflow, authentication, data, integrations, scale, reliability, security, observability, and constraints. Do not choose services the user did not choose. Return only the refined request in clear English, 70-140 words, no heading or bullets." },
          { role: "user", content: prompt.trim() },
        ],
      }),
    });
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const refined = payload.choices?.[0]?.message?.content?.trim();
    if (!response.ok || !refined) throw new Error("Invalid refinement");
    return NextResponse.json({ refined });
  } catch {
    return NextResponse.json({ error: "The prompt could not be refined. Please try again." }, { status: 502 });
  }
}
