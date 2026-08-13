export type AzureCategory = "Identity" | "Compute" | "Web" | "API" | "Backend" | "Data" | "Storage" | "AI" | "Voice" | "Maps" | "Payments" | "Communication" | "Integration" | "Messaging" | "Analytics" | "Networking" | "Security" | "Management" | "DevOps" | "IoT" | "Monitoring";

export type AzureServiceDefinition = {
  id: string;
  name: string;
  provider: string;
  category: AzureCategory;
  symbol: string;
  color?: string;
  icon?: string;
  logoDevId?: string;
  description: string;
  input: string;
  output: string;
  next: string[];
  status?: "Preview" | "Retiring";
  docs: string;
};

const docs = "https://learn.microsoft.com/azure";

type ServiceRow = [string, string, AzureCategory, string, string, string, string, string[], string];

const azureCoreServices: AzureServiceDefinition[] = ([
  ["entra-external-id", "Microsoft Entra External ID", "Identity", "ID", "Customer sign-up, sign-in, and identity protection.", "Customer credentials", "Secure identity tokens", ["API Management", "App Service"], docs],
  ["entra-id", "Microsoft Entra ID", "Identity", "ID", "Workforce identity and access management.", "Employee identity", "Access tokens", ["Key Vault", "App Service"], docs],
  ["app-service", "Azure App Service", "Web", "WA", "Managed web apps and APIs without managing servers.", "HTTPS requests", "Web pages and API responses", ["Azure Functions", "Azure SQL Database", "Cosmos DB"], docs],
  ["static-web-apps", "Azure Static Web Apps", "Web", "SW", "Global hosting for modern front-end applications.", "Web assets", "Fast web experience", ["Azure Functions", "Entra External ID"], docs],
  ["container-apps", "Azure Container Apps", "Compute", "CA", "Run containerized APIs and background services with autoscaling.", "HTTP or event workload", "Container response", ["Service Bus", "Cosmos DB"], docs],
  ["aks", "Azure Kubernetes Service", "Compute", "AK", "Managed Kubernetes for complex container platforms.", "Container workloads", "Running services", ["Azure Container Registry", "Application Insights"], docs],
  ["functions", "Azure Functions", "Compute", "FN", "Event-driven code for short API and automation tasks.", "HTTP request or event", "Processed event", ["Service Bus", "Blob Storage", "Cosmos DB"], docs],
  ["virtual-machines", "Azure Virtual Machines", "Compute", "VM", "Flexible cloud servers for workloads needing OS control.", "Application workload", "Hosted application", ["Azure Load Balancer", "Azure Monitor"], docs],
  ["api-management", "Azure API Management", "API", "AP", "Securely publish, govern, and observe APIs in one place.", "API request", "Protected API request", ["Azure Functions", "App Service", "Container Apps"], docs],
  ["front-door", "Azure Front Door", "Networking", "FD", "Global entry point with acceleration and web protection.", "Internet request", "Routed request", ["App Service", "Static Web Apps", "API Management"], docs],
  ["application-gateway", "Application Gateway", "Networking", "GW", "Regional web traffic routing and web application firewall.", "Web traffic", "Load-balanced request", ["App Service", "Virtual Machines"], docs],
  ["virtual-network", "Azure Virtual Network", "Networking", "VN", "Private network boundary for Azure resources.", "Private traffic", "Isolated network path", ["Private Link", "Azure Firewall"], docs],
  ["private-link", "Azure Private Link", "Networking", "PL", "Private access to Azure services over your virtual network.", "Private request", "Private service connection", ["Key Vault", "Azure SQL Database"], docs],
  ["firewall", "Azure Firewall", "Security", "FW", "Managed network firewall for controlled outbound and inbound traffic.", "Network traffic", "Allowed traffic", ["Virtual Network", "Microsoft Sentinel"], docs],
  ["cosmos-db", "Azure Cosmos DB", "Data", "DB", "Globally distributed NoSQL database for responsive apps.", "Application records", "Low-latency data", ["Azure Functions", "Azure AI Search"], docs],
  ["azure-sql", "Azure SQL Database", "Data", "SQL", "Managed relational database for structured application data.", "Relational records", "Reliable queries", ["Power BI", "Azure Functions"], docs],
  ["postgresql", "Azure Database for PostgreSQL", "Data", "PG", "Managed PostgreSQL for open-source application stacks.", "Relational records", "SQL queries", ["App Service", "Container Apps"], docs],
  ["redis", "Azure Cache for Redis", "Data", "RD", "In-memory cache for faster, scalable app responses.", "Frequently used data", "Fast cached response", ["App Service", "Container Apps"], docs],
  ["blob-storage", "Azure Blob Storage", "Storage", "BL", "Durable storage for files, uploads, media, and documents.", "Files and media", "Stored objects", ["Event Grid", "Azure Functions", "Foundry"], docs],
  ["files", "Azure Files", "Storage", "FS", "Managed cloud file shares for lift-and-shift workloads.", "Shared files", "Mounted file share", ["Virtual Machines", "Azure Kubernetes Service"], docs],
  ["data-lake", "Azure Data Lake Storage", "Storage", "DL", "Scalable data lake storage for analytics and AI.", "Raw data", "Analytics-ready files", ["Databricks", "Microsoft Fabric"], docs],
  ["service-bus", "Azure Service Bus", "Messaging", "SB", "Reliable queues and topics for decoupled application workflows.", "Business event", "Reliable message", ["Azure Functions", "Container Apps"], docs],
  ["signalr", "Azure SignalR Service", "Messaging", "SR", "Managed real-time messaging for chat, notifications, and live updates.", "Live application event", "Real-time client message", ["Container Apps", "App Service"], docs],
  ["notification-hubs", "Azure Notification Hubs", "Messaging", "NH", "Send mobile push notifications at scale.", "Notification request", "Device push notification", ["Container Apps", "Azure Functions"], docs],
  ["event-grid", "Azure Event Grid", "Messaging", "EG", "Event routing for reactive cloud architectures.", "Cloud event", "Subscriber notification", ["Azure Functions", "Logic Apps"], docs],
  ["event-hubs", "Azure Event Hubs", "Messaging", "EH", "High-throughput event ingestion for telemetry and streaming.", "Event stream", "Streaming data", ["Stream Analytics", "Azure Data Explorer"], docs],
  ["logic-apps", "Azure Logic Apps", "Integration", "LA", "Low-code integrations across SaaS, Azure, and enterprise systems.", "Trigger or workflow event", "Automated workflow", ["Service Bus", "Microsoft Teams"], docs],
  ["data-factory", "Azure Data Factory", "Integration", "DF", "Orchestrate data movement and transformation pipelines.", "Source data", "Prepared data", ["Data Lake Storage", "Azure Synapse Analytics"], docs],
  ["foundry", "Microsoft Foundry", "AI", "AI", "Build AI experiences with models, agents, evaluation, and enterprise controls.", "Prompt, files, or business context", "Model response or agent action", ["Azure AI Search", "Blob Storage", "Key Vault"], docs],
  ["ai-search", "Azure AI Search", "AI", "AS", "Search and retrieve business knowledge for AI and applications.", "Indexed content", "Relevant retrieved knowledge", ["Microsoft Foundry", "Blob Storage"], docs],
  ["document-intelligence", "Azure AI Document Intelligence", "AI", "DI", "Extract text and fields from documents and forms.", "Document image or PDF", "Structured document data", ["Blob Storage", "Microsoft Foundry"], docs],
  ["speech", "Azure AI Speech", "AI", "SP", "Speech-to-text, text-to-speech, and voice capabilities.", "Audio or text", "Speech or transcript", ["Microsoft Foundry", "App Service"], docs],
  ["vision", "Azure AI Vision", "AI", "CV", "Analyze images and video with computer vision.", "Image or video", "Visual insights", ["Blob Storage", "Microsoft Foundry"], docs],
  ["synapse", "Azure Synapse Analytics", "Analytics", "SY", "Unified analytics for enterprise data warehousing and big data.", "Data lake and warehouse data", "Analytics insights", ["Power BI", "Data Lake Storage"], docs],
  ["databricks", "Azure Databricks", "Analytics", "DA", "Data engineering and machine learning on Apache Spark.", "Raw data", "Prepared data and models", ["Data Lake Storage", "Power BI"], docs],
  ["fabric", "Microsoft Fabric", "Analytics", "MF", "End-to-end analytics platform for business data and insight.", "Business data", "Reports and data products", ["Power BI", "Data Lake Storage"], docs],
  ["key-vault", "Azure Key Vault", "Security", "KV", "Protect application secrets, keys, and certificates.", "Secret request", "Secure secret access", ["App Service", "Microsoft Foundry", "Azure Functions"], docs],
  ["defender-cloud", "Microsoft Defender for Cloud", "Security", "DC", "Improve cloud security posture and workload protection.", "Resource security signals", "Security recommendations", ["Microsoft Sentinel", "Azure Monitor"], docs],
  ["sentinel", "Microsoft Sentinel", "Security", "SI", "Cloud-native security analytics and incident response.", "Security logs", "Detected incidents", ["Logic Apps", "Azure Monitor"], docs],
  ["monitor", "Azure Monitor", "Monitoring", "MO", "Collect, analyze, and act on application and infrastructure telemetry.", "Logs and metrics", "Operational insight", ["Application Insights", "Log Analytics"], docs],
  ["app-insights", "Application Insights", "Monitoring", "IN", "Understand app performance, failures, and user behavior.", "App telemetry", "Performance insight", ["Azure Monitor", "Log Analytics"], docs],
  ["log-analytics", "Log Analytics", "Monitoring", "LG", "Query and retain centralized operational logs.", "Platform logs", "Queryable operational data", ["Azure Monitor", "Microsoft Sentinel"], docs],
  ["arc", "Azure Arc", "Management", "AR", "Manage servers and Kubernetes across cloud and on-premises.", "Hybrid resources", "Centralized management", ["Azure Policy", "Azure Monitor"], docs],
  ["policy", "Azure Policy", "Management", "PO", "Enforce organizational rules and compliance across Azure.", "Resource configuration", "Compliance results", ["Azure Monitor", "Microsoft Defender for Cloud"], docs],
  ["bicep", "Azure Bicep", "DevOps", "BP", "Define Azure infrastructure as readable, repeatable code.", "Infrastructure definition", "Azure resources", ["Azure DevOps", "GitHub Actions"], docs],
  ["devops", "Azure DevOps", "DevOps", "DO", "Plan, build, test, and deploy software with CI/CD.", "Source code", "Released application", ["Azure Bicep", "App Service"], docs],
  ["iot-hub", "Azure IoT Hub", "IoT", "IH", "Connect, manage, and ingest data from IoT devices.", "Device telemetry", "Cloud device events", ["Event Hubs", "Azure Functions"], docs],
] as ServiceRow[]).map(([id, name, category, symbol, description, input, output, next, url]) => ({ id, name, provider: "Microsoft Azure", category, symbol, icon: `/azure-icons/${id}.svg`, description, input, output, next, docs: url }));

