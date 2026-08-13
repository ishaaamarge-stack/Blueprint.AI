import { NextRequest, NextResponse } from "next/server";
import { azureServices } from "../../azure-catalog";

type GeneratedNode = { serviceId: string; rationale: string };
type BuildGuide = {
  languages: string[];
  frameworks: string[];
  developmentPlatform: string;
  aiIde: string;
  aiIdeReason: string;
  deploymentWorkflow: string[];
  prompts: Array<{ title: string; prompt: string }>;
};
type ArchitectureApproach = {
  id?: string;
  archetype: "fastest" | "production" | "cost-efficient";
  title: string;
  summary: string;
  bestFor: string;
  advantages: string[];
  tradeoffs: string[];
  approach: string;
  buildGuide: BuildGuide;
  nodes: GeneratedNode[];
  connections: Array<{ from: string; to: string; label?: string }>;
};
type ModelResult = { recommendedIndex?: number; approaches: ArchitectureApproach[] };
type GenerationMode = "initial" | "regenerate" | "more";
type ChoiceGroup = { trigger: RegExp; selected: RegExp; question: string; options: string[] };
const choiceGroups: ChoiceGroup[] = [
  { trigger: /\bbackend\b/i, selected: /\b(supabase|firebase|container apps|app service|vercel)\b/i, question: "What do you want to use as the backend?", options: ["supabase", "firebase", "container-apps"] },
  { trigger: /\b(auth|authentication|sign[ -]?in|sign[ -]?up|login)\b/i, selected: /\b(entra|clerk|supabase|firebase)\b/i, question: "Which authentication provider do you want?", options: ["entra-external-id", "clerk", "supabase", "firebase"] },
  { trigger: /\b(database|db|data store)\b/i, selected: /\b(cosmos|azure sql|postgresql|supabase|firebase|firestore|mongodb)\b/i, question: "Which database do you want to use?", options: ["supabase", "firebase", "cosmos-db", "azure-sql", "mongodb-atlas"] },
  { trigger: /\b(voice|speech|text.to.speech|transcription)\b/i, selected: /\b(sarvam|elevenlabs|azure ai speech)\b/i, question: "Which voice platform do you want?", options: ["sarvam-ai", "elevenlabs", "speech"] },
  { trigger: /\b(realtime chat|real-time chat|messaging|chat api)\b/i, selected: /\b(getstream|stream chat|signalr)\b/i, question: "Which realtime messaging platform do you want?", options: ["getstream", "signalr"] },
];
const availableServices = azureServices.map(({ id, name, provider, category, description }) => ({ id, name, provider, category, description }));
const archetypes: ArchitectureApproach["archetype"][] = ["fastest", "production", "cost-efficient"];

function parseJson(content: string) {
  const clean = content.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "").trim();
  return JSON.parse(clean) as ModelResult;
}

