import { NextRequest, NextResponse } from "next/server";
import { azureServices } from "../../azure-catalog";

type ValidationRequest = {
  action?: "connect" | "disconnect";
  sourceId?: string;
  targetId?: string;
  request?: string;
  nodes?: string[];
  connections?: Array<{ from: string; to: string }>;
};

export async function POST(request: NextRequest) {
  const body = await request.json() as ValidationRequest;
  const source = azureServices.find((service) => service.id === body.sourceId);
  const target = azureServices.find((service) => service.id === body.targetId);
  if (!source || !target || !body.action) return NextResponse.json({ error: "A valid architecture change is required." }, { status: 400 });

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure OpenAI is not configured." }, { status: 503 });

  const context = {
    userGoal: body.request || "Not provided",
    change: `${body.action} ${source.name} -> ${target.name}`,
    remainingServices: (body.nodes || []).map((id) => azureServices.find((service) => service.id === id)?.name || id),
    remainingConnections: body.connections || [],
  };
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: 'Act as a pragmatic production architecture reviewer. Judge the exact manual connection or disconnection in context. Return JSON only: {"verdict":"good|warning|bad","title":"max 7 words","explanation":"2 concise, plain-English sentences explaining why","suggestion":"one short actionable improvement or empty string"}. Mark impossible or protocol-incompatible direct integrations bad; viable but risky designs warning; sensible direct flows good. Do not be alarmist and do not invent requirements.' },
          { role: "user", content: JSON.stringify(context) },
        ],
      }),
    });
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const result = JSON.parse(payload.choices?.[0]?.message?.content || "{}") as { verdict?: string; title?: string; explanation?: string; suggestion?: string };
    if (!response.ok || !["good", "warning", "bad"].includes(result.verdict || "") || !result.explanation) throw new Error("Invalid validation");
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "This architecture change could not be reviewed." }, { status: 502 });
  }
}
