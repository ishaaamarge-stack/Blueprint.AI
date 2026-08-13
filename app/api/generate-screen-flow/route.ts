import { NextRequest, NextResponse } from "next/server";

type Frame = { id: string; title: string; type: string; purpose: string; elements: string[]; primaryAction: string; transition: string };
type FlowConnection = { from: string; to: string; label: string; kind: "success" | "error" | "recovery" | "default" };
type FlowBlueprint = { screens: Frame[]; connections: FlowConnection[] };

const createFrames = (titles: string[], platform: string): Frame[] => titles.map((title, index) => {
  const isProblem = /error|invalid|denied|declined|expired|unavailable|empty|offline|timeout|failed/i.test(title);
  const isProgress = /processing|loading|sending/i.test(title);
  return {
    id: `frame-${index + 1}`,
    title,
    type: isProblem ? "Error state" : isProgress ? "Loading state" : platform === "mobile" ? "Mobile screen" : "Web page",
    purpose: isProblem ? `Explains the ${title.toLowerCase()} and gives the user a clear way to recover.` : isProgress ? `Keeps the user informed while ${title.toLowerCase()} completes.` : `Supports the ${title.toLowerCase()} step of the journey.`,
    elements: isProblem ? ["Clear issue message", "Helpful explanation", "Recovery action"] : ["Page title", "Required content", "Primary action"],
    primaryAction: isProblem ? "Resolve and continue" : "Continue",
    transition: isProblem ? "Returns to the step that needs attention" : "Moves the journey forward",
  };
});

