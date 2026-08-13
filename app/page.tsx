"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { addEdge, Background, Connection, Controls, Edge, Handle, MarkerType, Node, NodeProps, Position, ReactFlow, useEdgesState, useNodesState } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AzureServiceDefinition, azureServices } from "./azure-catalog";

type AzureNodeData = { serviceId: string; label: string; rationale: string; direction: "forward" | "reverse" };
type BuildNodeData = { kind: "build"; stage: "Language" | "Framework" | "Development environment" | "AI coding" | "Deployment"; label: string; detail: string; symbol: string; logoDevId?: string; prompts?: Array<{ title: string; prompt: string }>; direction: "forward" | "reverse" };
type ArchitectureEdgeData = { label?: string; manual?: boolean; verdict?: "checking" | "good" | "warning" | "bad" };
type FlowNode = Node<AzureNodeData | BuildNodeData>;
type FlowEdge = Edge<ArchitectureEdgeData>;
type BuildGuide = {
  languages: string[]; frameworks: string[]; developmentPlatform: string; aiIde: string; aiIdeReason: string;
  deploymentWorkflow: string[]; prompts: Array<{ title: string; prompt: string }>;
};
type ArchitectureApproach = {
  id: string;
  archetype: "fastest" | "production" | "cost-efficient";
  title: string; summary: string; bestFor: string; advantages: string[]; tradeoffs: string[]; approach: string;
  buildGuide?: BuildGuide;
  nodes: Array<{ serviceId: string; rationale: string }>;
  connections: Array<{ from: string; to: string; label?: string }>;
};
type ApproachResult = { kind: "approaches"; recommendedApproachId: string; approaches: ArchitectureApproach[] };
type ClarificationOption = { serviceId: string; name: string; provider: string; description: string };
type GenerationMode = "initial" | "regenerate" | "more";
type Clarification = { kind: "clarification"; question: string; options: ClarificationOption[]; request: string; originalRequest: string; purpose: "initial" | "change-backend"; mode: GenerationMode };
type ArchitectureReview = { action: "connect" | "disconnect"; verdict: "checking" | "good" | "warning" | "bad"; title: string; explanation: string; suggestion?: string; sourceName: string; targetName: string };

const storageKey = "azure-architecture-canvas-v6";
const logoDevKey = process.env.NEXT_PUBLIC_LOGO_DEV_KEY;
const optionLogoIds: Record<string, string> = { "platform-flutter": "flutter.dev", "ide-codex": "openai.com", "ide-antigravity": "antigravity.google", "ide-claude": "anthropic.com", "ide-cursor": "cursor.com" };

function ServiceIcon({ service, className = "service-icon" }: { service: AzureServiceDefinition; className?: string }) {
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => setLogoFailed(false), [service.id]);
  if (service.icon) return <img className={className} src={service.icon} alt="" aria-hidden="true" />;
  if (service.logoDevId && logoDevKey && !logoFailed) {
    const identifier = service.logoDevId.split("/").map(encodeURIComponent).join("/");
    return <img className={`${className} partner-logo`} src={`https://img.logo.dev/${identifier}?token=${logoDevKey}&size=128&format=png&theme=dark&retina=true&fallback=404`} alt="" aria-hidden="true" onError={() => setLogoFailed(true)} />;
  }
  return <span className={`${className} service-monogram`} style={{ color: service.color, borderColor: service.color }} aria-hidden="true">{service.symbol}</span>;
}

function AzureNode({ data, selected }: NodeProps<FlowNode>) {
  if ("kind" in data) return null;
  const service = azureServices.find((item) => item.id === data.serviceId);
  if (!service) return null;
  const openInfo = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent("azure-node-info", { detail: { serviceId: service.id, rationale: data.rationale } }));
  };
  return <div className={`azure-node ${selected ? "selected" : ""}`}>
    <Handle type="target" position={data.direction !== "reverse" ? Position.Left : Position.Right} className="node-handle" />
    <div className="node-symbol"><ServiceIcon service={service} /></div>
    <div><strong>{service.name}</strong><span>{service.provider === "Microsoft Azure" ? service.category : `${service.provider} · ${service.category}`}</span></div>
    <button className="node-info" type="button" aria-label={`Learn about ${service.name}`} onPointerDown={(event) => event.stopPropagation()} onClick={openInfo}>i</button>
    <Handle type="source" position={data.direction !== "reverse" ? Position.Right : Position.Left} className="node-handle" />
  </div>;
}

