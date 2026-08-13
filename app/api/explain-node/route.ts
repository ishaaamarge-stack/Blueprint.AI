import { NextRequest, NextResponse } from "next/server";
import { azureServices } from "../../azure-catalog";

export async function POST(request: NextRequest) {
  const body = await request.json() as { question?: string; flowRequest?: string; serviceId?: string; rationale?: string };
  const question = body.question?.trim();
  const service = azureServices.find((item) => item.id === body.serviceId);
  if (!question || !service) return NextResponse.json({ error: "Choose a service and ask a question." }, { status: 400 });

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure OpenAI is not configured on this server." }, { status: 500 });

  const context = `Customer request: ${body.flowRequest || "A product architecture flow"}\nSelected service: ${service.name}\nProvider: ${service.provider}\nGeneral capability: ${service.description}\nIts assigned flow role: ${body.rationale || "Not provided"}\nReceives: ${service.input}\nProvides: ${service.output}`;
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({ messages: [{ role: "system", content: "You are a cloud solution architect helping a non-technical customer understand one service within their requested flow. Give a direct, accurate, professional answer in 2-4 short sentences. Explain the selected service only in the context supplied. Do not invent services, pricing, guarantees, or configuration details. Use plain language and no markdown heading." }, { role: "user", content: `${context}\n\nQuestion: ${question}` }] }),
    });
    if (!response.ok) return NextResponse.json({ error: "Azure OpenAI could not answer this question." }, { status: response.status });
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const answer = payload.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error("Empty response");
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ error: "Unable to explain this service right now." }, { status: 502 });
  }
}
