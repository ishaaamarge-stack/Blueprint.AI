<div align="center">
  <img src="public/brand/blueprint-ai-logo.png" width="156" alt="Blueprint AI logo" />

  # Blueprint AI

  **Plan the system. Map the experience. Choose the implementation stack.**

  Blueprint AI turns a product idea into architecture options, complete user-flow decision trees, contextual interface designs, and implementation-ready API recommendations.

  [![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=nextdotjs)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-18-149ECA?logo=react)](https://react.dev/)
  [![React Flow](https://img.shields.io/badge/React_Flow-12-FF0072?logo=react)](https://reactflow.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://www.typescriptlang.org/)
  [![Azure OpenAI](https://img.shields.io/badge/Azure_OpenAI-Powered-0078D4?logo=microsoftazure)](https://azure.microsoft.com/products/ai-services/openai-service)
</div>

![Blueprint AI product workspaces](docs/product-workspaces.svg)

## Overview

Blueprint AI is an AI-assisted planning workspace for founders, product teams, developers, and solution architects. It connects three normally separate planning activities:

1. **Architecture Canvas** explains how a product can be built.
2. **Experience Studio** explains how users move through it and what each screen should contain.
3. **API Advisor** selects the external services that fit the product, platform, stack, budget, and operating constraints.

The result is a product blueprint that covers infrastructure decisions, user paths, failure and recovery scenarios, page-level design concepts, provider comparisons, and safe integration responsibilities without forcing the user to start from a blank canvas.

## Product workspaces

### Architecture Canvas

Describe an application or system in natural language. Blueprint AI generates goal-oriented architecture alternatives and arranges supported services into an interactive system diagram.

Key capabilities:

- Multiple approaches optimized for speed, scale, or cost
- Azure and supported partner service catalog
- Official Azure service icons
- Provider clarification when a requirement is ambiguous
- Connected architecture nodes with draggable canvas navigation
- Strengths, tradeoffs, and recommendation context
- AI explanations for individual services and implementation choices
- Custom connection review with feasibility feedback
- Guided languages, frameworks, development tools, deployment steps, and prompts
- Browser-local persistence for active architecture work

![Blueprint AI architecture canvas](docs/blueprint-ai-canvas.png)

### Experience Studio

Open **Screen flow** from the architecture toolbar to turn a product journey into a complete, readable experience map.

The studio provides two separate views:

- **User Flow**: a left-to-right decision tree with curved, labeled branches.
- **Context Designs**: a gallery of generated pages or mobile screens for every flow step.

The flow generator covers the happy path plus relevant alternate scenarios such as:

- Input validation and correction
- Authentication failure
- Permission denial
- Empty or unavailable content
- Cancellation and alternate ideas
- Payment failure
- Offline, timeout, and service errors
- Retry and forward recovery journeys
- Final success and completion states

Every branch uses explicit labels such as `If valid`, `If invalid`, `If yes`, `If no`, `Retry`, or `New idea`. A node can produce multiple outcomes while the layout remains a forward, readable tree.

### AI context designs

Each flow node can generate its own interface concept:

- Website pages use a **16:9 landscape** canvas (`1280x720`).
- Mobile screens use a **9:16 portrait** canvas (`720x1280`).
- Generated images can be expanded, downloaded, and regenerated.
- The expanded viewer shows purpose, visible content, primary action, and next behavior.
- **Ask AI** explains any screen in short, non-technical language.
- Design prompts discourage blank filler, oversized decorative panels, device mockups, and watermarks.

### API Advisor

Open **API Advisor** from either product workspace and describe the product, target platform, framework, budget stage, region, and compliance needs. The advisor decomposes the request into capabilities and recommends one primary provider plus up to two credible alternatives for each capability.

The bundled catalog covers calls, video, chat, speech to text, text to speech, translation, authentication, payments, email, SMS, search, maps, and monitoring. Example stacks can combine providers such as LiveKit for realtime calls, Stream for chat, and Sarvam AI for Indian-language speech and translation.

Each capability includes:

- A project-specific reason for the recommendation
- Best-fit use cases, cost posture, authentication model, and an honest caveat
- Official documentation and pricing links with reachability status and checked time
- Client and server responsibilities, with provider secrets kept server-side
- Environment-variable names, ordered setup steps, and a stack-aware code outline
- A clear **verified** badge for catalog entries and **unverified** labeling for AI-discovered alternatives

Recommendations remain useful without an AI configuration through a deterministic catalog-backed fallback. When Azure OpenAI is available, the route adds product-specific reasoning while validating provider identifiers and all returned fields before rendering.

### API Decision Lab

Generated API plans are interactive rather than static. The decision canvas supports:

- Live provider reranking for balanced, cost, speed, privacy, enterprise, India-first, and open-source priorities
- Failure simulations for outages, rate limits, unsupported regions, and pricing changes
- Explicit animated fallback paths from a primary provider to its best alternative
- Compatibility and provider-to-provider data threads
- A separate data and security view covering the client, secure backend, provider APIs, secret vault, and validated application data
- A stack health score for compatibility, security, resilience, and pricing predictability
- A visible explanation of which capability recommendations changed under the current simulation
- Context handoff to the Architecture and Screen Flow workspaces
- Open Source mode with capability-matched GitHub foundations, distinct cyan adoption paths, live repository health, license warnings, self-hosting guidance, coverage, and remaining build work

## Example workflows

### Architecture request

> Build a production-ready messaging platform with phone authentication, real-time direct and group chat, media uploads, push notifications, presence, moderation, monitoring, and a scalable backend.

### Product journey request

> A customer creates an account, verifies their identity, adds a payment method, chooses a plan, handles validation or payment failures, and reaches the product dashboard.

## How it works

```mermaid
flowchart LR
    A[Product idea] --> B[Prompt refinement]
    B --> C{Choose workspace}
    C --> D[Architecture alternatives]
    C --> E[User-flow tree]
    C --> K[API capability plan]
    D --> F[Service explanations]
    D --> G[Implementation guide]
    E --> H[Happy and alternate paths]
    H --> I[Context designs]
    I --> J[Expand, explain, regenerate]
    K --> L[Primary and alternatives]
    L --> M[Integration blueprint]
```

### Architecture generation

1. The user describes an app, website, or system.
2. The server asks for a provider choice when necessary.
3. Azure OpenAI generates differentiated architecture candidates.
4. The API validates service identifiers and connections against the local catalog.
5. The selected approach is rendered with React Flow.
6. The user can compare approaches, inspect services, and review manual connections.

### Experience generation

1. The user selects website or mobile and describes a journey.
2. The request is refined into a production-quality flow brief when requested.
3. Azure OpenAI returns screens and explicit conditional connections.
4. The client validates the graph and arranges it as a forward decision tree.
5. Each screen can request an aspect-aware design from Azure image generation.
6. Screen explanations use the same flow context but return simple language.
### API recommendation

1. The user describes the product and selects its platform, framework, and constraints.
2. The server detects required capabilities and passes only verified catalog identifiers to the model.
3. Each capability receives one primary provider and up to two alternatives.
4. Model output is normalized, discovered domains are checked, and uncatalogued providers are marked unverified.
5. Official pricing links receive a bounded reachability check and timestamp.
6. If AI is unavailable or slow, a deterministic catalog recommendation is returned instead.
7. The browser stores the latest plan locally and exposes provider comparisons and implementation steps in expandable sections.

## Technology

| Area | Technology |
| --- | --- |
| Application | Next.js 14 App Router |
| Language | TypeScript 5 |
| UI runtime | React 18 |
| Interactive graphs | XYFlow / React Flow 12 |
| Architecture generation | Azure OpenAI chat completions |
| Screen-flow generation | Azure OpenAI structured JSON output |
| Context design generation | Azure OpenAI image generation |
| API recommendation | Validated provider catalog plus Azure OpenAI reasoning |
| Voice transcription | Sarvam AI integration |
| Service branding | Azure Public Service Icons and Logo.dev |
| Persistence | Browser local storage |
| Styling | Custom responsive CSS |

## Requirements

- Node.js 20.9 or newer
- npm
- Azure OpenAI resource with a deployed chat model
- Optional Azure OpenAI image deployment for context designs
- Optional Sarvam AI key for multilingual voice input
- Optional Logo.dev publishable key for partner logos

## Local setup

```bash
git clone https://github.com/beyondmarks-ai/Blueprint-AI.git
cd Blueprint-AI
npm install
cp .env.example .env.local
```

PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Configure `.env.local`:

```env
AZURE_OPENAI_ENDPOINT=https://YOUR-RESOURCE.openai.azure.com
AZURE_OPENAI_API_KEY=your-chat-resource-key
AZURE_OPENAI_DEPLOYMENT=your-chat-deployment
AZURE_OPENAI_API_VERSION=2024-10-21

AZURE_OPENAI_IMAGE_ENDPOINT=https://YOUR-IMAGE-RESOURCE.openai.azure.com
AZURE_OPENAI_IMAGE_API_KEY=your-image-resource-key
AZURE_OPENAI_IMAGE_DEPLOYMENT=gpt-image-2
AZURE_OPENAI_IMAGE_API_VERSION=preview

SARVAM_API_KEY=your-sarvam-api-key
NEXT_PUBLIC_LOGO_DEV_KEY=your-logo-dev-publishable-key
```

Start development:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## GitHub CI

This repository includes a GitHub Actions workflow at `.github/workflows/ci.yml`. On pushes and pull requests to `main`, it installs dependencies with `npm ci`, runs TypeScript validation, audits high-severity dependency issues, and creates a production build.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run typecheck` | Run TypeScript validation without emitting files |
| `npm run build` | Compile, type-check, and create the production build |
| `npm run ci` | Run the local CI checks: type-check and build |
| `npm start` | Run the production server |

## API routes

| Route | Responsibility |
| --- | --- |
| `POST /api/generate-flow` | Generate and validate architecture approaches |
| `POST /api/recommend-apis` | Recommend and validate an implementation-ready API stack |
| `POST /api/open-source-options` | Match capabilities to open-source foundations and enrich them with GitHub metadata |
| `POST /api/refine-prompt` | Refine architecture or screen-flow prompts |
| `POST /api/explain-node` | Explain an architecture service in context |
| `POST /api/explain-build` | Explain an implementation choice |
| `POST /api/validate-connection` | Review a custom architecture connection |
| `POST /api/generate-screen-flow` | Generate a complete user-flow decision tree |
| `POST /api/generate-frame-image` | Generate a contextual page or mobile screen |
| `POST /api/explain-screen` | Explain a product screen in plain language |
| `POST /api/transcribe` | Transcribe and translate voice input |

## Repository structure

```text
app/
|-- api/
|   |-- explain-build/
|   |-- explain-node/
|   |-- explain-screen/
|   |-- generate-flow/
|   |-- generate-frame-image/
|   |-- generate-screen-flow/
|   |-- recommend-apis/
|   |-- refine-prompt/
|   |-- transcribe/
|   `-- validate-connection/
|-- api-advisor/
|   |-- page.tsx
|-- screen-flow/
|   `-- page.tsx
|-- api-catalog.ts
|-- open-source-catalog.ts
|-- azure-catalog.ts
|-- globals.css
|-- layout.tsx
`-- page.tsx
public/
|-- azure-icons/
`-- brand/
docs/
|-- blueprint-ai-canvas.png
`-- product-workspaces.svg
```

## Design principles

- **Readable before exhaustive**: flows preserve important outcomes without turning into connector noise.
- **Explicit decisions**: sibling paths describe the actual condition, not a vague `Continue` label.
- **Forward recovery**: failures lead to clear correction and recovery screens.
- **Context over decoration**: generated pages prioritize meaningful interface content.
- **Plain-language guidance**: AI explanations remain useful to non-technical users.
- **Provider-aware architecture**: recommendations stay within the supported catalog and user constraints.
- **Evidence over false precision**: API choices link to official sources, disclose verification state, and avoid stale exact-price claims.

## Security and production readiness

- Never commit `.env.local`, API keys, or Azure resource secrets.
- All Azure OpenAI and transcription calls run through server-side route handlers.
- Add authentication, authorization, rate limiting, and request quotas before public deployment.
- Validate model output before using it for infrastructure or production implementation.
- Treat AI-discovered API providers as unverified until their documentation, pricing, security, and data-processing terms have been reviewed.
- Review generated designs for accessibility, privacy, brand, and regulatory requirements.
- Rotate any credential that may have been exposed in logs, screenshots, or commit history.

## Current limitations

- Generated diagrams and designs are planning artifacts, not deployable application code.
- Image quality and exact UI copy depend on the configured image model.
- Workspace persistence is local to the browser.
- Real-time collaboration, shareable links, and diagram export are not yet included.
- API pricing and product terms change frequently; the advisor links to official sources but does not replace a current commercial or legal review.
- Link reachability indicates that a pricing page responded during the request, not that every displayed provider term was independently audited.

## Roadmap

- PNG, SVG, and JSON diagram export
- Shareable project links
- Automated API catalog refresh and provider health monitoring
- Infrastructure-as-code generation
- Collaborative editing and comments
- Design-system controls for generated context designs

## Contributing

Issues and pull requests are welcome. For substantial changes, open an issue describing the user problem, expected behavior, and proposed implementation before starting work.

---

<div align="center">
  Built to make product architecture, user journeys, interface decisions, and API choices easier to understand.
</div>