function BuildNode({ data, selected }: NodeProps<FlowNode>) {
  const buildData = data as BuildNodeData;
  const [logoFailed, setLogoFailed] = useState(false);
  const openInfo = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    window.dispatchEvent(new CustomEvent("build-node-info", { detail: buildData }));
  };
  return <div className={`build-node ${selected ? "selected" : ""}`}>
    <Handle type="target" position={buildData.direction !== "reverse" ? Position.Left : Position.Right} className="node-handle build-handle" isConnectable={false} />
    <div className="build-node-icon">{buildData.logoDevId && logoDevKey && !logoFailed ? <img src={`https://img.logo.dev/${buildData.logoDevId}?token=${logoDevKey}&size=96&format=png&theme=dark&retina=true&fallback=404`} alt="" aria-hidden="true" onError={() => setLogoFailed(true)} /> : buildData.symbol}</div>
    <div className="build-node-copy"><span>{buildData.stage}</span><strong>{buildData.label}</strong><small>{buildData.detail}</small></div>
    <button className="node-info" type="button" aria-label={`Learn about ${buildData.label}`} onPointerDown={(event) => event.stopPropagation()} onClick={openInfo}>i</button>
    <Handle type="source" position={buildData.direction !== "reverse" ? Position.Right : Position.Left} className="node-handle build-handle" isConnectable={false} />
  </div>;
}

const nodeTypes = { azure: AzureNode, build: BuildNode };
const reviewColors = { checking: "#58a6ff", good: "#55d98b", warning: "#f1b84b", bad: "#ef6a6a" };
const createEdge = (source: string, target: string, manual = false, verdict: ArchitectureEdgeData["verdict"] = manual ? "checking" : undefined): FlowEdge => {
  const color = manual && verdict ? reviewColors[verdict] : "#808891";
  return { id: `${source}-${target}-${manual ? "custom" : "generated"}`, source, target, type: "smoothstep", animated: true, data: { manual, verdict }, markerEnd: { type: MarkerType.ArrowClosed, color }, style: { stroke: color, strokeWidth: manual ? 2 : 1.5, strokeDasharray: manual ? "4 7" : "7 8" } };
};
const createBuildEdge = (source: string, target: string): FlowEdge => ({ id: `${source}-${target}-implementation`, source, target, type: "smoothstep", animated: true, markerEnd: { type: MarkerType.ArrowClosed, color: "#52c985" }, style: { stroke: "#52c985", strokeWidth: 1.7, strokeDasharray: "3 7" } });

function toFlow(flow: ArchitectureApproach) {
  const perRow = 4;
  const serviceNodes: FlowNode[] = flow.nodes.map((node, index) => {
    const row = Math.floor(index / perRow);
    const direction = row % 2 === 0 ? "forward" : "reverse";
    const offset = index % perRow;
    const column = direction === "forward" ? offset : perRow - 1 - offset;
    return {
    id: node.serviceId,
    type: "azure",
    position: { x: 115 + column * 295, y: 135 + row * 190 },
    data: { serviceId: node.serviceId, label: azureServices.find((service) => service.id === node.serviceId)?.name ?? node.serviceId, rationale: node.rationale, direction },
  };
  });
  const guide = flow.buildGuide;
  const logoFor = (value: string) => {
    const normalized = value.toLowerCase();
    if (normalized.includes("flutter") || normalized.includes("dart")) return "flutter.dev";
    if (normalized.includes("typescript")) return "typescriptlang.org";
    if (normalized.includes("javascript")) return "javascript.com";
    if (normalized.includes("react")) return "react.dev";
    if (normalized.includes("next")) return "nextjs.org";
    if (normalized.includes("angular")) return "angular.dev";
    if (normalized.includes("vue")) return "vuejs.org";
    if (normalized.includes("visual studio") || normalized.includes("vs code")) return "code.visualstudio.com";
    if (normalized.includes("firebase")) return "name/Firebase";
    if (normalized.includes("codex")) return "openai.com";
    if (normalized.includes("antigravity")) return "antigravity.google";
    if (normalized.includes("claude")) return "anthropic.com";
    if (normalized.includes("cursor")) return "cursor.com";
    return undefined;
  };
  const buildItems: Array<Omit<BuildNodeData, "kind" | "direction">> = guide ? [
    { stage: "Language", label: guide.languages.join(" + "), detail: "Application language", symbol: "</>", logoDevId: logoFor(guide.languages[0] || "") },
    { stage: "Framework", label: guide.frameworks[0] || "Application framework", detail: guide.frameworks.slice(1).join(" · ") || "Core application layer", symbol: "FW", logoDevId: logoFor(guide.frameworks[0] || "") },
    { stage: "Development environment", label: guide.developmentPlatform, detail: "Build and local testing", symbol: "DEV", logoDevId: logoFor(guide.developmentPlatform) },
    { stage: "AI coding", label: guide.aiIde, detail: guide.aiIdeReason, symbol: "AI", logoDevId: logoFor(guide.aiIde), prompts: guide.prompts },
    { stage: "Deployment", label: guide.deploymentWorkflow.at(-1) || "Production deployment", detail: `${guide.deploymentWorkflow.length} deployment steps`, symbol: "CI", logoDevId: "github.com" },
  ] : [];
  const buildNodes: FlowNode[] = buildItems.map((item, itemIndex) => {
    const index = serviceNodes.length + itemIndex;
    const row = Math.floor(index / perRow);
    const direction = row % 2 === 0 ? "forward" : "reverse";
    const offset = index % perRow;
    const column = direction === "forward" ? offset : perRow - 1 - offset;
    return { id: `build-${itemIndex}`, type: "build", position: { x: 115 + column * 295, y: 135 + row * 190 }, data: { ...item, kind: "build", direction } };
  });
  const nodes = [...serviceNodes, ...buildNodes];
  const ids = new Set(serviceNodes.map((node) => node.id));
  const connections = flow.connections?.length ? flow.connections : flow.nodes.slice(1).map((node, index) => ({ from: flow.nodes[index].serviceId, to: node.serviceId }));
  const serviceEdges = connections.filter((connection) => ids.has(connection.from) && ids.has(connection.to)).map((connection) => createEdge(connection.from, connection.to));
  const buildEdges = buildNodes.map((node, index) => index === 0 ? (serviceNodes.length ? createBuildEdge(serviceNodes.at(-1)!.id, node.id) : null) : createBuildEdge(buildNodes[index - 1].id, node.id)).filter((edge): edge is FlowEdge => Boolean(edge));
  return { nodes, edges: [...serviceEdges, ...buildEdges] };
}