function conciseList(value: unknown, fallback: string) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).slice(0, 3) : [fallback];
}
export async function POST(request: NextRequest) {
  const body = await request.json() as { prompt?: string; mode?: GenerationMode; existingApproaches?: Array<{ title?: string; summary?: string; services?: string[] }> };
  const prompt = body.prompt?.trim();
  const mode = body.mode ?? "initial";
  if (!prompt) return NextResponse.json({ error: "Describe the architecture you want to build." }, { status: 400 });

  const hasPlatformChoice = /\b(flutter|native (?:mobile )?app|ios app|android app|website|web app|browser extension|chrome extension)\b/i.test(prompt);
  if (!hasPlatformChoice) {
    return NextResponse.json({
      kind: "clarification",
      question: "What kind of product do you want to build?",
      options: [
        { serviceId: "platform-web", name: "Website / Web App", provider: "Web platform", description: "A responsive application that runs in the browser." },
        { serviceId: "platform-flutter", name: "Native Flutter App", provider: "iOS and Android", description: "A mobile application built with Flutter for both app stores." },
      ],
    });
  }

  const hasAiCodingPlatform = /\b(codex|antigravity|claude|cursor)\b/i.test(prompt);
  if (!hasAiCodingPlatform) {
    return NextResponse.json({
      kind: "clarification",
      question: "Which AI coding platform are you using?",
      options: [
        { serviceId: "ide-codex", name: "Codex", provider: "OpenAI", description: "Agentic coding with repository-aware implementation and verification." },
        { serviceId: "ide-antigravity", name: "Antigravity", provider: "Google", description: "An agent-first IDE with editor, terminal, and browser workflows." },
        { serviceId: "ide-claude", name: "Claude", provider: "Anthropic", description: "Context-rich coding assistance for planning and implementation." },
        { serviceId: "ide-cursor", name: "Cursor", provider: "Anysphere", description: "An AI-first code editor with inline and agent workflows." },
      ],
    });
  }

  const clarification = choiceGroups.find((group) => group.trigger.test(prompt) && !group.selected.test(prompt));
  if (clarification) {
    return NextResponse.json({ kind: "clarification", question: clarification.question, options: clarification.options.map((id) => { const service = azureServices.find((item) => item.id === id)!; return { serviceId: id, name: service.name, provider: service.provider, description: service.description }; }) });
  }

  const endpoint = process.env.AZURE_OPENAI_ENDPOINT;
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT;
  const apiVersion = process.env.AZURE_OPENAI_API_VERSION ?? "2024-10-21";
  if (!endpoint || !key || !deployment) return NextResponse.json({ error: "Azure OpenAI is not configured on this server." }, { status: 500 });

  const exclusions = mode === "more" && body.existingApproaches?.length
    ? `Do not repeat these existing solutions: ${JSON.stringify(body.existingApproaches.slice(-9))}`
    : "";
  const systemPrompt = `You are a senior product architect. Create exactly three genuinely different, practical architectures for the customer's requested app or website. The three archetypes must be: fastest (fewest moving parts and fastest delivery), production (strong reliability and scale), and cost-efficient (low operating cost and maintenance). Differences must be architectural, not cosmetic renaming.

Return only valid JSON: {"recommendedIndex":0,"approaches":[{"archetype":"fastest|production|cost-efficient","title":"short name","summary":"one concise sentence","bestFor":"short phrase","advantages":["up to 3 short items"],"tradeoffs":["up to 3 honest short items"],"approach":"two concise sentences explaining why this fits the request","buildGuide":{"languages":["exact languages"],"frameworks":["exact frameworks and key libraries"],"developmentPlatform":"recommended local IDE and supporting platform","aiIde":"one best AI coding IDE or assistant","aiIdeReason":"one request-specific sentence","deploymentWorkflow":["3-5 ordered concise steps"],"prompts":[{"title":"Foundation","prompt":"copy-ready implementation prompt"},{"title":"Core workflow","prompt":"copy-ready implementation prompt"},{"title":"Production hardening","prompt":"copy-ready implementation prompt"}]},"nodes":[{"serviceId":"catalog id","rationale":"one request-specific sentence"}],"connections":[{"from":"catalog id","to":"catalog id"}]}]}.

Rules: Choose only services that solve requested capabilities or are necessary for that archetype to function. Never add Microsoft Foundry unless AI, LLMs, agents, or intelligent chat is requested. A named provider is a strong preference: use it where sensible, but one candidate may choose a better alternative only if its summary or tradeoff clearly explains why. Do not combine competing services for the same role. Use 1-8 nodes per candidate. Every node must be part of one clear user-journey chain, with connections linking each consecutive node; no disconnected nodes. Keep claims qualitative, never invent exact prices or delivery dates. Select recommendedIndex based on the request, not always the same archetype. The buildGuide is mandatory even for a one-service architecture. Recommend one coherent production stack, not a list of alternatives. aiIde MUST be exactly the AI coding platform explicitly selected by the user: Codex, Antigravity, Claude, or Cursor. Tailor all copy-ready prompts to that selected tool. Each prompt must be 80-160 words, self-contained, specific to this exact app and stack, define boundaries and acceptance criteria, and instruct the coding AI to ask before destructive changes. ${exclusions}

Catalog: ${JSON.stringify(availableServices)}`;

  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-key": key },
      body: JSON.stringify({ temperature: 0.75, response_format: { type: "json_object" }, messages: [{ role: "system", content: systemPrompt }, { role: "user", content: prompt }] }),
    });
    if (!response.ok) return NextResponse.json({ error: "Azure OpenAI could not generate architecture approaches." }, { status: response.status });

    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const generated = parseJson(payload.choices?.[0]?.message?.content ?? "");
    const validIds = new Set(azureServices.map((service) => service.id));
    const asksForAi = /\b(ai|artificial intelligence|openai|foundry|llm|agent|copilot)\b/i.test(prompt);
    const approaches = (generated.approaches ?? []).slice(0, 3).map((candidate, index) => {
      const nodes = (candidate.nodes ?? []).filter((node, nodeIndex, list) => validIds.has(node.serviceId) && (node.serviceId !== "foundry" || asksForAi) && list.findIndex((item) => item.serviceId === node.serviceId) === nodeIndex).slice(0, 8);
      const connections = nodes.slice(1).map((node, nodeIndex) => ({ from: nodes[nodeIndex].serviceId, to: node.serviceId }));
      const archetype = archetypes.includes(candidate.archetype) ? candidate.archetype : archetypes[index];
      return {
        id: `${Date.now()}-${index}-${archetype}`,
        archetype,
        title: candidate.title?.trim() || `${archetype} approach`,
        summary: candidate.summary?.trim() || candidate.approach?.trim() || "A focused architecture for this request.",
        bestFor: candidate.bestFor?.trim() || "Teams prioritizing this architecture style",
        advantages: conciseList(candidate.advantages, "Focused on the requested outcome"),
        tradeoffs: conciseList(candidate.tradeoffs, "May need refinement as requirements grow"),
        approach: candidate.approach?.trim() || candidate.summary?.trim() || "This approach connects only the services needed for the requested flow.",
        buildGuide: {
          languages: conciseList(candidate.buildGuide?.languages, "TypeScript"),
          frameworks: conciseList(candidate.buildGuide?.frameworks, "Provider-supported application framework"),
          developmentPlatform: candidate.buildGuide?.developmentPlatform?.trim() || "Visual Studio Code with local emulators and Git",
          aiIde: ["Codex", "Antigravity", "Claude", "Cursor"].find((tool) => candidate.buildGuide?.aiIde?.toLowerCase().includes(tool.toLowerCase())) || "Codex",
          aiIdeReason: candidate.buildGuide?.aiIdeReason?.trim() || "It supports implementation and review inside a standard Git workflow.",
          deploymentWorkflow: conciseList(candidate.buildGuide?.deploymentWorkflow, "Build, test, and deploy through a protected CI/CD pipeline"),
          prompts: Array.isArray(candidate.buildGuide?.prompts) ? candidate.buildGuide.prompts.filter((item) => item?.title?.trim() && item?.prompt?.trim()).slice(0, 3) : [],
        },
        nodes,
        connections,
      };
    }).filter((candidate) => candidate.nodes.length > 0);

    if (!approaches.length) throw new Error("No usable approaches");
    const recommendedIndex = Math.min(Math.max(generated.recommendedIndex ?? 0, 0), approaches.length - 1);
    return NextResponse.json({ kind: "approaches", recommendedApproachId: approaches[recommendedIndex].id, approaches });
  } catch {
    return NextResponse.json({ error: "The generated approaches were not in a usable format. Please try again." }, { status: 502 });
  }
}
