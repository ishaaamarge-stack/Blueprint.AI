import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const { question, flowRequest, stage, label, detail } = await request.json() as { question?: string; flowRequest?: string; stage?: string; label?: string; detail?: string };
  if (!question?.trim() || !stage || !label) return NextResponse.json({ error: "A question and implementation choice are required." }, { status: 400 });
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure OpenAI is not configured." }, { status: 503 });
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST", headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({ temperature: 0.25, messages: [
        { role: "system", content: "Explain implementation choices to a beginner in plain English. Answer the exact question in 2-4 short sentences. Relate the answer to the user's app and current choice. Avoid jargon; when jargon is unavoidable, define it immediately. Be honest about tradeoffs and do not recommend unrelated alternatives." },
        { role: "user", content: JSON.stringify({ app: flowRequest || "Not provided", implementationStage: stage, selectedChoice: label, context: detail || "", question: question.trim() }) },
      ] }),
    });
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const answer = payload.choices?.[0]?.message?.content?.trim();
    if (!response.ok || !answer) throw new Error("Invalid answer");
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "This question could not be answered. Please try again." }, { status: 502 });
  }
}