export default function Home() {
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdge>([]);
  const [title, setTitle] = useState("Describe what you want to build");
  const [prompt, setPrompt] = useState("");
  const [flowRequest, setFlowRequest] = useState("");
  const [resolvedRequest, setResolvedRequest] = useState("");
  const [approach, setApproach] = useState("");
  const [approaches, setApproaches] = useState<ArchitectureApproach[]>([]);
  const [recommendedApproachId, setRecommendedApproachId] = useState("");
  const [selectedApproachId, setSelectedApproachId] = useState("");
  const [showComparison, setShowComparison] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [info, setInfo] = useState<{ service: AzureServiceDefinition; rationale: string } | null>(null);
  const [infoTab, setInfoTab] = useState<"know-more" | "why-use-this">("why-use-this");
  const [whyQuestion, setWhyQuestion] = useState("");
  const [whyAnswer, setWhyAnswer] = useState("");
  const [isExplaining, setIsExplaining] = useState(false);
  const [clarification, setClarification] = useState<Clarification | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [voiceLanguage, setVoiceLanguage] = useState("");
  const [architectureReview, setArchitectureReview] = useState<ArchitectureReview | null>(null);
  const [buildInfo, setBuildInfo] = useState<BuildNodeData | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState("");
  const [buildQuestion, setBuildQuestion] = useState("");
  const [buildAnswer, setBuildAnswer] = useState("");
  const [isAnsweringBuild, setIsAnsweringBuild] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as { title: string; flowRequest?: string; resolvedRequest?: string; approach?: string; approaches?: ArchitectureApproach[]; recommendedApproachId?: string; selectedApproachId?: string; nodes: FlowNode[]; edges: FlowEdge[] };
      if (parsed.approaches?.length) {
        setApproaches(parsed.approaches); setRecommendedApproachId(parsed.recommendedApproachId ?? ""); setSelectedApproachId(parsed.selectedApproachId ?? "");
        setNodes(parsed.nodes ?? []); setEdges(parsed.edges ?? []); setTitle(parsed.title || "Your architecture"); setFlowRequest(parsed.flowRequest ?? ""); setResolvedRequest(parsed.resolvedRequest ?? parsed.flowRequest ?? ""); setApproach(parsed.approach ?? ""); setShowComparison(!parsed.selectedApproachId);
      }
    } catch { localStorage.removeItem(storageKey); }
  }, [setEdges, setNodes]);

  useEffect(() => {
    const handleInfo = (event: Event) => {
      const detail = (event as CustomEvent<{ serviceId: string; rationale: string }>).detail;
      const service = azureServices.find((item) => item.id === detail.serviceId);
      if (service) { setInfo({ service, rationale: detail.rationale }); setInfoTab("why-use-this"); setWhyQuestion(""); setWhyAnswer(""); }
    };
    window.addEventListener("azure-node-info", handleInfo);
    return () => window.removeEventListener("azure-node-info", handleInfo);
  }, []);

  useEffect(() => {
    const handleBuildInfo = (event: Event) => { setBuildInfo((event as CustomEvent<BuildNodeData>).detail); setBuildQuestion(""); setBuildAnswer(""); };
    window.addEventListener("build-node-info", handleBuildInfo);
    return () => window.removeEventListener("build-node-info", handleBuildInfo);
  }, []);

  useEffect(() => {
    if (!approaches.length) return;
    const timer = window.setTimeout(() => { localStorage.setItem(storageKey, JSON.stringify({ title, flowRequest, resolvedRequest, approach, approaches, recommendedApproachId, selectedApproachId, nodes, edges })); setSaved(true); }, 350);
    return () => window.clearTimeout(timer);
  }, [title, flowRequest, resolvedRequest, approach, approaches, recommendedApproachId, selectedApproachId, nodes, edges]);

  const reviewArchitectureChange = async (action: "connect" | "disconnect", sourceId: string, targetId: string, currentEdges: FlowEdge[]) => {
    const source = azureServices.find((service) => service.id === sourceId);
    const target = azureServices.find((service) => service.id === targetId);
    if (!source || !target) return;
    setInfo(null);
    setArchitectureReview({ action, verdict: "checking", title: "Reviewing your change", explanation: "Blueprint AI is checking this decision against the complete product flow.", sourceName: source.name, targetName: target.name });
    try {
      const response = await fetch("/api/validate-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, sourceId, targetId, request: resolvedRequest || flowRequest, nodes: nodes.map((node) => node.id), connections: currentEdges.map((edge) => ({ from: edge.source, to: edge.target })) }),
      });
      const result = await response.json() as { verdict?: "good" | "warning" | "bad"; title?: string; explanation?: string; suggestion?: string; error?: string };
      if (!response.ok || !result.verdict || !result.explanation) throw new Error(result.error || "Unable to review this change.");
      setArchitectureReview({ action, verdict: result.verdict, title: result.title || "Architecture review", explanation: result.explanation, suggestion: result.suggestion, sourceName: source.name, targetName: target.name });
      if (action === "connect") {
        const color = reviewColors[result.verdict];
        setEdges((current) => current.map((edge) => edge.source === sourceId && edge.target === targetId && edge.data?.manual
          ? { ...edge, data: { ...edge.data, verdict: result.verdict }, markerEnd: { type: MarkerType.ArrowClosed, color }, style: { ...edge.style, stroke: color, strokeWidth: 2 } }
          : edge));
      }
    } catch (cause) {
      setArchitectureReview({ action, verdict: "bad", title: "Review unavailable", explanation: cause instanceof Error ? cause.message : "Blueprint AI could not review this change.", sourceName: source.name, targetName: target.name });
      if (action === "connect") setEdges((current) => current.map((edge) => edge.source === sourceId && edge.target === targetId && edge.data?.manual ? { ...edge, data: { ...edge.data, verdict: "bad" }, markerEnd: { type: MarkerType.ArrowClosed, color: reviewColors.bad }, style: { ...edge.style, stroke: reviewColors.bad } } : edge));
    }
  };

  const onConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) return;
    const edge = createEdge(connection.source, connection.target, true, "checking");
    const withoutDuplicate = edges.filter((item) => !(item.source === edge.source && item.target === edge.target));
    const next = addEdge(edge, withoutDuplicate);
    setEdges(next);
    void reviewArchitectureChange("connect", edge.source, edge.target, next);
  }, [edges, nodes, flowRequest, resolvedRequest, setEdges]);

  const onEdgesDelete = useCallback((deleted: FlowEdge[]) => {
    if (!deleted.length) return;
    const remaining = edges.filter((edge) => !deleted.some((item) => item.id === edge.id));
    const edge = deleted[0];
    void reviewArchitectureChange("disconnect", edge.source, edge.target, remaining);
  }, [edges, nodes, flowRequest, resolvedRequest]);

  const transcribeRecording = async (blob: Blob) => {
    setIsTranscribing(true); setError(""); setVoiceLanguage("");
    try {
      const form = new FormData();
      form.append("audio", blob, "blueprint-recording.webm");
      const response = await fetch("/api/transcribe", { method: "POST", body: form });
      const result = await response.json() as { transcript?: string; sourceLanguage?: string; error?: string };
      if (!response.ok || !result.transcript) throw new Error(result.error || "Unable to transcribe this recording.");
      setPrompt((current) => [current.trim(), result.transcript].filter(Boolean).join(" "));
      setVoiceLanguage(result.sourceLanguage && result.sourceLanguage !== "unknown" ? `Translated from ${result.sourceLanguage}` : "Voice translated to English");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Voice transcription failed."); }
    finally { setIsTranscribing(false); }
  };

  const stopRecording = () => {
    if (recordingTimerRef.current) window.clearTimeout(recordingTimerRef.current);
    if (recordingIntervalRef.current) window.clearInterval(recordingIntervalRef.current);
    recordingTimerRef.current = null;
    recordingIntervalRef.current = null;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };

  const toggleRecording = async () => {
    if (isRecording) { stopRecording(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setError("Voice recording is not supported in this browser."); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus") ? "audio/webm;codecs=opus" : "";
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        setIsRecording(false);
        const blob = new Blob(chunks, { type: (recorder.mimeType || "audio/webm").split(";")[0] });
        if (blob.size) void transcribeRecording(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecordingSeconds(0); setIsRecording(true); setError(""); setVoiceLanguage("Listening — speak in any supported language");
      recordingIntervalRef.current = window.setInterval(() => setRecordingSeconds((current) => Math.min(current + 1, 30)), 1_000);
      recordingTimerRef.current = window.setTimeout(stopRecording, 30_000);
    } catch { setError("Microphone permission is required for voice input."); setIsRecording(false); }
  };

  const refinePrompt = async () => {
    if (!prompt.trim() || isRefining) return;
    setIsRefining(true); setError("");
    try {
      const response = await fetch("/api/refine-prompt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const result = await response.json() as { refined?: string; error?: string };
      if (!response.ok || !result.refined) throw new Error(result.error || "Unable to refine this prompt.");
      setPrompt(result.refined);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to refine this prompt."); }
    finally { setIsRefining(false); }
  };

  const openApproach = (candidate: ArchitectureApproach) => {
    const next = toFlow(candidate);
    setNodes(next.nodes); setEdges(next.edges); setTitle(candidate.title); setApproach(candidate.approach);
    setSelectedApproachId(candidate.id); setShowComparison(false); setInfo(null); setBuildInfo(null); setArchitectureReview(null);
  };

  const requestFlow = async (request: string, originalRequest: string, mode: GenerationMode = "initial") => {
    setIsGenerating(true); setError(""); setSaved(false);
    try {
      const existingApproaches = approaches.map((item) => ({ title: item.title, summary: item.summary, services: item.nodes.map((node) => node.serviceId) }));
      const response = await fetch("/api/generate-flow", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: request, mode, existingApproaches }) });
      const result = await response.json() as (ApproachResult | Omit<Clarification, "request" | "originalRequest" | "purpose" | "mode">) & { error?: string };
      if (!response.ok || result.error) throw new Error(result.error ?? "Unable to generate architecture approaches.");
      if (result.kind === "clarification") {
        setClarification({ ...result, request, originalRequest, purpose: "initial", mode });
        return;
      }
      const nextApproaches = mode === "more" ? [...approaches, ...result.approaches] : result.approaches;
      setClarification(null); setApproaches(nextApproaches); setRecommendedApproachId(mode === "more" ? recommendedApproachId : result.recommendedApproachId);
      setSelectedApproachId(""); setNodes([]); setEdges([]); setTitle("Compare architecture approaches"); setApproach("");
      setFlowRequest(originalRequest); setResolvedRequest(request); setShowComparison(true); setPrompt("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to generate architecture approaches."); }
    finally { setIsGenerating(false); }
  };

  const generate = async (event: FormEvent) => {
    event.preventDefault();
    const request = prompt.trim();
    if (!request || isGenerating) return;
    await requestFlow(request, request, "initial");
  };

  const chooseProvider = async (option: ClarificationOption) => {
    if (!clarification || isGenerating) return;
    const originalRequest = clarification.originalRequest;
    const baseRequest = clarification.purpose === "change-backend"
      ? originalRequest.replace(/\b(supabase|firebase|azure container apps|container apps|app service|vercel)\b/gi, "backend")
      : clarification.request;
    const nextRequest = clarification.purpose === "change-backend"
      ? `${baseRequest}\nUse ${option.name} from ${option.provider} as the only backend platform.`
      : `${baseRequest}\nUse ${option.name} from ${option.provider} for this choice.`;
    setClarification(null);
    await requestFlow(nextRequest, originalRequest, clarification.mode);
  };

  const changeBackend = () => {
    const ids = ["supabase", "firebase", "container-apps"];
    const options = ids.map((id) => { const service = azureServices.find((item) => item.id === id)!; return { serviceId: id, name: service.name, provider: service.provider, description: service.description }; });
    setClarification({ kind: "clarification", question: "What do you want to use as the backend?", options, request: resolvedRequest || flowRequest, originalRequest: flowRequest, purpose: "change-backend", mode: "regenerate" });
  };

  const regenerate = async (mode: "regenerate" | "more") => {
    const baseRequest = resolvedRequest || flowRequest;
    if (!baseRequest || isGenerating) return;
    await requestFlow(baseRequest, flowRequest || baseRequest, mode);
  };

  const askWhy = async (event: FormEvent) => {
    event.preventDefault();
    if (!info || !whyQuestion.trim() || isExplaining) return;
    setIsExplaining(true); setWhyAnswer("");
    try {
      const response = await fetch("/api/explain-node", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: whyQuestion, flowRequest, serviceId: info.service.id, rationale: info.rationale }) });
      const result = await response.json() as { answer?: string; error?: string };
      if (!response.ok || !result.answer) throw new Error(result.error ?? "Unable to answer this question.");
      setWhyAnswer(result.answer);
    } catch (cause) { setWhyAnswer(cause instanceof Error ? cause.message : "Unable to answer this question."); }
    finally { setIsExplaining(false); }
  };

  const copyPrompt = async (title: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedPrompt(title);
    window.setTimeout(() => setCopiedPrompt(""), 1600);
  };

  const askAboutBuildChoice = async (event: FormEvent) => {
    event.preventDefault();
    if (!buildInfo || !buildQuestion.trim() || isAnsweringBuild) return;
    setIsAnsweringBuild(true); setBuildAnswer("");
    try {
      const response = await fetch("/api/explain-build", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: buildQuestion, flowRequest: resolvedRequest || flowRequest, stage: buildInfo.stage, label: buildInfo.label, detail: buildInfo.detail }) });
      const result = await response.json() as { answer?: string; error?: string };
      if (!response.ok || !result.answer) throw new Error(result.error || "Unable to answer this question.");
      setBuildAnswer(result.answer);
    } catch (cause) { setBuildAnswer(cause instanceof Error ? cause.message : "Unable to answer this question."); }
    finally { setIsAnsweringBuild(false); }
  };

  const clear = () => { stopRecording(); setNodes([]); setEdges([]); setApproaches([]); setRecommendedApproachId(""); setSelectedApproachId(""); setShowComparison(false); setTitle("Describe what you want to build"); setFlowRequest(""); setResolvedRequest(""); setApproach(""); setInfo(null); setBuildInfo(null); setArchitectureReview(null); setClarification(null); setError(""); setSaved(false); localStorage.removeItem(storageKey); };

  return <main className="architecture-shell">
    <section className="flow-area">
      <div className="topbar"><div><span className="eyebrow">AI-generated architecture</span><h1>{title}</h1></div><div className="topbar-actions"><button className="screen-flow-link" onClick={() => { window.location.href = "/screen-flow"; }}>Screen flow</button><button className="screen-flow-link" onClick={() => { window.location.href = "/api-advisor"; }}>API advisor</button>{approaches.length > 0 && <><span className="save-state">{saved ? "Saved locally" : "Saving..."}</span>{selectedApproachId && <button onClick={() => setShowComparison(true)}>Compare approaches</button>}<button onClick={changeBackend}>Change backend</button><button onClick={clear}>Clear flow</button></>}</div></div>
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onEdgesDelete={onEdgesDelete} onConnect={onConnect} deleteKeyCode={["Backspace", "Delete"]} defaultViewport={{ x: 46, y: 86, zoom: 1.25 }} defaultEdgeOptions={{ markerEnd: { type: MarkerType.ArrowClosed } }}>
        <Background color="#313131" gap={22} size={1} />
        <Controls showInteractive={false} />
      </ReactFlow>
      {selectedApproachId && !showComparison && <nav className="approach-switcher" aria-label="Architecture approaches">{approaches.map((item) => <button key={item.id} className={item.id === selectedApproachId ? "active" : ""} onClick={() => openApproach(item)}><span>{item.archetype.replace("-", " ")}</span>{item.title}</button>)}</nav>}
      {nodes.length > 0 && approach && <aside className="approach-comment"><span>Why this approach</span><p>{approach}</p></aside>}
      {!approaches.length && <div className="empty-state"><div className="empty-state-logo"><img src="/brand/blueprint-ai-logo.png" alt="Blueprint AI"/></div><h2>Turn an idea into a product flow</h2><p>Describe what you need. We will compare practical ways to build it and map how each one connects.</p></div>}
      {showComparison && approaches.length > 0 && <section className="comparison-panel" aria-label="Compare architecture approaches">
        <header><div><span className="eyebrow">Choose how you want to build</span><h2>Compare {approaches.length} architecture approaches</h2><p>Each plan optimizes for a different product goal. Open one to explore its connected flow.</p></div><button onClick={() => regenerate("more")} disabled={isGenerating}>Generate 3 more</button></header>
        <div className="approach-grid">{approaches.map((item) => <article key={item.id} className={item.id === recommendedApproachId ? "recommended" : ""}>
          <div className="approach-card-top"><span className={`archetype ${item.archetype}`}>{item.archetype.replace("-", " ")}</span>{item.id === recommendedApproachId && <b>Recommended</b>}</div>
          <h3>{item.title}</h3><p>{item.summary}</p>
          <div className="best-for"><span>Best for</span><strong>{item.bestFor}</strong></div>
          {item.buildGuide && <div className="card-toolchain"><span>{item.buildGuide.languages.join(" · ")}</span><strong>{item.buildGuide.aiIde}</strong></div>}
          <div className="service-chips">{item.nodes.map((node) => { const service = azureServices.find((entry) => entry.id === node.serviceId); return service ? <span key={node.serviceId}><ServiceIcon service={service} />{service.name}</span> : null; })}</div>
          <div className="tradeoff-columns"><div><span>Strengths</span>{item.advantages.map((value) => <small key={value}>+ {value}</small>)}</div><div><span>Tradeoffs</span>{item.tradeoffs.map((value) => <small key={value}>- {value}</small>)}</div></div>
          <button className="open-approach" onClick={() => openApproach(item)}>Open architecture <span>→</span></button>
        </article>)}</div>
        <footer><button onClick={() => regenerate("regenerate")} disabled={isGenerating}>Regenerate all approaches</button></footer>
      </section>}
      {error && <div className="generation-error" role="alert">{error}</div>}
      {clarification && <div className="choice-panel" role="dialog" aria-label="Choose an option"><span className="eyebrow">One choice before we build</span><h2>{clarification.question}</h2><div className="choice-options">{clarification.options.map((option) => { const service = azureServices.find((item) => item.id === option.serviceId); const logoId = optionLogoIds[option.serviceId]; return <button key={option.serviceId} onClick={() => chooseProvider(option)} disabled={isGenerating}>{service ? <ServiceIcon service={service} /> : logoId && logoDevKey ? <img className="service-icon option-logo" src={`https://img.logo.dev/${logoId}?token=${logoDevKey}&size=96&format=png&theme=dark&retina=true&fallback=monogram`} alt="" aria-hidden="true" /> : <span className="choice-symbol">{option.name.slice(0, 3).toUpperCase()}</span>}<span><strong>{option.name}</strong><small>{option.provider}</small></span><b>Choose</b></button>; })}</div><button className="cancel-choice" onClick={() => setClarification(null)}>Cancel</button></div>}
      {info && <div className="node-popover" role="dialog" aria-label={`${info.service.name} information`}><button className="close-popover" onClick={() => setInfo(null)} aria-label="Close service information">&times;</button><div className="details-title"><span><ServiceIcon service={info.service} /></span><h2>{info.service.name}</h2></div><div className="info-tabs"><button className={infoTab === "know-more" ? "active" : ""} onClick={() => setInfoTab("know-more")}>Know more</button><button className={infoTab === "why-use-this" ? "active" : ""} onClick={() => setInfoTab("why-use-this")}>Why use this</button></div>{infoTab === "know-more" ? <div className="info-content"><p>{info.service.description}</p><div><small>Receives</small><strong>{info.service.input}</strong></div><div><small>Provides</small><strong>{info.service.output}</strong></div></div> : <div className="info-content why-content"><small>Role in this flow</small><p>{info.rationale}</p><div><small>Customer outcome</small><strong>{info.service.output}</strong></div>{whyAnswer && <div className="why-answer">{whyAnswer}</div>}<form className="why-chat" onSubmit={askWhy}><input value={whyQuestion} onChange={(event) => setWhyQuestion(event.target.value)} placeholder="Ask about this choice" disabled={isExplaining} /><button type="submit" aria-label="Ask follow-up" disabled={isExplaining}>{isExplaining ? "..." : "&uarr;"}</button></form></div>}</div>}
      {architectureReview && <aside className={`architecture-review ${architectureReview.verdict}`} aria-live="polite">
        <button className="review-close" onClick={() => setArchitectureReview(null)} aria-label="Close architecture review">×</button>
        <span className="review-label">Blueprint AI review</span>
        <div className="review-route"><strong>{architectureReview.sourceName}</strong><i>{architectureReview.action === "connect" ? "→" : "×"}</i><strong>{architectureReview.targetName}</strong></div>
        <div className="review-verdict"><b>{architectureReview.verdict === "checking" ? "Checking" : architectureReview.verdict}</b><h2>{architectureReview.title}</h2></div>
        <p>{architectureReview.explanation}</p>
        {architectureReview.suggestion && <div className="review-suggestion"><span>Suggestion</span>{architectureReview.suggestion}</div>}
        <small>{architectureReview.action === "disconnect" ? "Connection removed" : "Custom connection shown with a review color"}</small>
      </aside>}
      {buildInfo && <div className="build-node-popover" role="dialog" aria-label={`${buildInfo.label} implementation details`}>
        <button className="close-popover" onClick={() => setBuildInfo(null)} aria-label="Close implementation details">×</button>
        <span className="eyebrow">{buildInfo.stage}</span><h2>{buildInfo.label}</h2><p>{buildInfo.detail}</p>
        {buildInfo.prompts?.length ? <div className="implementation-prompts"><span className="guide-label">Prompts for this AI IDE</span>{buildInfo.prompts.map((item) => <article key={item.title}><div><h3>{item.title}</h3><button onClick={() => copyPrompt(item.title, item.prompt)}>{copiedPrompt === item.title ? "Copied" : "Copy"}</button></div><p>{item.prompt}</p></article>)}</div> : <small>This choice is part of the generated implementation path.</small>}
        {buildAnswer && <div className="build-answer">{buildAnswer}</div>}
        <form className="build-chat" onSubmit={askAboutBuildChoice}><input value={buildQuestion} onChange={(event) => setBuildQuestion(event.target.value)} placeholder={`Ask about ${buildInfo.label}`} disabled={isAnsweringBuild} /><button type="submit" disabled={isAnsweringBuild || !buildQuestion.trim()} aria-label="Ask about this choice">{isAnsweringBuild ? <span className="loading-dot" /> : "↑"}</button></form>
      </div>}
      <div className={`composer-dock ${approaches.length ? "has-actions" : ""}`} onPointerDown={(event) => event.stopPropagation()}>
        <form className="composer" onSubmit={generate}>
          <button type="button" className={`voice-button ${isRecording ? "recording" : ""}`} onClick={toggleRecording} aria-label={isRecording ? "Stop recording" : "Speak your idea"} data-tooltip={isRecording ? "Stop recording" : "Speak in any language"} disabled={isTranscribing || isGenerating}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a4 4 0 0 0 4-4V6a4 4 0 0 0-8 0v5a4 4 0 0 0 4 4Z M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" /></svg></button>
          <input value={prompt} onChange={(event) => setPrompt(event.target.value)} aria-label="Describe a product architecture" placeholder="e.g. I need sign-up connected to my database" disabled={isGenerating} />
          <button type="button" className="refine-button" onClick={refinePrompt} aria-label="Refine prompt" data-tooltip="Refine into a production brief" disabled={!prompt.trim() || isRefining || isGenerating}>{isRefining ? <span className="loading-dot" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 4 5 5M13 6l5 5M4 20l10-10M5 4l.7 1.8L8 6.5l-2.3.7L5 9l-.7-1.8L2 6.5l2.3-.7L5 4ZM17.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" /></svg>}</button>
          <button type="submit" className="mic-button" aria-label="Generate architecture flow" disabled={isGenerating}>{isGenerating ? <span className="loading-dot" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 14-7-5 14-2.5-5.5L5 12Z" /></svg>}</button>
        </form>
        {(isRecording || isTranscribing || voiceLanguage) && <span className={`voice-status ${isRecording ? "recording" : ""}`}>{isRecording ? `Listening · 0:${String(recordingSeconds).padStart(2, "0")} / 0:30` : isTranscribing ? "Translating voice to English..." : voiceLanguage}</span>}
        {approaches.length > 0 && <div className="composer-actions">
          <button type="button" aria-label="Recreate options" data-tooltip="Recreate options" onClick={() => regenerate("regenerate")} disabled={isGenerating}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7" /></svg></button>
          <button type="button" aria-label="Explore a different approach" data-tooltip="Different approach" onClick={() => setShowComparison(true)} disabled={isGenerating}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3h5v5M4 20 20 4M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg></button>
        </div>}
      </div>
      {logoDevKey && <a className="logo-dev-attribution" href="https://logo.dev" target="_blank" rel="noopener">Logos provided by Logo.dev</a>}
    </section>
  </main>;
}