const fallback = (_prompt: string, platform: string): FlowBlueprint => {
  const screens = createFrames(["Entry", "Main input", "Review", "Validation error", "Corrected input", "Review correction", "New idea", "Alternative input", "Alternative review", "Processing", "Success", "Service error", "Retry request", "Recovered success", "Correction success", "Alternative success"], platform);
  const connections: FlowConnection[] = [
    { from:"frame-1",to:"frame-2",label:"Start",kind:"default" },
    { from:"frame-2",to:"frame-3",label:"If valid",kind:"success" },
    { from:"frame-2",to:"frame-4",label:"If invalid",kind:"error" },
    { from:"frame-2",to:"frame-7",label:"New idea",kind:"default" },
    { from:"frame-4",to:"frame-5",label:"Fix input",kind:"recovery" },
    { from:"frame-5",to:"frame-6",label:"Submit",kind:"success" },
    { from:"frame-6",to:"frame-15",label:"Complete",kind:"success" },
    { from:"frame-7",to:"frame-8",label:"Explore",kind:"default" },
    { from:"frame-8",to:"frame-9",label:"Review",kind:"success" },
    { from:"frame-9",to:"frame-16",label:"Complete",kind:"success" },
    { from:"frame-3",to:"frame-10",label:"Confirm",kind:"default" },
    { from:"frame-10",to:"frame-11",label:"If yes",kind:"success" },
    { from:"frame-10",to:"frame-12",label:"If no",kind:"error" },
    { from:"frame-12",to:"frame-13",label:"Retry",kind:"recovery" },
    { from:"frame-13",to:"frame-14",label:"Recovered",kind:"success" },
  ];
  return { screens, connections };
};
export async function POST(request: NextRequest) {
  const body = await request.json() as { prompt?: string; platform?: "website" | "mobile" };
  const prompt = body.prompt?.trim(), platform = body.platform === "mobile" ? "mobile" : "website";
  if (!prompt) return NextResponse.json({ error: "Describe the user journey you want to map." }, { status: 400 });
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT, key = process.env.AZURE_OPENAI_API_KEY, deployment = process.env.AZURE_OPENAI_DEPLOYMENT, apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  const safeFallback = () => { const flow=fallback(prompt,platform); return NextResponse.json({ title: `${platform === "mobile" ? "Mobile app" : "Website"} user flow`, summary: "A complete happy path with validation, alternate outcomes, and recovery routes.", ...flow }); };
  if (!endpoint || !key || !deployment) return safeFallback();
  const system = `You are a senior product designer. Turn the request into a complete, implementation-ready user-flow decision tree for a ${platform}. Return only JSON: {"title":"short name","summary":"one sentence","screens":[{"id":"short-kebab-id","title":"screen name","type":"page, modal, tab, sheet, loading state, empty state, error state, success state, permission, or decision","purpose":"one sentence","elements":["3-6 visible UI elements"],"primaryAction":"exact CTA","transition":"short summary"}],"connections":[{"from":"screen-id","to":"screen-id","label":"explicit condition or action","kind":"success|error|recovery|default"}]}. Produce 8-18 screens. Make the happy path obvious from entry to completion, then add only relevant validation, permission, empty, alternate-idea, cancellation, unavailable, payment, offline, timeout, and service-error branches. A screen may connect to as many as four child screens when there are genuinely different outcomes. Every branch label must explain the condition before the user follows it: use labels such as If yes, If no, If valid, If invalid, Success, Error, Skip, Cancel, New idea, or a short explicit action. Never use vague labels such as Continue on two sibling branches. The graph MUST remain visually readable from left to right: exactly one root; every other screen has exactly one incoming connection; no merges, backward connections, cross-links, or cycles. For retry or correction, create a new forward recovery screen and continue that branch toward its own completion rather than linking back to an earlier screen. Every error branch must show what happens next. Use kind error for negative outcomes and recovery for correction or retry. Keep labels under three words. Use responsive pages for websites and native screens, sheets, tabs, and permissions for mobile. Never include services, APIs, databases, or frameworks. Avoid duplicate-purpose screens.`;
  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, { method: "POST", headers: { "Content-Type": "application/json", "api-key": key }, body: JSON.stringify({ temperature: .3, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: prompt }] }) });
    if (!response.ok) return safeFallback();
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const raw = payload.choices?.[0]?.message?.content?.replace(/^```json\s*/i, "").replace(/\s*```$/, "") ?? "";
    const result = JSON.parse(raw) as { title?: string; summary?: string; screens?: Frame[]; connections?: FlowConnection[] };
    const sourceFrames=(result.screens??[]).slice(0,18),idMap=new Map(sourceFrames.map((frame,index)=>[frame.id||`frame-${index+1}`,`frame-${index+1}`]));
    const screens = sourceFrames.map((frame, index) => ({ id: `frame-${index + 1}`, title: frame.title?.trim() || `Frame ${index + 1}`, type: frame.type?.trim() || (platform === "mobile" ? "Mobile screen" : "Web page"), purpose: frame.purpose?.trim() || "Supports this step of the journey.", elements: Array.isArray(frame.elements) ? frame.elements.filter(Boolean).slice(0, 6) : [], primaryAction: frame.primaryAction?.trim() || "Continue", transition: frame.transition?.trim() || "Moves to the next frame" }));
    if (screens.length < 2) return safeFallback();
    const validIds=new Set(screens.map(screen=>screen.id)),seen=new Set<string>();
    const connections=(result.connections??[]).map(connection=>({from:idMap.get(connection.from)||"",to:idMap.get(connection.to)||"",label:connection.label?.trim().slice(0,24)||"Continue",kind:(['success','error','recovery','default'].includes(connection.kind)?connection.kind:'default') as FlowConnection['kind']})).filter(connection=>{const signature=`${connection.from}|${connection.to}|${connection.label}`;if(!validIds.has(connection.from)||!validIds.has(connection.to)||connection.from===connection.to||seen.has(signature))return false;seen.add(signature);return true;}).slice(0,36);
    const usableConnections=connections.length?connections:screens.slice(1).map((screen,index)=>({from:screens[index].id,to:screen.id,label:"Continue",kind:"default" as const}));
    return NextResponse.json({ title: result.title || "Product screen flow", summary: result.summary || "A complete end-to-end journey with recovery paths.", screens, connections:usableConnections });
  } catch { return safeFallback(); }
}