const partnerServices: AzureServiceDefinition[] = [
  { id: "supabase", name: "Supabase", provider: "Supabase", category: "Backend", symbol: "S", color: "#3ecf8e", description: "Postgres backend with authentication, storage, realtime, and edge functions.", input: "Application data and user requests", output: "Database, auth, files, and realtime APIs", next: ["Web app", "Mobile app", "Stripe"], docs: "https://supabase.com/docs" },
  { id: "firebase", name: "Firebase", provider: "Google", category: "Backend", symbol: "F", color: "#ffca28", description: "Managed app platform for authentication, Firestore, storage, functions, analytics, and messaging.", input: "Web or mobile application events", output: "Managed backend and realtime application data", next: ["Web app", "Mobile app", "Google Cloud"], docs: "https://firebase.google.com/docs" },
  { id: "sarvam-ai", name: "Sarvam AI", provider: "Sarvam AI", category: "Voice", symbol: "SA", color: "#f97316", description: "Indian-language speech and language APIs for transcription, translation, and voice experiences.", input: "Indian-language speech or text", output: "Transcription, translation, or generated speech", next: ["Application backend", "Database"], docs: "https://docs.sarvam.ai" },
  { id: "elevenlabs", name: "ElevenLabs", provider: "ElevenLabs", category: "Voice", symbol: "11", color: "#f2f2f2", description: "AI audio platform for natural text-to-speech, transcription, dubbing, and conversational voice.", input: "Text, audio, or conversation", output: "Generated voice or transcription", next: ["Application backend", "Media storage"], docs: "https://elevenlabs.io/docs" },
  { id: "mapbox", name: "Mapbox", provider: "Mapbox", category: "Maps", symbol: "M", color: "#4264fb", description: "Maps, navigation, search, and geocoding APIs for web and mobile applications.", input: "Coordinates, addresses, or route requests", output: "Maps, locations, and navigation routes", next: ["Web app", "Mobile app"], docs: "https://docs.mapbox.com" },
  { id: "getstream", name: "Stream", provider: "getstream.io", category: "Messaging", symbol: "ST", color: "#005fff", description: "Managed chat, activity feeds, video, and moderation for realtime product experiences.", input: "User messages, calls, or feed activity", output: "Realtime chat, video, or activity feeds", next: ["Web app", "Mobile app", "Notification service"], docs: "https://getstream.io/chat/docs" },
  { id: "stripe", name: "Stripe", provider: "Stripe", category: "Payments", symbol: "S", color: "#635bff", description: "Payment infrastructure for checkout, subscriptions, invoicing, and marketplace payments.", input: "Checkout or billing request", output: "Payment status and billing events", next: ["Application backend", "Database"], docs: "https://docs.stripe.com" },
  { id: "twilio", name: "Twilio", provider: "Twilio", category: "Communication", symbol: "T", color: "#f22f46", description: "Communication APIs for SMS, WhatsApp, calls, verification, and customer engagement.", input: "Message, call, or verification request", output: "Delivered communication event", next: ["Application backend", "Webhook"], docs: "https://www.twilio.com/docs" },
  { id: "resend", name: "Resend", provider: "Resend", category: "Communication", symbol: "R", color: "#f5f5f5", description: "Developer-focused email API for transactional messages and product notifications.", input: "Email content and recipient", output: "Delivered transactional email", next: ["Application backend", "Webhook"], docs: "https://resend.com/docs" },
  { id: "cloudflare", name: "Cloudflare", provider: "Cloudflare", category: "Networking", symbol: "CF", color: "#f48120", description: "Global edge platform for DNS, CDN, security, serverless compute, and application delivery.", input: "Internet traffic", output: "Protected and accelerated application requests", next: ["Web app", "API"], docs: "https://developers.cloudflare.com" },
  { id: "vercel", name: "Vercel", provider: "Vercel", category: "Web", symbol: "V", color: "#f5f5f5", description: "Frontend cloud for web applications, server functions, previews, and edge experiences.", input: "Application source code", output: "Deployed web experience", next: ["Supabase", "Firebase", "Application API"], docs: "https://vercel.com/docs" },
  { id: "mongodb-atlas", name: "MongoDB Atlas", provider: "MongoDB", category: "Data", symbol: "M", color: "#00ed64", description: "Managed document database with search, vector capabilities, and global deployment options.", input: "Application documents and queries", output: "Stored and retrieved application data", next: ["Application backend", "Analytics"], docs: "https://www.mongodb.com/docs/atlas" },
  { id: "pinecone", name: "Pinecone", provider: "Pinecone", category: "AI", symbol: "P", color: "#7c3aed", description: "Managed vector database for semantic search, retrieval, and AI application memory.", input: "Vector embeddings and queries", output: "Relevant semantic matches", next: ["AI model", "Application backend"], docs: "https://docs.pinecone.io" },
  { id: "algolia", name: "Algolia", provider: "Algolia", category: "Integration", symbol: "A", color: "#5468ff", description: "Hosted search and discovery APIs for fast product and content search experiences.", input: "Indexed records and search query", output: "Ranked search results", next: ["Web app", "Mobile app"], docs: "https://www.algolia.com/doc" },
  { id: "sentry", name: "Sentry", provider: "Sentry", category: "Monitoring", symbol: "S", color: "#a78bfa", description: "Application monitoring for errors, performance, traces, and production debugging.", input: "Errors, traces, and application telemetry", output: "Prioritized issues and diagnostics", next: ["Engineering team", "Alerting"], docs: "https://docs.sentry.io" },
  { id: "clerk", name: "Clerk", provider: "Clerk", category: "Identity", symbol: "C", color: "#6c47ff", description: "Authentication and user-management platform for web and mobile applications.", input: "User sign-up or sign-in", output: "Authenticated session and user profile", next: ["Web app", "Application backend"], docs: "https://clerk.com/docs" },
];

const partnerLogoIds: Record<string, string> = {
  supabase: "supabase.com",
  firebase: "name/Firebase",
  "sarvam-ai": "sarvam.ai",
  elevenlabs: "elevenlabs.io",
  mapbox: "mapbox.com",
  getstream: "getstream.io",
  stripe: "stripe.com",
  twilio: "twilio.com",
  resend: "resend.com",
  cloudflare: "cloudflare.com",
  vercel: "vercel.com",
  "mongodb-atlas": "mongodb.com",
  pinecone: "pinecone.io",
  algolia: "algolia.com",
  sentry: "sentry.io",
  clerk: "clerk.com",
};

export const azureServices: AzureServiceDefinition[] = [
  ...azureCoreServices,
  ...partnerServices.map((service) => ({ ...service, logoDevId: partnerLogoIds[service.id] })),
];
export const categories = Array.from(new Set(azureServices.map((service) => service.category))) as AzureCategory[];
